import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isContentStudioEnabled } from "@/lib/env";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const campaignSchema = z.object({
  title: z.string().trim().min(2).max(180),
  sourceType: z.enum(["PRODUCT", "LANDING", "MANUAL", "TREND"]).default("MANUAL"),
  sourceRef: z.string().trim().max(500).optional(),
  objective: z.string().trim().min(10).max(1_000),
  cta: z.string().trim().min(2).max(240),
  channels: z.array(z.enum(["reel", "carousel", "story", "blog", "faq"])).min(1).max(5),
  script: z.string().trim().max(20_000).optional(),
  scheduledAt: z.string().datetime().optional(),
});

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
  if (!isContentStudioEnabled()) return json({ ok: false, code: "CONTENT_STUDIO_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const campaigns = await prisma.contentCampaign.findMany({ orderBy: { updatedAt: "desc" }, take: 100 });
  return json({ ok: true, campaigns });
}

export async function POST(request: Request) {
  const user = await admin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!isContentStudioEnabled()) return json({ ok: false, code: "CONTENT_STUDIO_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = campaignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "CONTENT_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });

  const campaign = await prisma.contentCampaign.create({
    data: {
      ...parsed.data,
      sourceRef: parsed.data.sourceRef || null,
      script: parsed.data.script || null,
      scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
      createdBy: user.id,
    },
  });
  await prisma.adminActionLog.create({
    data: { actorId: user.id, action: "CONTENT_CAMPAIGN_CREATED", entityType: "ContentCampaign", entityId: campaign.id, summary: "Campanha criada como rascunho.", metadata: { status: campaign.status } },
  });
  return json({ ok: true, campaign }, { status: 201 });
}
