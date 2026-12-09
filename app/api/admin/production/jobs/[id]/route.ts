import { NextResponse } from "next/server";
import { ProductionJobStatus } from "@prisma/client";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { ProductionTransitionError, transitionProductionJob } from "@/src/lib/production/workflow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

const patchSchema = z.object({
  status: z.nativeEnum(ProductionJobStatus),
  message: z.string().trim().max(1_000).optional(),
  actualMinutes: z.number().int().min(0).max(100_000).optional(),
  actualGrams: z.number().int().min(0).max(100_000).optional(),
  printerId: z.string().trim().max(120).nullable().optional(),
});

export async function PATCH(request: Request, context: Context) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "PRODUCTION_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  try {
    const job = await transitionProductionJob({ jobId: id, actorId: user.id, to: parsed.data.status, message: parsed.data.message, actualMinutes: parsed.data.actualMinutes, actualGrams: parsed.data.actualGrams, printerId: parsed.data.printerId });
    return json({ ok: true, job });
  } catch (error) {
    if (error instanceof ProductionTransitionError) return json({ ok: false, code: "PRODUCTION_TRANSITION_INVALID", error: error.message }, { status: 409 });
    return json({ ok: false, code: "PRODUCTION_UPDATE_FAILED" }, { status: 503 });
  }
}
