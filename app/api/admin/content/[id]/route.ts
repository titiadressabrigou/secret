import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isContentStudioEnabled } from "@/lib/env";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const actionSchema = z.object({ action: z.enum(["submit_review", "approve", "schedule", "reject"]), scheduledAt: z.string().datetime().optional() });

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function POST(request: Request, context: Context) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isContentStudioEnabled()) return json({ ok: false, code: "CONTENT_STUDIO_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const { id } = await context.params;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "CONTENT_ACTION_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const campaign = await prisma.contentCampaign.findUnique({ where: { id } });
  if (!campaign) return json({ ok: false, code: "CONTENT_NOT_FOUND" }, { status: 404 });

  const nextStatus = {
    submit_review: campaign.status === "DRAFT" ? "REVIEW" : null,
    approve: campaign.status === "REVIEW" ? "APPROVED" : null,
    schedule: campaign.status === "APPROVED" && parsed.data.scheduledAt ? "SCHEDULED" : null,
    reject: ["REVIEW", "APPROVED", "SCHEDULED"].includes(campaign.status) ? "DRAFT" : null,
  }[parsed.data.action];
  if (!nextStatus) return json({ ok: false, code: "CONTENT_INVALID_TRANSITION" }, { status: 409 });

  const updated = await prisma.contentCampaign.update({
    where: { id },
    data: {
      status: nextStatus,
      scheduledAt: parsed.data.action === "schedule" && parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : campaign.scheduledAt,
      approvedBy: parsed.data.action === "approve" ? user.id : campaign.approvedBy,
      approvedAt: parsed.data.action === "approve" ? new Date() : campaign.approvedAt,
    },
  });
  await prisma.adminActionLog.create({
    data: { actorId: user.id, action: `CONTENT_CAMPAIGN_${parsed.data.action.toUpperCase()}`, entityType: "ContentCampaign", entityId: id, summary: `Campanha transicionada para ${nextStatus}.`, metadata: { from: campaign.status, to: nextStatus } },
  });
  return json({ ok: true, campaign: updated });
}
