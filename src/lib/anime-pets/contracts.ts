export const ANIME_PET_STATES = [
  "IDLE",
  "WALK",
  "RUN",
  "JUMP",
  "FALL",
  "LAND",
  "SLEEP",
  "DRAG",
  "CLICK_REACTION",
  "SPECIAL_ACTION",
  "INTERACT",
  "CELEBRATE",
  "HIDDEN",
] as const;

export type AnimePetState = (typeof ANIME_PET_STATES)[number];
export type AnimePetId = "mochi" | "kira" | "byte";
export type AnimePetRightsStatus = "ORIGINAL_MDH" | "VERIFIED" | "PENDING_REVIEW" | "REJECTED";

export type AnimePetDefinition = {
  id: AnimePetId;
  name: string;
  role: string;
  description: string;
  rightsStatus: "ORIGINAL_MDH";
  sourceLabel: string;
  defaultColor: string;
};

export const ANIME_PET_DEFINITIONS: readonly AnimePetDefinition[] = [
  {
    id: "mochi",
    name: "Mochi",
    role: "companheira de vitrine",
    description: "Uma exploradora macia que celebra novas descobertas no catálogo.",
    rightsStatus: "ORIGINAL_MDH",
    sourceLabel: "Ilustração vetorial original MDH3D",
    defaultColor: "#f5a6c8",
  },
  {
    id: "kira",
    name: "Kira",
    role: "engenheira de produto",
    description: "Uma personagem original que aponta o caminho para personalização e acabamento.",
    rightsStatus: "ORIGINAL_MDH",
    sourceLabel: "Ilustração vetorial original MDH3D",
    defaultColor: "#8bd7ff",
  },
  {
    id: "byte",
    name: "Byte",
    role: "assistente de bancada",
    description: "Um pequeno companheiro técnico para a área de produtos e kits.",
    rightsStatus: "ORIGINAL_MDH",
    sourceLabel: "Ilustração vetorial original MDH3D",
    defaultColor: "#c4b5fd",
  },
] as const;

export type AnimePetPreferences = {
  selectedPetIds: AnimePetId[];
  size: number;
  speed: number;
  paused: boolean;
  hidden: boolean;
};

export const DEFAULT_ANIME_PET_PREFERENCES: AnimePetPreferences = {
  selectedPetIds: ["mochi", "kira", "byte"],
  size: 68,
  speed: 1,
  paused: false,
  hidden: false,
};

export type AnimePetAdminSettings = {
  enabled: boolean;
  maxDesktop: number;
  maxMobile: number;
  size: number;
  speed: number;
  allowedRoutes: string[];
  enabledPetIds: AnimePetId[];
  commercialEvents: boolean;
  seasonalCampaign: string | null;
};

export const DEFAULT_ANIME_PET_ADMIN_SETTINGS: AnimePetAdminSettings = {
  enabled: false,
  maxDesktop: 3,
  maxMobile: 1,
  size: 68,
  speed: 1,
  allowedRoutes: ["/", "/catalogo", "/catalogo/*"],
  enabledPetIds: ["mochi", "kira", "byte"],
  commercialEvents: true,
  seasonalCampaign: null,
};

export const DEFAULT_ANIME_PET_RUNTIME_SETTINGS: AnimePetAdminSettings = {
  ...DEFAULT_ANIME_PET_ADMIN_SETTINGS,
  enabled: true,
};

export function clampAnimePetValue(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function normalizeAnimePetPreferences(input: Partial<AnimePetPreferences>): AnimePetPreferences {
  const selectedPetIds = Array.from(new Set(input.selectedPetIds || DEFAULT_ANIME_PET_PREFERENCES.selectedPetIds))
    .filter((id): id is AnimePetId => ANIME_PET_DEFINITIONS.some((definition) => definition.id === id))
    .slice(0, 3);
  return {
    selectedPetIds: selectedPetIds.length ? selectedPetIds : ["mochi"],
    size: Math.round(clampAnimePetValue(Number(input.size ?? DEFAULT_ANIME_PET_PREFERENCES.size), 48, 92)),
    speed: Math.round(clampAnimePetValue(Number(input.speed ?? DEFAULT_ANIME_PET_PREFERENCES.speed), 0.6, 1.6) * 10) / 10,
    paused: Boolean(input.paused),
    hidden: Boolean(input.hidden),
  };
}

export function normalizeAnimePetAdminSettings(input: Partial<AnimePetAdminSettings>): AnimePetAdminSettings {
  const enabledPetIds = Array.from(new Set(input.enabledPetIds || DEFAULT_ANIME_PET_ADMIN_SETTINGS.enabledPetIds))
    .filter((id): id is AnimePetId => ANIME_PET_DEFINITIONS.some((definition) => definition.id === id))
    .slice(0, 3);
  return {
    enabled: Boolean(input.enabled),
    maxDesktop: Math.round(clampAnimePetValue(Number(input.maxDesktop ?? 3), 1, 3)),
    maxMobile: 1,
    size: Math.round(clampAnimePetValue(Number(input.size ?? 68), 48, 92)),
    speed: Math.round(clampAnimePetValue(Number(input.speed ?? 1), 0.6, 1.6) * 10) / 10,
    allowedRoutes: Array.from(new Set(input.allowedRoutes || DEFAULT_ANIME_PET_ADMIN_SETTINGS.allowedRoutes)).slice(0, 20),
    enabledPetIds: enabledPetIds.length ? enabledPetIds : ["mochi"],
    commercialEvents: input.commercialEvents !== false,
    seasonalCampaign: input.seasonalCampaign?.trim() || null,
  };
}

export function isAnimePetCriticalPath(pathname: string) {
  return /^(\/checkout|\/pagamento|\/login|\/cadastro|\/conta|\/admin|\/recuperar-senha|\/orcamento-personalizado|\/personalizar|\/rastrear)/i.test(pathname);
}

export function isAnimePetRouteAllowed(pathname: string, allowedRoutes: string[]) {
  if (isAnimePetCriticalPath(pathname)) return false;
  return allowedRoutes.some((route) => {
    if (route.endsWith("/*")) return pathname.startsWith(route.slice(0, -1));
    return pathname === route;
  });
}

export function resolveAnimePetCount(isCoarsePointer: boolean, settings: Pick<AnimePetAdminSettings, "maxDesktop" | "maxMobile">) {
  return isCoarsePointer ? 1 : Math.min(3, Math.max(1, settings.maxDesktop));
}

export function isPublishableAnimePetAsset(asset: { status: string; rightsStatus: AnimePetRightsStatus }) {
  return asset.status === "APPROVED" && (asset.rightsStatus === "ORIGINAL_MDH" || asset.rightsStatus === "VERIFIED");
}
