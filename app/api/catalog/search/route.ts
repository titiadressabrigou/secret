import { NextResponse } from "next/server";
import { z } from "zod";
import { searchCatalogProducts } from "@/lib/catalog-repository";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { serializePublicProducts } from "@/lib/public-catalog";
import { checkRateLimit, getClientIp, sanitizeTextInput } from "@/lib/security";

const optionalNumber = z.preprocess(
  (value) => value === "" || value === null || value === undefined ? undefined : value,
  z.coerce.number().finite().min(0).max(100_000).optional(),
);

const searchSchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  collection: z.string().trim().max(120).optional(),
  status: z.string().trim().max(80).optional(),
  material: z.string().trim().max(80).optional(),
  custom: z.enum(["0", "1"]).optional(),
  min: optionalNumber,
  max: optionalNumber,
  cursor: z.string().regex(/^\d{1,8}$/).optional(),
  limit: z.coerce.number().int().min(1).max(48).optional(),
  sort: z.enum(["relevance", "price-asc", "price-desc", "newest"]).optional(),
});

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = searchSchema.safeParse({
    q: url.searchParams.get("q") || undefined,
    category: url.searchParams.get("category") || undefined,
    collection: url.searchParams.get("collection") || undefined,
    status: url.searchParams.get("status") || undefined,
    material: url.searchParams.get("material") || undefined,
    custom: url.searchParams.get("custom") || undefined,
    min: url.searchParams.get("min") || undefined,
    max: url.searchParams.get("max") || undefined,
    cursor: url.searchParams.get("cursor") || undefined,
    limit: url.searchParams.get("limit") || undefined,
    sort: url.searchParams.get("sort") || undefined,
  });
  if (!parsed.success) return json({ ok: false, error: "Parâmetros de busca inválidos." }, { status: 400 });

  const rate = checkRateLimit(`catalog_search:${getClientIp(request.headers)}`, 120, 60_000);
  if (!rate.ok) {
    const response = json({ ok: false, error: "Muitas buscas em sequência.", retryAfter: rate.retryAfter }, { status: 429 });
    response.headers.set("Retry-After", String(rate.retryAfter));
    return response;
  }

  const query = parsed.data.q ? sanitizeTextInput(parsed.data.q, 120) : undefined;
  if (parsed.data.min !== undefined && parsed.data.max !== undefined && parsed.data.min > parsed.data.max) {
    return json({ ok: false, error: "A faixa de preço é inválida." }, { status: 400 });
  }

  const results = await searchCatalogProducts({
    q: query,
    category: parsed.data.category,
    collection: parsed.data.collection,
    status: parsed.data.status,
    material: parsed.data.material,
    customizableOnly: parsed.data.custom === "1",
    minPrice: parsed.data.min,
    maxPrice: parsed.data.max,
    cursor: parsed.data.cursor,
    limit: parsed.data.limit ?? 24,
    sort: parsed.data.sort,
  });

  return json({
    ok: true,
    query: query || "",
    ...results,
    items: serializePublicProducts(results.items),
  });
}
