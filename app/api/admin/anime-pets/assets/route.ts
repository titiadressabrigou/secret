import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const assetSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  name: z.string().trim().min(2).max(160),
  sourceType: z.enum(["ORIGINAL", "LICENSED_MARKETPLACE", "CC0", "CUSTOM_LICENSE"]),
  sourceUrl: z.string().url().optional().nullable(),
  licenseUrl: z.string().url().optional().nullable(),
  rightsStatus: z.enum(["ORIGINAL_MDH", "VERIFIED", "PENDING_REVIEW", "REJECTED"]),
  rightsEvidence: z.string().trim().min(10).max(10_000),
  animations: z.record(z.string(), z.unknown()).optional(),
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
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const assets = await prisma.animePetAsset.findMany({ orderBy: { updatedAt: "desc" }, take: 100 });
  return json({ ok: true, assets });
}

export async function POST(request: Request) {
  const user = await admin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = assetSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "ANIME_PET_ASSET_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const { animations, ...assetData } = parsed.data;
  const asset = await prisma.animePetAsset.create({
    data: {
      ...assetData,
      sourceUrl: assetData.sourceUrl || null,
      licenseUrl: assetData.licenseUrl || null,
      ...(animations ? { animations: animations as Prisma.InputJsonValue } : {}),
      createdBy: user.id,
      status: "DRAFT",
    },
  });
  await prisma.adminActionLog.create({
    data: {
      actorId: user.id,
      action: "ANIME_PET_ASSET_CREATED",
      entityType: "AnimePetAsset",
      entityId: asset.id,
      summary: "Ativo de mascote criado como rascunho para revisão de direitos.",
      metadata: { rightsStatus: asset.rightsStatus, sourceType: asset.sourceType },
    },
  });
  return json({ ok: true, asset }, { status: 201 });
}
