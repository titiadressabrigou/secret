CREATE TABLE IF NOT EXISTS "ContentCampaign" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "sourceType" TEXT NOT NULL DEFAULT 'MANUAL',
  "sourceRef" TEXT,
  "objective" TEXT NOT NULL,
  "cta" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "channels" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "script" TEXT,
  "mediaAssetIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "scheduledAt" TIMESTAMP(3),
  "createdBy" TEXT,
  "approvedBy" TEXT,
  "approvedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "metrics" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContentCampaign_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ContentCampaign_status_updatedAt_idx" ON "ContentCampaign"("status", "updatedAt");
CREATE INDEX IF NOT EXISTS "ContentCampaign_createdBy_createdAt_idx" ON "ContentCampaign"("createdBy", "createdAt");
ALTER TABLE "ContentCampaign" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "ContentCampaign" FROM anon, authenticated;
