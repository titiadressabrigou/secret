CREATE TABLE "AnimePetSettings" (
  "id" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "maxDesktop" INTEGER NOT NULL DEFAULT 3,
  "maxMobile" INTEGER NOT NULL DEFAULT 1,
  "size" INTEGER NOT NULL DEFAULT 68,
  "speed" DECIMAL(3,1) NOT NULL DEFAULT 1.0,
  "allowedRoutes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "enabledPetIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "commercialEvents" BOOLEAN NOT NULL DEFAULT true,
  "seasonalCampaign" TEXT,
  "updatedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnimePetSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AnimePetAsset" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "sourceType" TEXT NOT NULL DEFAULT 'ORIGINAL',
  "sourceUrl" TEXT,
  "licenseUrl" TEXT,
  "rightsStatus" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
  "rightsEvidence" TEXT,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "animations" JSONB,
  "createdBy" TEXT,
  "approvedBy" TEXT,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnimePetAsset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AnimePetAsset_slug_key" ON "AnimePetAsset"("slug");
CREATE INDEX "AnimePetSettings_enabled_updatedAt_idx" ON "AnimePetSettings"("enabled", "updatedAt");
CREATE INDEX "AnimePetAsset_status_rightsStatus_idx" ON "AnimePetAsset"("status", "rightsStatus");
CREATE INDEX "AnimePetAsset_createdBy_createdAt_idx" ON "AnimePetAsset"("createdBy", "createdAt");

ALTER TABLE "AnimePetSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AnimePetAsset" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "AnimePetSettings" FROM anon, authenticated;
REVOKE ALL ON TABLE "AnimePetAsset" FROM anon, authenticated;
