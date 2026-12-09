import "server-only";

import { Prisma, ReservationStatus, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class StockReservationError extends Error {
  readonly code: "STOCK_NOT_TRACKED" | "INSUFFICIENT_STOCK" | "RESERVATION_CONFLICT";

  constructor(code: StockReservationError["code"], message: string) {
    super(message);
    this.name = "StockReservationError";
    this.code = code;
  }
}

type Transaction = Prisma.TransactionClient;

async function findInventory(tx: Transaction, input: { productId?: string; variantId?: string }) {
  if (input.variantId) return tx.inventory.findUnique({ where: { variantId: input.variantId } });
  if (input.productId) return tx.inventory.findUnique({ where: { productId: input.productId } });
  return null;
}

export async function reserveStockInTransaction(
  tx: Transaction,
  input: {
    productId?: string;
    variantId?: string;
    orderId?: string;
    cartId?: string;
    quantity: number;
    idempotencyKey: string;
    ttlMinutes?: number;
    metadata?: Prisma.InputJsonValue;
  },
) {
  if (!Number.isSafeInteger(input.quantity) || input.quantity <= 0) {
    throw new StockReservationError("RESERVATION_CONFLICT", "A quantidade da reserva é inválida.");
  }
  const existing = await tx.stockReservation.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) {
    if (existing.status === ReservationStatus.ACTIVE) return existing;
    throw new StockReservationError("RESERVATION_CONFLICT", "A chave de reserva já foi consumida ou liberada.");
  }

  const inventory = await findInventory(tx, input);
  if (!inventory) throw new StockReservationError("STOCK_NOT_TRACKED", "Este item ainda não possui estoque operacional configurado.");

  const now = new Date();
  const updated = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
    UPDATE "Inventory"
    SET "reservedQuantity" = "reservedQuantity" + ${input.quantity}, "updatedAt" = ${now}
    WHERE "id" = ${inventory.id}
      AND "quantity" - "reservedQuantity" >= ${input.quantity}
    RETURNING "id"
  `);
  if (updated.length !== 1) throw new StockReservationError("INSUFFICIENT_STOCK", "Estoque insuficiente para reservar esta quantidade.");

  const reservation = await tx.stockReservation.create({
    data: {
      productId: input.productId,
      variantId: input.variantId,
      orderId: input.orderId,
      cartId: input.cartId,
      quantity: input.quantity,
      idempotencyKey: input.idempotencyKey,
      expiresAt: new Date(now.getTime() + (input.ttlMinutes ?? 30) * 60_000),
      metadata: input.metadata,
    },
  });
  await tx.stockMovement.create({
    data: {
      productId: input.productId,
      variantId: input.variantId,
      type: StockMovementType.RESERVE,
      quantity: input.quantity,
      referenceType: "StockReservation",
      referenceId: reservation.id,
      reason: "Reserva atômica para pedido ou carrinho.",
      metadata: { idempotencyKey: input.idempotencyKey },
    },
  });
  return reservation;
}

async function closeReservation(id: string, target: ReservationStatus, actorReason: string, consume: boolean) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.stockReservation.findUnique({ where: { id } });
    if (!reservation) return { changed: false as const, reservation: null };
    if (reservation.status !== ReservationStatus.ACTIVE) return { changed: false as const, reservation };

    const updated = await tx.stockReservation.updateMany({
      where: { id, status: ReservationStatus.ACTIVE },
      data: {
        status: target,
        ...(consume ? { consumedAt: new Date() } : { releasedAt: new Date() }),
      },
    });
    if (updated.count !== 1) return { changed: false as const, reservation };

    const inventory = await findInventory(tx, { productId: reservation.productId ?? undefined, variantId: reservation.variantId ?? undefined });
    if (inventory) {
      await tx.inventory.update({
        where: { id: inventory.id },
        data: {
          reservedQuantity: { decrement: reservation.quantity },
          ...(consume ? { quantity: { decrement: reservation.quantity } } : {}),
        },
      });
    }
    if (consume && reservation.productId) {
      await tx.product.updateMany({
        where: { id: reservation.productId, stock: { gte: reservation.quantity } },
        data: { stock: { decrement: reservation.quantity } },
      });
    }
    await tx.stockMovement.create({
      data: {
        productId: reservation.productId,
        variantId: reservation.variantId,
        type: consume ? StockMovementType.CONSUME : StockMovementType.RELEASE,
        quantity: reservation.quantity,
        referenceType: "StockReservation",
        referenceId: reservation.id,
        reason: actorReason,
      },
    });
    return { changed: true as const, reservation: { ...reservation, status: target } };
  });
}

export function releaseStockReservation(id: string, reason = "Reserva liberada.") {
  return closeReservation(id, ReservationStatus.RELEASED, reason, false);
}

export function consumeStockReservation(id: string, reason = "Reserva consumida após confirmação de pagamento.") {
  return closeReservation(id, ReservationStatus.CONSUMED, reason, true);
}

export async function releaseStockReservationByKey(idempotencyKey: string, reason = "Pagamento não confirmado.") {
  const reservation = await prisma.stockReservation.findUnique({ where: { idempotencyKey } });
  return reservation ? releaseStockReservation(reservation.id, reason) : { changed: false as const, reservation: null };
}

export async function consumeStockReservationByKey(idempotencyKey: string, reason?: string) {
  const reservation = await prisma.stockReservation.findUnique({ where: { idempotencyKey } });
  return reservation ? consumeStockReservation(reservation.id, reason) : { changed: false as const, reservation: null };
}

export async function expireStockReservations(now = new Date(), limit = 500) {
  const reservations = await prisma.stockReservation.findMany({
    where: { status: ReservationStatus.ACTIVE, expiresAt: { lte: now } },
    select: { id: true },
    orderBy: { expiresAt: "asc" },
    take: Math.min(Math.max(limit, 1), 2_000),
  });
  let released = 0;
  for (const reservation of reservations) {
    const result = await releaseStockReservation(reservation.id, "Reserva expirada automaticamente.");
    if (result.changed) released += 1;
  }
  return { scanned: reservations.length, released };
}
