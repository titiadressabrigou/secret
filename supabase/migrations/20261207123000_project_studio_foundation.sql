DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProjectStatus') THEN
    CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'VALIDATING', 'REVIEW', 'READY', 'PUBLISHED', 'ARCHIVED', 'ERROR');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProjectLicenseStatus') THEN
    CREATE TYPE "ProjectLicenseStatus" AS ENUM ('UNKNOWN', 'REVIEW_REQUIRED', 'VERIFIED', 'RESTRICTED', 'EXPIRED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "Project" (
  "id" TEXT NOT NULL,
  "ownerUserId" TEXT,
  "productId" TEXT,
  "slug" TEXT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
  "licenseStatus" "ProjectLicenseStatus" NOT NULL DEFAULT 'UNKNOWN',
  "commercialPhysicalUse" BOOLEAN NOT NULL DEFAULT false,
  "commercialDigitalUse" BOOLEAN NOT NULL DEFAULT false,
  "imageUseApproved" BOOLEAN NOT NULL DEFAULT false,
  "sourceUrl" TEXT,
  "sourceAuthor" TEXT,
  "validationError" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Project_slug_key" ON "Project"("slug");
CREATE INDEX IF NOT EXISTS "Project_ownerUserId_status_updatedAt_idx" ON "Project"("ownerUserId", "status", "updatedAt");
CREATE INDEX IF NOT EXISTS "Project_productId_status_idx" ON "Project"("productId", "status");

CREATE TABLE IF NOT EXISTS "ProjectVersion" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "sourceHash" TEXT,
  "technicalMetadata" JSONB,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProjectVersion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ProjectVersion_projectId_version_key" ON "ProjectVersion"("projectId", "version");
CREATE INDEX IF NOT EXISTS "ProjectVersion_createdBy_createdAt_idx" ON "ProjectVersion"("createdBy", "createdAt");

CREATE TABLE IF NOT EXISTS "ProjectAsset" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "versionId" TEXT,
  "fileAssetId" TEXT NOT NULL,
  "assetType" TEXT NOT NULL,
  "isOriginal" BOOLEAN NOT NULL DEFAULT true,
  "isPublic" BOOLEAN NOT NULL DEFAULT false,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProjectAsset_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProjectAsset_projectId_assetType_createdAt_idx" ON "ProjectAsset"("projectId", "assetType", "createdAt");
CREATE INDEX IF NOT EXISTS "ProjectAsset_versionId_idx" ON "ProjectAsset"("versionId");

CREATE TABLE IF NOT EXISTS "ProjectLicense" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "versionId" TEXT,
  "evidenceFileId" TEXT,
  "status" "ProjectLicenseStatus" NOT NULL DEFAULT 'UNKNOWN',
  "licenseType" TEXT NOT NULL,
  "sourceUrl" TEXT,
  "sourceAuthor" TEXT,
  "attribution" TEXT,
  "commercialPhysicalUse" BOOLEAN NOT NULL DEFAULT false,
  "commercialDigitalUse" BOOLEAN NOT NULL DEFAULT false,
  "expiresAt" TIMESTAMP(3),
  "notes" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProjectLicense_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProjectLicense_projectId_status_updatedAt_idx" ON "ProjectLicense"("projectId", "status", "updatedAt");
CREATE INDEX IF NOT EXISTS "ProjectLicense_versionId_idx" ON "ProjectLicense"("versionId");
CREATE INDEX IF NOT EXISTS "ProjectLicense_evidenceFileId_idx" ON "ProjectLicense"("evidenceFileId");

CREATE TABLE IF NOT EXISTS "ProjectImportJob" (
  "id" TEXT NOT NULL,
  "createdBy" TEXT,
  "idempotencyKey" TEXT,
  "sourceName" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PREVIEW',
  "totalRows" INTEGER NOT NULL DEFAULT 0,
  "acceptedRows" INTEGER NOT NULL DEFAULT 0,
  "reviewRows" INTEGER NOT NULL DEFAULT 0,
  "rejectedRows" INTEGER NOT NULL DEFAULT 0,
  "report" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProjectImportJob_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ProjectImportJob_idempotencyKey_key" ON "ProjectImportJob"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "ProjectImportJob_createdBy_createdAt_idx" ON "ProjectImportJob"("createdBy", "createdAt");
CREATE INDEX IF NOT EXISTS "ProjectImportJob_status_updatedAt_idx" ON "ProjectImportJob"("status", "updatedAt");

CREATE TABLE IF NOT EXISTS "ProjectImportRow" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "rowNumber" INTEGER NOT NULL,
  "sku" TEXT,
  "title" TEXT,
  "status" TEXT NOT NULL,
  "error" TEXT,
  "raw" JSONB,
  "normalized" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "projectId" TEXT,
  CONSTRAINT "ProjectImportRow_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ProjectImportRow_jobId_rowNumber_key" ON "ProjectImportRow"("jobId", "rowNumber");
CREATE INDEX IF NOT EXISTS "ProjectImportRow_sku_status_idx" ON "ProjectImportRow"("sku", "status");
CREATE INDEX IF NOT EXISTS "ProjectImportRow_projectId_idx" ON "ProjectImportRow"("projectId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Project_ownerUserId_fkey') THEN
    ALTER TABLE "Project" ADD CONSTRAINT "Project_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Project_productId_fkey') THEN
    ALTER TABLE "Project" ADD CONSTRAINT "Project_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectVersion_projectId_fkey') THEN
    ALTER TABLE "ProjectVersion" ADD CONSTRAINT "ProjectVersion_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectVersion_createdBy_fkey') THEN
    ALTER TABLE "ProjectVersion" ADD CONSTRAINT "ProjectVersion_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectAsset_projectId_fkey') THEN
    ALTER TABLE "ProjectAsset" ADD CONSTRAINT "ProjectAsset_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectAsset_versionId_fkey') THEN
    ALTER TABLE "ProjectAsset" ADD CONSTRAINT "ProjectAsset_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "ProjectVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectAsset_fileAssetId_fkey') THEN
    ALTER TABLE "ProjectAsset" ADD CONSTRAINT "ProjectAsset_fileAssetId_fkey" FOREIGN KEY ("fileAssetId") REFERENCES "FileAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectLicense_projectId_fkey') THEN
    ALTER TABLE "ProjectLicense" ADD CONSTRAINT "ProjectLicense_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectLicense_versionId_fkey') THEN
    ALTER TABLE "ProjectLicense" ADD CONSTRAINT "ProjectLicense_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "ProjectVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectLicense_evidenceFileId_fkey') THEN
    ALTER TABLE "ProjectLicense" ADD CONSTRAINT "ProjectLicense_evidenceFileId_fkey" FOREIGN KEY ("evidenceFileId") REFERENCES "FileAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectImportJob_createdBy_fkey') THEN
    ALTER TABLE "ProjectImportJob" ADD CONSTRAINT "ProjectImportJob_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectImportRow_jobId_fkey') THEN
    ALTER TABLE "ProjectImportRow" ADD CONSTRAINT "ProjectImportRow_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ProjectImportJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectImportRow_projectId_fkey') THEN
    ALTER TABLE "ProjectImportRow" ADD CONSTRAINT "ProjectImportRow_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "pricingSnapshot" JSONB;

ALTER TABLE "Project" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProjectVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProjectAsset" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProjectLicense" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProjectImportJob" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProjectImportRow" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "Project", "ProjectVersion", "ProjectAsset", "ProjectLicense", "ProjectImportJob", "ProjectImportRow" FROM anon, authenticated;
