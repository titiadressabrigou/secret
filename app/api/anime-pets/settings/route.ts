import { NextResponse } from "next/server";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import {
  DEFAULT_ANIME_PET_RUNTIME_SETTINGS,
  normalizeAnimePetAdminSettings,
  type AnimePetAdminSettings,
} from "@/src/lib/anime-pets/contracts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

function toRuntimeSettings(value: Partial<AnimePetAdminSettings>) {
  return normalizeAnimePetAdminSettings({ ...DEFAULT_ANIME_PET_RUNTIME_SETTINGS, ...value });
}

export async function GET() {
  let settings = DEFAULT_ANIME_PET_RUNTIME_SETTINGS;

  try {
    if (await canConnectToDatabase()) {
      const persisted = await prisma.animePetSettings.findUnique({ where: { id: "global" } });
      if (persisted) {
        settings = toRuntimeSettings({
          enabled: persisted.enabled,
          maxDesktop: persisted.maxDesktop,
          maxMobile: persisted.maxMobile,
          size: persisted.size,
          speed: Number(persisted.speed),
          allowedRoutes: Array.isArray(persisted.allowedRoutes)
            ? persisted.allowedRoutes.filter((item): item is string => typeof item === "string")
            : undefined,
          enabledPetIds: Array.isArray(persisted.enabledPetIds)
            ? persisted.enabledPetIds.filter((item): item is "mochi" | "kira" | "byte" => item === "mochi" || item === "kira" || item === "byte")
            : undefined,
          commercialEvents: persisted.commercialEvents,
          seasonalCampaign: persisted.seasonalCampaign,
        });
      }
    }
  } catch {
    settings = DEFAULT_ANIME_PET_RUNTIME_SETTINGS;
  }

  return json({ ok: true, settings });
}
