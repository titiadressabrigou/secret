import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { ANIME_PET_DEFINITIONS, DEFAULT_ANIME_PET_ADMIN_SETTINGS, normalizeAnimePetAdminSettings } from "@/src/lib/anime-pets/contracts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  enabled: z.boolean(),
  maxDesktop: z.number().int().min(1).max(3),
  maxMobile: z.literal(1).default(1),
  size: z.number().int().min(48).max(92),
  speed: z.number().min(0.6).max(1.6),
  allowedRoutes: z.array(z.string().trim().min(1).max(120)).max(20),
  enabledPetIds: z.array(z.enum(["mochi", "kira", "byte"])).min(1).max(3),
  commercialEvents: z.boolean(),
  seasonalCampaign: z.string().trim().max(120).nullable().optional(),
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
  const [settings, assets] = await Promise.all([
    prisma.animePetSettings.findUnique({ where: { id: "global" } }),
    prisma.animePetAsset.findMany({ orderBy: { updatedAt: "desc" }, take: 100 }),
  ]);
  return json({ ok: true, settings: settings || DEFAULT_ANIME_PET_ADMIN_SETTINGS, builtinAssets: ANIME_PET_DEFINITIONS, assets });
}

export async function PATCH(request: Request) {
  const user = await admin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "ANIME_PETS_SETTINGS_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const settings = normalizeAnimePetAdminSettings(parsed.data);
  const externalIds = settings.enabledPetIds.filter((id) => !ANIME_PET_DEFINITIONS.some((definition) => definition.id === id));
  if (externalIds.length) return json({ ok: false, code: "ANIME_PET_ASSET_NOT_APPROVED" }, { status: 409 });
  const persisted = await prisma.animePetSettings.upsert({
    where: { id: "global" },
    update: {
      enabled: settings.enabled,
      maxDesktop: settings.maxDesktop,
      maxMobile: settings.maxMobile,
      size: settings.size,
      speed: settings.speed,
      allowedRoutes: settings.allowedRoutes,
      enabledPetIds: settings.enabledPetIds,
      commercialEvents: settings.commercialEvents,
      seasonalCampaign: settings.seasonalCampaign,
      updatedBy: user.id,
    },
    create: {
      id: "global",
      enabled: settings.enabled,
      maxDesktop: settings.maxDesktop,
      maxMobile: settings.maxMobile,
      size: settings.size,
      speed: settings.speed,
      allowedRoutes: settings.allowedRoutes,
      enabledPetIds: settings.enabledPetIds,
      commercialEvents: settings.commercialEvents,
      seasonalCampaign: settings.seasonalCampaign,
      updatedBy: user.id,
    },
  });
  await prisma.adminActionLog.create({
    data: {
      actorId: user.id,
      action: "ANIME_PETS_SETTINGS_UPDATED",
      entityType: "AnimePetSettings",
      entityId: persisted.id,
      summary: settings.enabled ? "Mascotes habilitados após revisão administrativa." : "Mascotes desabilitados.",
      metadata: settings,
    },
  });
  return json({ ok: true, settings: persisted });
}
