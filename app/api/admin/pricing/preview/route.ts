import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isPricingV2Enabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { calculatePrice } from "@/src/lib/priceops/pro";
import { DEFAULT_PRICING_POLICY_PRO } from "@/src/lib/priceops/policy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const nonNegativeInteger = z.coerce.number().int().min(0).max(1_000_000_000);
const positiveInteger = z.coerce.number().int().positive().max(1_000_000_000);

const pricingInputSchema = z.object({
  directCostCents: positiveInteger.optional(),
  material: z.object({
    grams: positiveInteger,
    spoolPriceCentsPerKg: positiveInteger,
    usefulGrams: positiveInteger,
    supportGrams: nonNegativeInteger.optional(),
    purgeGrams: nonNegativeInteger.optional(),
    wasteBps: z.coerce.number().int().min(0).max(9_999).optional(),
  }).optional(),
  machine: z.object({
    productiveMinutes: positiveInteger,
    powerWatts: nonNegativeInteger.optional(),
    energyTariffCentsPerKwh: nonNegativeInteger.optional(),
    depreciationCentsPerHour: nonNegativeInteger.optional(),
    maintenanceCentsPerHour: nonNegativeInteger.optional(),
  }).optional(),
  batchUnits: positiveInteger.optional(),
  laborCents: nonNegativeInteger.optional(),
  packagingCents: nonNegativeInteger.optional(),
  hardwareCents: nonNegativeInteger.optional(),
  licenseCents: nonNegativeInteger.optional(),
  fixedOverheadCents: nonNegativeInteger.optional(),
  shippingSubsidyCents: nonNegativeInteger.optional(),
  fixedPaymentFeeCents: nonNegativeInteger.optional(),
  marketPriceCents: nonNegativeInteger.optional(),
}).refine(
  (value) => value.directCostCents !== undefined || value.material !== undefined || value.machine !== undefined,
  { message: "Informe custo direto, material ou máquina.", path: ["costBasis"] },
);

function response(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

function guard(user: Awaited<ReturnType<typeof getServerSessionUser>>) {
  if (!isAdminSession(user)) return response({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isPricingV2Enabled()) return response({ ok: false, code: "PRICING_V2_DISABLED" }, { status: 503 });
  return null;
}

export async function GET() {
  const user = await getServerSessionUser();
  const denied = guard(user);
  if (denied) return denied;
  return response({ ok: true, policy: DEFAULT_PRICING_POLICY_PRO });
}

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  const denied = guard(user);
  if (denied) return denied;

  const rate = checkRateLimit(`pricing_preview:${user?.id || "unknown"}:${getClientIp(request.headers)}`, 30, 60_000);
  if (!rate.ok) return response({ ok: false, error: "Muitas simulações em sequência." }, { status: 429 });

  const parsed = pricingInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return response({ ok: false, code: "PRICING_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = calculatePrice({ currency: "BRL", ...parsed.data }, DEFAULT_PRICING_POLICY_PRO);
    return response({ ok: true, persisted: false, policy: DEFAULT_PRICING_POLICY_PRO, result });
  } catch (error) {
    return response(
      { ok: false, code: error instanceof Error && "code" in error ? String((error as { code?: string }).code) : "PRICING_CALCULATION_FAILED", error: error instanceof Error ? error.message : "Não foi possível calcular o preço." },
      { status: 400 },
    );
  }
}
