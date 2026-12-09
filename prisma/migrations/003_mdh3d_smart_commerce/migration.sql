DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PricingVersionStatus') THEN
    CREATE TYPE "PricingVersionStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PriceBatchStatus') THEN
    CREATE TYPE "PriceBatchStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'REJECTED', 'ROLLED_BACK');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReservationStatus') THEN
    CREATE TYPE "ReservationStatus" AS ENUM ('ACTIVE', 'RELEASED', 'CONSUMED', 'EXPIRED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StockMovementType') THEN
    CREATE TYPE "StockMovementType" AS ENUM ('INBOUND', 'RESERVE', 'RELEASE', 'CONSUME', 'ADJUSTMENT', 'RETURN');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProductionJobStatus') THEN
    CREATE TYPE "ProductionJobStatus" AS ENUM ('QUEUED', 'PRINTING', 'QUALITY_ASSURANCE', 'PACKED', 'SHIPPED', 'FAILED', 'CANCELED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ConversationMode') THEN
    CREATE TYPE "ConversationMode" AS ENUM ('BOT_ACTIVE', 'HUMAN_PENDING', 'HUMAN_ACTIVE', 'RESOLVED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OutboxStatus') THEN
    CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED', 'CANCELED');
  END IF;
END $$;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE "CatalogReview" ADD COLUMN IF NOT EXISTS "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "CatalogReview" ADD COLUMN IF NOT EXISTS "videos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE TABLE IF NOT EXISTS "PricingVersion" (
  "id" TEXT NOT NULL,
  "version" TEXT NOT NULL,
  "status" "PricingVersionStatus" NOT NULL DEFAULT 'DRAFT',
  "currency" TEXT NOT NULL DEFAULT 'BRL',
  "policy" JSONB NOT NULL,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PricingVersion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PricingVersion_version_key" ON "PricingVersion"("version");
CREATE INDEX IF NOT EXISTS "PricingVersion_status_updatedAt_idx" ON "PricingVersion"("status", "updatedAt");

CREATE TABLE IF NOT EXISTS "PriceBatch" (
  "id" TEXT NOT NULL,
  "pricingVersionId" TEXT NOT NULL,
  "status" "PriceBatchStatus" NOT NULL DEFAULT 'DRAFT',
  "createdBy" TEXT,
  "approvedBy" TEXT,
  "approvalNote" TEXT,
  "expectedRevision" INTEGER,
  "version" INTEGER NOT NULL DEFAULT 1,
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PriceBatch_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "PriceBatch_status_updatedAt_idx" ON "PriceBatch"("status", "updatedAt");
CREATE INDEX IF NOT EXISTS "PriceBatch_createdBy_createdAt_idx" ON "PriceBatch"("createdBy", "createdAt");

CREATE TABLE IF NOT EXISTS "PriceBatchItem" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "currentPricePix" DECIMAL(10,2) NOT NULL,
  "currentPriceCard" DECIMAL(10,2) NOT NULL,
  "proposedPricePix" DECIMAL(10,2) NOT NULL,
  "proposedPriceCard" DECIMAL(10,2) NOT NULL,
  "floorPrice" DECIMAL(10,2) NOT NULL,
  "costSnapshot" JSONB NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PriceBatchItem_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PriceBatchItem_batchId_productId_variantId_key" ON "PriceBatchItem"("batchId", "productId", "variantId");
CREATE INDEX IF NOT EXISTS "PriceBatchItem_productId_createdAt_idx" ON "PriceBatchItem"("productId", "createdAt");

CREATE TABLE IF NOT EXISTS "StockReservation" (
  "id" TEXT NOT NULL,
  "orderId" TEXT,
  "cartId" TEXT,
  "productId" TEXT,
  "variantId" TEXT,
  "quantity" INTEGER NOT NULL,
  "status" "ReservationStatus" NOT NULL DEFAULT 'ACTIVE',
  "idempotencyKey" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "releasedAt" TIMESTAMP(3),
  "consumedAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StockReservation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StockReservation_idempotencyKey_key" ON "StockReservation"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "StockReservation_orderId_status_idx" ON "StockReservation"("orderId", "status");
CREATE INDEX IF NOT EXISTS "StockReservation_productId_status_expiresAt_idx" ON "StockReservation"("productId", "status", "expiresAt");
CREATE INDEX IF NOT EXISTS "StockReservation_expiresAt_status_idx" ON "StockReservation"("expiresAt", "status");

CREATE TABLE IF NOT EXISTS "StockMovement" (
  "id" TEXT NOT NULL,
  "productId" TEXT,
  "variantId" TEXT,
  "type" "StockMovementType" NOT NULL,
  "quantity" INTEGER NOT NULL,
  "referenceType" TEXT,
  "referenceId" TEXT,
  "reason" TEXT NOT NULL,
  "createdBy" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "StockMovement_productId_createdAt_idx" ON "StockMovement"("productId", "createdAt");
CREATE INDEX IF NOT EXISTS "StockMovement_type_createdAt_idx" ON "StockMovement"("type", "createdAt");
CREATE INDEX IF NOT EXISTS "StockMovement_referenceType_referenceId_idx" ON "StockMovement"("referenceType", "referenceId");

CREATE TABLE IF NOT EXISTS "Material" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "manufacturer" TEXT,
  "color" TEXT,
  "costCentsPerKg" INTEGER NOT NULL,
  "usefulGrams" INTEGER NOT NULL DEFAULT 1000,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Material_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Material_name_kind_color_key" ON "Material"("name", "kind", "color");
CREATE INDEX IF NOT EXISTS "Material_active_kind_idx" ON "Material"("active", "kind");

CREATE TABLE IF NOT EXISTS "MaterialLot" (
  "id" TEXT NOT NULL,
  "materialId" TEXT NOT NULL,
  "lotCode" TEXT NOT NULL,
  "purchasedGrams" INTEGER NOT NULL,
  "remainingGrams" INTEGER NOT NULL,
  "costCentsPerKg" INTEGER NOT NULL,
  "purchasedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MaterialLot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MaterialLot_materialId_lotCode_key" ON "MaterialLot"("materialId", "lotCode");
CREATE INDEX IF NOT EXISTS "MaterialLot_remainingGrams_expiresAt_idx" ON "MaterialLot"("remainingGrams", "expiresAt");

CREATE TABLE IF NOT EXISTS "Printer" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "model" TEXT,
  "status" TEXT NOT NULL DEFAULT 'available',
  "productiveHours" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "hourlyRateCents" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Printer_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Printer_name_key" ON "Printer"("name");
CREATE INDEX IF NOT EXISTS "Printer_status_updatedAt_idx" ON "Printer"("status", "updatedAt");

CREATE TABLE IF NOT EXISTS "ProductionJob" (
  "id" TEXT NOT NULL,
  "orderId" TEXT,
  "orderItemId" TEXT,
  "productId" TEXT,
  "variantId" TEXT,
  "printerId" TEXT,
  "createdBy" TEXT,
  "status" "ProductionJobStatus" NOT NULL DEFAULT 'QUEUED',
  "priority" INTEGER NOT NULL DEFAULT 0,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "material" TEXT,
  "color" TEXT,
  "plannedMinutes" INTEGER,
  "actualMinutes" INTEGER,
  "plannedGrams" INTEGER,
  "actualGrams" INTEGER,
  "dueAt" TIMESTAMP(3),
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "failureReason" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductionJob_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ProductionJob_status_priority_dueAt_idx" ON "ProductionJob"("status", "priority", "dueAt");
CREATE INDEX IF NOT EXISTS "ProductionJob_orderId_createdAt_idx" ON "ProductionJob"("orderId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProductionJob_productId_status_idx" ON "ProductionJob"("productId", "status");

CREATE TABLE IF NOT EXISTS "ProductionEvent" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "message" TEXT,
  "metadata" JSONB,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductionEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ProductionEvent_jobId_createdAt_idx" ON "ProductionEvent"("jobId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProductionEvent_type_createdAt_idx" ON "ProductionEvent"("type", "createdAt");

CREATE TABLE IF NOT EXISTS "ProductSearchIndex" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "normalizedText" TEXT NOT NULL,
  "synonyms" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "availability" TEXT NOT NULL DEFAULT 'available',
  "relevanceScore" DECIMAL(8,3) NOT NULL DEFAULT 0,
  "indexedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductSearchIndex_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ProductSearchIndex_productId_key" ON "ProductSearchIndex"("productId");
CREATE INDEX IF NOT EXISTS "ProductSearchIndex_availability_updatedAt_idx" ON "ProductSearchIndex"("availability", "updatedAt");
CREATE INDEX IF NOT EXISTS "ProductSearchIndex_normalizedText_trgm_idx" ON "ProductSearchIndex" USING GIN ("normalizedText" gin_trgm_ops);

CREATE TABLE IF NOT EXISTS "ConversationAssignment" (
  "id" TEXT NOT NULL,
  "threadId" TEXT NOT NULL,
  "assigneeId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "reason" TEXT,
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "releasedAt" TIMESTAMP(3),
  CONSTRAINT "ConversationAssignment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ConversationAssignment_threadId_status_idx" ON "ConversationAssignment"("threadId", "status");
CREATE INDEX IF NOT EXISTS "ConversationAssignment_assigneeId_status_idx" ON "ConversationAssignment"("assigneeId", "status");

CREATE TABLE IF NOT EXISTS "HandoffEvent" (
  "id" TEXT NOT NULL,
  "threadId" TEXT NOT NULL,
  "fromMode" "ConversationMode" NOT NULL,
  "toMode" "ConversationMode" NOT NULL,
  "reason" TEXT NOT NULL,
  "summary" TEXT,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HandoffEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "HandoffEvent_threadId_createdAt_idx" ON "HandoffEvent"("threadId", "createdAt");
CREATE INDEX IF NOT EXISTS "HandoffEvent_toMode_createdAt_idx" ON "HandoffEvent"("toMode", "createdAt");

CREATE TABLE IF NOT EXISTS "MessageOutbox" (
  "id" TEXT NOT NULL,
  "threadId" TEXT NOT NULL,
  "channel" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
  "idempotencyKey" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sentAt" TIMESTAMP(3),
  "providerMessageId" TEXT,
  "lastError" TEXT,
  "payload" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MessageOutbox_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MessageOutbox_idempotencyKey_key" ON "MessageOutbox"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "MessageOutbox_status_scheduledAt_idx" ON "MessageOutbox"("status", "scheduledAt");
CREATE INDEX IF NOT EXISTS "MessageOutbox_threadId_createdAt_idx" ON "MessageOutbox"("threadId", "createdAt");

CREATE TABLE IF NOT EXISTS "WebhookEvent" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "externalEventId" TEXT NOT NULL,
  "signatureValid" BOOLEAN NOT NULL DEFAULT false,
  "status" TEXT NOT NULL DEFAULT 'RECEIVED',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "payload" JSONB NOT NULL,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WebhookEvent_provider_externalEventId_key" ON "WebhookEvent"("provider", "externalEventId");
CREATE INDEX IF NOT EXISTS "WebhookEvent_provider_status_receivedAt_idx" ON "WebhookEvent"("provider", "status", "receivedAt");

CREATE TABLE IF NOT EXISTS "AiRun" (
  "id" TEXT NOT NULL,
  "threadId" TEXT,
  "provider" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "promptVersion" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'COMPLETED',
  "toolCalls" JSONB,
  "response" JSONB,
  "inputTokens" INTEGER,
  "outputTokens" INTEGER,
  "errorCode" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiRun_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AiRun_threadId_createdAt_idx" ON "AiRun"("threadId", "createdAt");
CREATE INDEX IF NOT EXISTS "AiRun_status_createdAt_idx" ON "AiRun"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "KnowledgeArticle" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "updatedBy" TEXT,
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KnowledgeArticle_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "KnowledgeArticle_slug_key" ON "KnowledgeArticle"("slug");
CREATE INDEX IF NOT EXISTS "KnowledgeArticle_status_publishedAt_idx" ON "KnowledgeArticle"("status", "publishedAt");

CREATE TABLE IF NOT EXISTS "DigitalEntitlement" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "fileAssetId" TEXT,
  "tokenHash" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "downloadCount" INTEGER NOT NULL DEFAULT 0,
  "downloadLimit" INTEGER NOT NULL DEFAULT 5,
  "expiresAt" TIMESTAMP(3),
  "lastDownloadedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DigitalEntitlement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "DigitalEntitlement_tokenHash_key" ON "DigitalEntitlement"("tokenHash");
CREATE INDEX IF NOT EXISTS "DigitalEntitlement_userId_status_idx" ON "DigitalEntitlement"("userId", "status");
CREATE INDEX IF NOT EXISTS "DigitalEntitlement_orderId_idx" ON "DigitalEntitlement"("orderId");
CREATE INDEX IF NOT EXISTS "DigitalEntitlement_productId_status_idx" ON "DigitalEntitlement"("productId", "status");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PricingVersion_createdBy_fkey') THEN ALTER TABLE "PricingVersion" ADD CONSTRAINT "PricingVersion_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceBatch_pricingVersionId_fkey') THEN ALTER TABLE "PriceBatch" ADD CONSTRAINT "PriceBatch_pricingVersionId_fkey" FOREIGN KEY ("pricingVersionId") REFERENCES "PricingVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceBatch_createdBy_fkey') THEN ALTER TABLE "PriceBatch" ADD CONSTRAINT "PriceBatch_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceBatch_approvedBy_fkey') THEN ALTER TABLE "PriceBatch" ADD CONSTRAINT "PriceBatch_approvedBy_fkey" FOREIGN KEY ("approvedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceBatchItem_batchId_fkey') THEN ALTER TABLE "PriceBatchItem" ADD CONSTRAINT "PriceBatchItem_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "PriceBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceBatchItem_productId_fkey') THEN ALTER TABLE "PriceBatchItem" ADD CONSTRAINT "PriceBatchItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceBatchItem_variantId_fkey') THEN ALTER TABLE "PriceBatchItem" ADD CONSTRAINT "PriceBatchItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StockReservation_orderId_fkey') THEN ALTER TABLE "StockReservation" ADD CONSTRAINT "StockReservation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StockReservation_productId_fkey') THEN ALTER TABLE "StockReservation" ADD CONSTRAINT "StockReservation_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StockReservation_variantId_fkey') THEN ALTER TABLE "StockReservation" ADD CONSTRAINT "StockReservation_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StockMovement_productId_fkey') THEN ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StockMovement_variantId_fkey') THEN ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StockMovement_createdBy_fkey') THEN ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MaterialLot_materialId_fkey') THEN ALTER TABLE "MaterialLot" ADD CONSTRAINT "MaterialLot_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionJob_orderId_fkey') THEN ALTER TABLE "ProductionJob" ADD CONSTRAINT "ProductionJob_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionJob_orderItemId_fkey') THEN ALTER TABLE "ProductionJob" ADD CONSTRAINT "ProductionJob_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionJob_productId_fkey') THEN ALTER TABLE "ProductionJob" ADD CONSTRAINT "ProductionJob_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionJob_variantId_fkey') THEN ALTER TABLE "ProductionJob" ADD CONSTRAINT "ProductionJob_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionJob_printerId_fkey') THEN ALTER TABLE "ProductionJob" ADD CONSTRAINT "ProductionJob_printerId_fkey" FOREIGN KEY ("printerId") REFERENCES "Printer"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionJob_createdBy_fkey') THEN ALTER TABLE "ProductionJob" ADD CONSTRAINT "ProductionJob_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionEvent_jobId_fkey') THEN ALTER TABLE "ProductionEvent" ADD CONSTRAINT "ProductionEvent_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ProductionJob"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductionEvent_createdBy_fkey') THEN ALTER TABLE "ProductionEvent" ADD CONSTRAINT "ProductionEvent_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductSearchIndex_productId_fkey') THEN ALTER TABLE "ProductSearchIndex" ADD CONSTRAINT "ProductSearchIndex_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ConversationAssignment_threadId_fkey') THEN ALTER TABLE "ConversationAssignment" ADD CONSTRAINT "ConversationAssignment_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "ChatThread"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ConversationAssignment_assigneeId_fkey') THEN ALTER TABLE "ConversationAssignment" ADD CONSTRAINT "ConversationAssignment_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HandoffEvent_threadId_fkey') THEN ALTER TABLE "HandoffEvent" ADD CONSTRAINT "HandoffEvent_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "ChatThread"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HandoffEvent_createdBy_fkey') THEN ALTER TABLE "HandoffEvent" ADD CONSTRAINT "HandoffEvent_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MessageOutbox_threadId_fkey') THEN ALTER TABLE "MessageOutbox" ADD CONSTRAINT "MessageOutbox_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "ChatThread"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiRun_threadId_fkey') THEN ALTER TABLE "AiRun" ADD CONSTRAINT "AiRun_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "ChatThread"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'KnowledgeArticle_updatedBy_fkey') THEN ALTER TABLE "KnowledgeArticle" ADD CONSTRAINT "KnowledgeArticle_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DigitalEntitlement_userId_fkey') THEN ALTER TABLE "DigitalEntitlement" ADD CONSTRAINT "DigitalEntitlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DigitalEntitlement_orderId_fkey') THEN ALTER TABLE "DigitalEntitlement" ADD CONSTRAINT "DigitalEntitlement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DigitalEntitlement_productId_fkey') THEN ALTER TABLE "DigitalEntitlement" ADD CONSTRAINT "DigitalEntitlement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DigitalEntitlement_fileAssetId_fkey') THEN ALTER TABLE "DigitalEntitlement" ADD CONSTRAINT "DigitalEntitlement_fileAssetId_fkey" FOREIGN KEY ("fileAssetId") REFERENCES "FileAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF;
END $$;

ALTER TABLE "PricingVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceBatch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceBatchItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockReservation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockMovement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Material" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MaterialLot" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Printer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductionJob" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductionEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductSearchIndex" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ConversationAssignment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HandoffEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessageOutbox" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WebhookEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AiRun" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "KnowledgeArticle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DigitalEntitlement" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "PricingVersion", "PriceBatch", "PriceBatchItem", "StockReservation", "StockMovement", "Material", "MaterialLot", "Printer", "ProductionJob", "ProductionEvent", "ProductSearchIndex", "ConversationAssignment", "HandoffEvent", "MessageOutbox", "WebhookEvent", "AiRun", "KnowledgeArticle", "DigitalEntitlement" FROM anon, authenticated;
