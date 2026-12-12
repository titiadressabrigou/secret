CREATE TABLE IF NOT EXISTS "MarketSource" (
  "id" TEXT NOT NULL,
  "sourceKey" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "baseUrl" TEXT,
  "termsUrl" TEXT,
  "allowedForResearch" BOOLEAN NOT NULL DEFAULT false,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketSource_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MarketSource_sourceKey_key" ON "MarketSource"("sourceKey");
CREATE INDEX IF NOT EXISTS "MarketSource_active_kind_idx" ON "MarketSource"("active", "kind");

CREATE TABLE IF NOT EXISTS "MarketObservation" (
  "id" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "productKey" TEXT NOT NULL,
  "merchantId" TEXT NOT NULL,
  "variantKey" TEXT,
  "material" TEXT,
  "dimensions" TEXT,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "priceCents" INTEGER NOT NULL,
  "shippingCents" INTEGER NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'BRL',
  "observedAt" TIMESTAMP(3) NOT NULL,
  "validUntil" TIMESTAMP(3),
  "active" BOOLEAN NOT NULL DEFAULT true,
  "evidenceHash" TEXT NOT NULL,
  "evidenceUrl" TEXT,
  "confidenceBps" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketObservation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MarketObservation_evidenceHash_key" ON "MarketObservation"("evidenceHash");
CREATE INDEX IF NOT EXISTS "MarketObservation_productKey_observedAt_idx" ON "MarketObservation"("productKey", "observedAt");
CREATE INDEX IF NOT EXISTS "MarketObservation_merchantId_observedAt_idx" ON "MarketObservation"("merchantId", "observedAt");
CREATE INDEX IF NOT EXISTS "MarketObservation_sourceId_observedAt_idx" ON "MarketObservation"("sourceId", "observedAt");

CREATE TABLE IF NOT EXISTS "RepricingRun" (
  "id" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRY_RUN',
  "mode" TEXT NOT NULL DEFAULT 'DRY_RUN',
  "idempotencyKey" TEXT NOT NULL,
  "createdBy" TEXT,
  "summary" JSONB,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RepricingRun_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "RepricingRun_idempotencyKey_key" ON "RepricingRun"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "RepricingRun_status_createdAt_idx" ON "RepricingRun"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "RepricingRun_createdBy_createdAt_idx" ON "RepricingRun"("createdBy", "createdAt");

CREATE TABLE IF NOT EXISTS "MarketMatch" (
  "id" TEXT NOT NULL,
  "repricingRunId" TEXT NOT NULL,
  "observationId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "comparisonStatus" TEXT NOT NULL,
  "rejectReason" TEXT,
  "similarityBps" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MarketMatch_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MarketMatch_repricingRunId_observationId_key" ON "MarketMatch"("repricingRunId", "observationId");
CREATE INDEX IF NOT EXISTS "MarketMatch_productId_comparisonStatus_idx" ON "MarketMatch"("productId", "comparisonStatus");

CREATE TABLE IF NOT EXISTS "PriceDecision" (
  "id" TEXT NOT NULL,
  "repricingRunId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "productKey" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "currentPriceCents" INTEGER NOT NULL,
  "floorPriceCents" INTEGER NOT NULL,
  "medianPriceCents" INTEGER,
  "targetMinCents" INTEGER,
  "targetMaxCents" INTEGER,
  "suggestedPriceCents" INTEGER,
  "comparableSellerCount" INTEGER NOT NULL DEFAULT 0,
  "approvedBy" TEXT,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PriceDecision_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PriceDecision_repricingRunId_productId_key" ON "PriceDecision"("repricingRunId", "productId");
CREATE INDEX IF NOT EXISTS "PriceDecision_productId_createdAt_idx" ON "PriceDecision"("productId", "createdAt");
CREATE INDEX IF NOT EXISTS "PriceDecision_status_createdAt_idx" ON "PriceDecision"("status", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MarketObservation_sourceId_fkey') THEN
    ALTER TABLE "MarketObservation" ADD CONSTRAINT "MarketObservation_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "MarketSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MarketMatch_repricingRunId_fkey') THEN
    ALTER TABLE "MarketMatch" ADD CONSTRAINT "MarketMatch_repricingRunId_fkey" FOREIGN KEY ("repricingRunId") REFERENCES "RepricingRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MarketMatch_observationId_fkey') THEN
    ALTER TABLE "MarketMatch" ADD CONSTRAINT "MarketMatch_observationId_fkey" FOREIGN KEY ("observationId") REFERENCES "MarketObservation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceDecision_repricingRunId_fkey') THEN
    ALTER TABLE "PriceDecision" ADD CONSTRAINT "PriceDecision_repricingRunId_fkey" FOREIGN KEY ("repricingRunId") REFERENCES "RepricingRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "MarketSource" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MarketObservation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RepricingRun" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MarketMatch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceDecision" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "MarketSource", "MarketObservation", "RepricingRun", "MarketMatch", "PriceDecision" FROM anon, authenticated;
