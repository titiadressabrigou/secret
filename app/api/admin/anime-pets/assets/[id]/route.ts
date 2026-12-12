import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = z.object({
  status: z.enum(["DRAFT", "APPROVED", "ARCHIVED", "REJECTED"]),
  rightsStatus: z.enum(["ORIGINAL_MDH", "VERIFIED", "PENDING_REVIEW", "REJECTED"]),
  rightsEvidence: z.string().trim().min(10).max(10_000),
  licenseUrl: z.string().url().optional().nullable(),
});

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "ANIME_PET_ASSET_UPDATE_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const { id } = await context.params;
  if (parsed.data.status === "APPROVED" && !["ORIGINAL_MDH", "VERIFIED"].includes(parsed.data.rightsStatus)) {
    return json({ ok: false, code: "ANIME_PET_RIGHTS_NOT_VERIFIED" }, { status: 409 });
  }
  const asset = await prisma.animePetAsset.update({
    where: { id },
    data: {
      status: parsed.data.status,
      rightsStatus: parsed.data.rightsStatus,
      rightsEvidence: parsed.data.rightsEvidence,
      licenseUrl: parsed.data.licenseUrl || null,
      approvedBy: parsed.data.status === "APPROVED" ? user.id : null,
      approvedAt: parsed.data.status === "APPROVED" ? new Date() : null,
    },
  });
  await prisma.adminActionLog.create({
    data: {
      actorId: user.id,
      action: "ANIME_PET_ASSET_REVIEWED",
      entityType: "AnimePetAsset",
      entityId: asset.id,
      summary: `Ativo ${asset.status.toLowerCase()} após revisão de direitos.`,
      metadata: { rightsStatus: asset.rightsStatus },
    },
  });
  return json({ ok: true, asset });
}
