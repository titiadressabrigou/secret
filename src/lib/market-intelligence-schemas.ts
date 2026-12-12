import { z } from "zod";

const nonNegativeInteger = z.number().int().min(0).max(1_000_000_000);
const positiveInteger = z.number().int().positive().max(1_000_000_000);

export const marketObservationInputSchema = z.object({
  id: z.string().trim().min(1).max(200),
  productKey: z.string().trim().min(1).max(240),
  merchantId: z.string().trim().min(1).max(240),
  source: z.string().trim().min(1).max(120),
  observedAt: z.string().datetime(),
  validUntil: z.string().datetime().nullable().optional(),
  priceCents: positiveInteger,
  shippingCents: nonNegativeInteger,
  currency: z.literal("BRL"),
  quantity: positiveInteger,
  material: z.string().trim().max(120).nullable().optional(),
  dimensions: z.string().trim().max(240).nullable().optional(),
  active: z.boolean(),
  evidenceHash: z.string().trim().min(1).max(256),
  confidenceBps: z.number().int().min(0).max(10_000),
});

export const marketCandidateInputSchema = z.object({
  productId: z.string().trim().min(1).max(200),
  productKey: z.string().trim().min(1).max(240),
  floorPriceCents: nonNegativeInteger,
  currentPriceCents: nonNegativeInteger,
  expectedMaterial: z.string().trim().max(120).nullable().optional(),
  expectedDimensions: z.string().trim().max(240).nullable().optional(),
  expectedQuantity: positiveInteger.optional(),
  now: z.string().datetime().optional(),
  maxAgeDays: positiveInteger.max(3_650).optional(),
  minimumConfidenceBps: z.number().int().min(0).max(10_000).optional(),
  observations: z.array(marketObservationInputSchema).max(200),
});

export const marketBatchRequestSchema = z.object({
  candidates: z.array(marketCandidateInputSchema).min(1).max(200),
  idempotencyKey: z.string().trim().min(8).max(200).optional(),
});
