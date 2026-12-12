import { NextResponse } from "next/server";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isMarketIntelligenceEnabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { simulateMarketRepricing } from "@/src/lib/market-intelligence";
import { marketBatchRequestSchema } from "@/src/lib/market-intelligence-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isMarketIntelligenceEnabled()) return json({ ok: false, code: "MARKET_INTELLIGENCE_DISABLED" }, { status: 503 });

  const rate = checkRateLimit(`market_intelligence:${user.id}:${getClientIp(request.headers)}`, 20, 60_000);
  if (!rate.ok) return json({ ok: false, error: "Muitas simulações em sequência." }, { status: 429 });

  const parsed = marketBatchRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "MARKET_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });

  try {
    return json({ ok: true, ...simulateMarketRepricing(parsed.data.candidates) });
  } catch (error) {
    return json(
      {
        ok: false,
        code: error instanceof Error && "code" in error ? String((error as { code?: string }).code) : "MARKET_SIMULATION_FAILED",
        error: error instanceof Error ? error.message : "Não foi possível simular o lote.",
      },
      { status: 400 },
    );
  }
}
