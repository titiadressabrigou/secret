import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { isPricingV2Enabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { createPricingBatch, listPricingBatches } from "@/src/lib/pricing/batch-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function GET() {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const batches = await listPricingBatches();
  return json({ ok: true, enabled: isPricingV2Enabled(), batches });
}

const inputSchema = z.object({
  productIds: z.array(z.string().trim().min(1).max(120)).max(2_000).optional(),
});

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isPricingV2Enabled()) return json({ ok: false, code: "PRICING_V2_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return json({ ok: false, code: "PRICING_BATCH_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const batch = await createPricingBatch({ actorId: user.id, productIds: parsed.data.productIds });
  return json({ ok: true, batch }, { status: 201 });
}
