import { z } from "zod";

const mercadoPagoIdSchema = z.union([
  z.string().trim().min(1).max(128),
  z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).transform(String),
]);

export const mercadoPagoWebhookPayloadSchema = z
  .object({
    type: z.string().trim().max(100).optional(),
    action: z.string().trim().max(100).optional(),
    topic: z.string().trim().max(100).optional(),
    data: z
      .object({
        id: mercadoPagoIdSchema.optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export type MercadoPagoWebhookPayload = z.infer<typeof mercadoPagoWebhookPayloadSchema>;
