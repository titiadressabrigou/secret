import "server-only";

import { Prisma, PriceBatchStatus, PricingVersionStatus, ProductStatus, ProductVisibility } from "@prisma/client";
import type { Product } from "@/lib/catalog";
import { calculateCardPrice } from "@/lib/payment-pricing";
import { CATALOG_PRICING_VERSION, getMinimumSafePrice } from "@/lib/catalog-pricing-policy";
import type { PricingPolicyPro } from "@/src/lib/priceops/pro";
import { prisma } from "@/lib/prisma";

export const DEFAULT_PRICING_POLICY: PricingPolicyPro = {
  version: CATALOG_PRICING_VERSION,
  currency: "BRL",
  variableFeeBps: 500,
  targetMarginBps: 3000,
  reserveBps: 1000,
  minimumPriceCents: 1490,
  commercialStepCents: 500,
  commercialEndingCents: 490,
};

export class PricingBatchConflictError extends Error {
  constructor(message = "O lote mudou enquanto era revisado.") {
    super(message);
    this.name = "PricingBatchConflictError";
  }
}

function numberValue(value: Prisma.Decimal | number | null | undefined) {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : Number(value);
}

function toPricingProduct(row: {
  id: string;
  slug: string;
  sku: string;
  title: string;
  description: string;
  subcategory: string | null;
  theme: string | null;
  colors: string[];
  tags: string[];
  grams: number;
  hours: Prisma.Decimal;
  complexity: number;
  featured: boolean;
  pricePix: Prisma.Decimal;
  priceCard: Prisma.Decimal;
  marketplaceSuggested: Prisma.Decimal;
  productionWindow: string;
  material: string;
  finish: string;
  stock: number;
  customizable: boolean;
  readyToShip: boolean;
  estimatedUnitCost: Prisma.Decimal | null;
  estimatedGrams: Prisma.Decimal | null;
  estimatedHours: Prisma.Decimal | null;
  spoolPricePerKg: Prisma.Decimal | null;
  machineHourlyRate: Prisma.Decimal | null;
  postProcessMinutes: number | null;
  laborHourlyRate: Prisma.Decimal | null;
  packagingCost: Prisma.Decimal | null;
  overheadPercent: Prisma.Decimal | null;
}) {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.title,
    category: "Catálogo",
    subcategory: row.subcategory || "Geral",
    theme: row.theme || "MDH3D",
    collection: "Marketplace",
    colors: row.colors,
    grams: row.grams,
    hours: numberValue(row.hours),
    complexity: row.complexity,
    featured: row.featured,
    description: row.description,
    tags: row.tags,
    pricePix: numberValue(row.pricePix),
    priceCard: numberValue(row.priceCard),
    marketplaceSuggested: numberValue(row.marketplaceSuggested),
    productionWindow: row.productionWindow,
    imageHint: row.title,
    material: row.material,
    finish: row.finish,
    status: row.readyToShip ? "Pronta entrega" : "Sob encomenda",
    stock: row.stock,
    customizable: row.customizable,
    readyToShip: row.readyToShip,
    baseCost: numberValue(row.estimatedUnitCost),
    estimatedUnitCost: numberValue(row.estimatedUnitCost),
    estimatedGrams: numberValue(row.estimatedGrams),
    estimatedHours: numberValue(row.estimatedHours),
    spoolPricePerKg: numberValue(row.spoolPricePerKg),
    machineHourlyRate: numberValue(row.machineHourlyRate),
    postProcessMinutes: row.postProcessMinutes ?? undefined,
    laborHourlyRate: numberValue(row.laborHourlyRate),
    packagingCost: numberValue(row.packagingCost),
    overheadPercent: numberValue(row.overheadPercent),
    images: [],
    dimensions: "",
  } as Product;
}

async function ensurePricingVersion(tx: Prisma.TransactionClient, actorId: string) {
  return tx.pricingVersion.upsert({
    where: { version: CATALOG_PRICING_VERSION },
    update: { policy: DEFAULT_PRICING_POLICY as unknown as Prisma.InputJsonValue },
    create: {
      version: CATALOG_PRICING_VERSION,
      status: PricingVersionStatus.ACTIVE,
      currency: "BRL",
      policy: DEFAULT_PRICING_POLICY as unknown as Prisma.InputJsonValue,
      createdBy: actorId,
    },
  });
}

const pricingProductSelect = {
  id: true,
  slug: true,
  sku: true,
  title: true,
  description: true,
  subcategory: true,
  theme: true,
  colors: true,
  tags: true,
  grams: true,
  hours: true,
  complexity: true,
  featured: true,
  pricePix: true,
  priceCard: true,
  marketplaceSuggested: true,
  productionWindow: true,
  material: true,
  finish: true,
  stock: true,
  customizable: true,
  readyToShip: true,
  estimatedUnitCost: true,
  estimatedGrams: true,
  estimatedHours: true,
  spoolPricePerKg: true,
  machineHourlyRate: true,
  postProcessMinutes: true,
  laborHourlyRate: true,
  packagingCost: true,
  overheadPercent: true,
} satisfies Prisma.ProductSelect;

export async function createPricingBatch(input: { actorId: string; productIds?: string[] }) {
  return prisma.$transaction(async (tx) => {
    const pricingVersion = await ensurePricingVersion(tx, input.actorId);
    const products = await tx.product.findMany({
      where: {
        visibility: ProductVisibility.PUBLIC,
        status: { not: ProductStatus.ARCHIVED },
        ...(input.productIds?.length ? { id: { in: input.productIds } } : {}),
      },
      select: pricingProductSelect,
      orderBy: { updatedAt: "desc" },
      take: 2_000,
    });

    const batch = await tx.priceBatch.create({
      data: {
        pricingVersionId: pricingVersion.id,
        status: PriceBatchStatus.PENDING_APPROVAL,
        createdBy: input.actorId,
        expectedRevision: products.length,
        version: 1,
      },
    });

    for (const product of products) {
      const pricingProduct = toPricingProduct(product);
      const breakdown = getMinimumSafePrice(pricingProduct);
      const proposedPricePix = Math.max(numberValue(product.pricePix), breakdown.recommendedPixPrice);
      const proposedPriceCard = Math.max(numberValue(product.priceCard), calculateCardPrice(proposedPricePix));
      await tx.priceBatchItem.create({
        data: {
          batchId: batch.id,
          productId: product.id,
          currentPricePix: product.pricePix,
          currentPriceCard: product.priceCard,
          proposedPricePix,
          proposedPriceCard,
          floorPrice: breakdown.rawMinimumSafePrice,
          costSnapshot: breakdown as unknown as Prisma.InputJsonValue,
          reason: breakdown.recommendedPixPrice > numberValue(product.pricePix) ? "piso-pro" : "preço publicado preservado",
        },
      });
    }

    await tx.adminActionLog.create({
      data: {
        actorId: input.actorId,
        action: "PRICING_BATCH_CREATED",
        entityType: "PriceBatch",
        entityId: batch.id,
        summary: `Lote de precificação criado com ${products.length} produtos.`,
        metadata: { pricingVersion: pricingVersion.version, productCount: products.length },
      },
    });

    return tx.priceBatch.findUniqueOrThrow({
      where: { id: batch.id },
      include: { items: true, pricingVersion: true },
    });
  });
}

export async function approvePricingBatch(input: { batchId: string; actorId: string; expectedVersion: number; note?: string }) {
  return prisma.$transaction(async (tx) => {
    const changed = await tx.priceBatch.updateMany({
      where: { id: input.batchId, status: PriceBatchStatus.PENDING_APPROVAL, version: input.expectedVersion },
      data: {
        status: PriceBatchStatus.APPROVED,
        approvedBy: input.actorId,
        approvalNote: input.note,
        version: { increment: 1 },
      },
    });
    if (changed.count !== 1) throw new PricingBatchConflictError();
    await tx.adminActionLog.create({
      data: {
        actorId: input.actorId,
        action: "PRICING_BATCH_APPROVED",
        entityType: "PriceBatch",
        entityId: input.batchId,
        summary: "Lote de precificação aprovado para publicação.",
        metadata: { expectedVersion: input.expectedVersion },
      },
    });
    return tx.priceBatch.findUniqueOrThrow({ where: { id: input.batchId }, include: { items: true, pricingVersion: true } });
  });
}

export async function publishPricingBatch(input: { batchId: string; actorId: string; expectedVersion: number }) {
  return prisma.$transaction(async (tx) => {
    const batch = await tx.priceBatch.findUnique({ where: { id: input.batchId }, include: { items: true } });
    if (!batch || batch.status !== PriceBatchStatus.APPROVED || batch.version !== input.expectedVersion) {
      throw new PricingBatchConflictError("O lote precisa estar aprovado e sem alterações concorrentes.");
    }
    for (const item of batch.items) {
      if (Number(item.proposedPricePix) < Number(item.floorPrice)) {
        throw new PricingBatchConflictError("O lote contém preço abaixo do piso PRO.");
      }
      await tx.product.update({
        where: { id: item.productId },
        data: { pricePix: item.proposedPricePix, priceCard: item.proposedPriceCard, costingUpdatedAt: new Date() },
      });
    }
    const published = await tx.priceBatch.updateMany({
      where: { id: input.batchId, status: PriceBatchStatus.APPROVED, version: input.expectedVersion },
      data: { status: PriceBatchStatus.PUBLISHED, publishedAt: new Date(), version: { increment: 1 } },
    });
    if (published.count !== 1) throw new PricingBatchConflictError();
    await tx.adminActionLog.create({
      data: {
        actorId: input.actorId,
        action: "PRICING_BATCH_PUBLISHED",
        entityType: "PriceBatch",
        entityId: input.batchId,
        summary: `Lote publicado com ${batch.items.length} preços.`,
        metadata: { expectedVersion: input.expectedVersion },
      },
    });
    return tx.priceBatch.findUniqueOrThrow({ where: { id: input.batchId }, include: { items: true, pricingVersion: true } });
  });
}

export async function listPricingBatches(limit = 50) {
  return prisma.priceBatch.findMany({
    orderBy: { updatedAt: "desc" },
    take: Math.min(Math.max(limit, 1), 100),
    include: {
      pricingVersion: true,
      items: {
        select: {
          id: true,
          productId: true,
          proposedPricePix: true,
          floorPrice: true,
          product: { select: { title: true, sku: true, slug: true } },
        },
      },
    },
  });
}
