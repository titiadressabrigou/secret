import { NextResponse } from "next/server";
import { ProductionJobStatus } from "@prisma/client";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { enqueueProductionForOrder, listProductionJobs } from "@/src/lib/production/workflow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function GET(request: Request) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const status = new URL(request.url).searchParams.get("status") as ProductionJobStatus | null;
  const validStatus = status && Object.values(ProductionJobStatus).includes(status) ? status : undefined;
  return json({ ok: true, jobs: await listProductionJobs({ status: validStatus }) });
}

const createSchema = z.object({ orderId: z.string().trim().min(1).max(120) });

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "PRODUCTION_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const jobs = await enqueueProductionForOrder(parsed.data.orderId, user.id);
  return json({ ok: true, jobs }, { status: 201 });
}
