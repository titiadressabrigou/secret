import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isMarketIntelligenceEnabled } from "@/lib/env";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { marketBatchRequestSchema } from "@/src/lib/market-intelligence-schemas";
import { persistMarketDryRun } from "@/src/lib/market-intelligence-persistence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

async function admin() {
  const user = await getServerSessionUser();
  return isAdminSession(user) ? user : null;
}

export async function GET() {
  const user = await admin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!isMarketIntelligenceEnabled()) return json({ ok: false, code: "MARKET_INTELLIGENCE_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const runs = await prisma.repricingRun.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, status: true, mode: true, summary: true, startedAt: true, finishedAt: true, createdAt: true },
  });
  return json({ ok: true, runs });
}

export async function POST(request: Request) {
  const user = await admin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!isMarketIntelligenceEnabled()) return json({ ok: false, code: "MARKET_INTELLIGENCE_DISABLED" }, { status: 503 });
  const rate = checkRateLimit(`market_intelligence_persist:${user.id}:${getClientIp(request.headers)}`, 10, 60_000);
  if (!rate.ok) return json({ ok: false, error: "Muitas persistências em sequência." }, { status: 429 });

  const parsed = marketBatchRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "MARKET_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const idempotencyKey = parsed.data.idempotencyKey || `market-${createHash("sha256").update(JSON.stringify(parsed.data.candidates)).digest("hex")}`;

  try {
    const persisted = await persistMarketDryRun({ actorId: user.id, idempotencyKey, candidates: parsed.data.candidates });
    return json({ ok: true, persisted: true, idempotencyKey, ...persisted }, { status: persisted.reused ? 200 : 201 });
  } catch (error) {
    const unavailable = error instanceof Error && error.name === "DATABASE_UNAVAILABLE";
    return json({ ok: false, code: unavailable ? "DATABASE_UNAVAILABLE" : "MARKET_PERSIST_FAILED", error: error instanceof Error ? error.message : "Não foi possível persistir o dry-run." }, { status: unavailable ? 503 : 400 });
  }
}
