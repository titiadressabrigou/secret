import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { recordAdminAction } from "@/lib/admin-audit";
import { invalidateCatalogCache } from "@/lib/runtime-cache";
import { validateCriticalActionConfirmation } from "@/src/lib/commerce-os/critical-actions";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

function integerStockField() {
  return z.preprocess(
    (value) => (value === null || value === "" ? undefined : value),
    z.coerce.number().int().min(0).max(1_000_000).optional(),
  );
}

const inventoryPatchSchema = z.object({
  quantity: integerStockField(),
  reservedQuantity: integerStockField(),
  reorderLevel: integerStockField(),
  confirmationText: z.string().trim().max(160).optional(),
}).refine(
  (value) => value.quantity !== undefined || value.reservedQuantity !== undefined || value.reorderLevel !== undefined,
  { message: "Informe ao menos um campo de estoque." },
);

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_PERSISTENCE_REQUIRED", error: "Banco indisponível. Nenhuma alteração de estoque foi aplicada." }, { status: 503 });

  const parsed = inventoryPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, error: "Dados de estoque inválidos.", details: parsed.error.flatten() }, { status: 400 });
  const { id } = await context.params;

  try {
    const currentInventory = await prisma.inventory.findUnique({ where: { productId: id }, select: { quantity: true, reservedQuantity: true, reorderLevel: true } });
    const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });
    if (!product) return json({ ok: false, error: "Produto não encontrado." }, { status: 404 });

    const quantity = parsed.data.quantity ?? currentInventory?.quantity ?? 0;
    const reservedQuantity = parsed.data.reservedQuantity ?? currentInventory?.reservedQuantity ?? 0;
    if (reservedQuantity > quantity) return json({ ok: false, code: "RESERVED_EXCEEDS_STOCK", error: "O estoque reservado não pode superar o estoque total." }, { status: 422 });

    const delta = quantity - (currentInventory?.quantity ?? 0);
    const confirmation = validateCriticalActionConfirmation({ type: "override_inventory", subjectId: id, confirmationText: parsed.data.confirmationText, delta });
    if (!confirmation.ok) return json({ ok: false, code: "CRITICAL_CONFIRMATION_REQUIRED", error: "Confirmação reforçada necessária.", expectedPhrase: confirmation.expectedPhrase, expectedDigest: confirmation.expectedDigest }, { status: 409 });

    const inventory = await prisma.$transaction(async (tx) => {
      const nextInventory = await tx.inventory.upsert({
        where: { productId: id },
        update: {
          quantity,
          reservedQuantity,
          reorderLevel: parsed.data.reorderLevel ?? currentInventory?.reorderLevel ?? 0,
          updatedAt: new Date(),
        },
        create: {
          productId: id,
          quantity,
          reservedQuantity,
          reorderLevel: parsed.data.reorderLevel ?? 0,
        },
      });
      await tx.product.update({ where: { id }, data: { stock: quantity, updatedAt: new Date() } });
      if (delta !== 0) {
        await tx.stockMovement.create({
          data: {
            productId: id,
            type: "ADJUSTMENT",
            quantity: delta,
            referenceType: "Inventory",
            referenceId: id,
            reason: "Ajuste manual de estoque confirmado no painel administrativo.",
            createdBy: user.id,
            metadata: { previousQuantity: currentInventory?.quantity ?? 0, nextQuantity: quantity },
          },
        });
      }
      return nextInventory;
    });

    await recordAdminAction({
      actorId: user.id,
      actorEmail: user.email,
      action: "admin.inventory.update",
      entityType: "Inventory",
      entityId: id,
      summary: `Atualizou inventário do produto ${id}`,
      metadata: { quantity, reservedQuantity, reorderLevel: inventory.reorderLevel, delta },
      requestId: req.headers.get("x-request-id"),
      ipAddress: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip"),
      userAgent: req.headers.get("user-agent"),
    }).catch(() => undefined);
    await invalidateCatalogCache();
    return json({ ok: true, persisted: true, inventory });
  } catch {
    return json({ ok: false, code: "INVENTORY_UPDATE_FAILED", error: "Não foi possível persistir o estoque. Nenhuma gravação alternativa foi feita." }, { status: 503 });
  }
}
