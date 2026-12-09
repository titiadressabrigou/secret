DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PricingVersionStatus') THEN CREATE TYPE "PricingVersionStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED'); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PriceBatchStatus') THEN CREATE TYPE "PriceBatchStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'REJECTED', 'ROLLED_BACK'); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReservationStatus') THEN CREATE TYPE "ReservationStatus" AS ENUM ('ACTIVE', 'RELEASED', 'CONSUMED', 'EXPIRED'); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StockMovementType') THEN CREATE TYPE "StockMovementType" AS ENUM ('INBOUND', 'RESERVE', 'RELEASE', 'CONSUME', 'ADJUSTMENT', 'RETURN'); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProductionJobStatus') THEN CREATE TYPE "ProductionJobStatus" AS ENUM ('QUEUED', 'PRINTING', 'QUALITY_ASSURANCE', 'PACKED', 'SHIPPED', 'FAILED', 'CANCELED'); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ConversationMode') THEN CREATE TYPE "ConversationMode" AS ENUM ('BOT_ACTIVE', 'HUMAN_PENDING', 'HUMAN_ACTIVE', 'RESOLVED'); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OutboxStatus') THEN CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED', 'CANCELED'); END IF;
END $$;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE "CatalogReview" ADD COLUMN IF NOT EXISTS "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "CatalogReview" ADD COLUMN IF NOT EXISTS "videos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE TABLE IF NOT EXISTS "PricingVersion" ("id" TEXT PRIMARY KEY, "version" TEXT NOT NULL UNIQUE, "status" "PricingVersionStatus" NOT NULL DEFAULT 'DRAFT', "currency" TEXT NOT NULL DEFAULT 'BRL', "policy" JSONB NOT NULL, "createdBy" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "PriceBatch" ("id" TEXT PRIMARY KEY, "pricingVersionId" TEXT NOT NULL REFERENCES "PricingVersion"("id") ON DELETE RESTRICT, "status" "PriceBatchStatus" NOT NULL DEFAULT 'DRAFT', "createdBy" TEXT, "approvedBy" TEXT, "approvalNote" TEXT, "expectedRevision" INTEGER, "version" INTEGER NOT NULL DEFAULT 1, "publishedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "PriceBatchItem" ("id" TEXT PRIMARY KEY, "batchId" TEXT NOT NULL REFERENCES "PriceBatch"("id") ON DELETE CASCADE, "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE RESTRICT, "variantId" TEXT REFERENCES "ProductVariant"("id") ON DELETE SET NULL, "currentPricePix" NUMERIC(10,2) NOT NULL, "currentPriceCard" NUMERIC(10,2) NOT NULL, "proposedPricePix" NUMERIC(10,2) NOT NULL, "proposedPriceCard" NUMERIC(10,2) NOT NULL, "floorPrice" NUMERIC(10,2) NOT NULL, "costSnapshot" JSONB NOT NULL, "reason" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "StockReservation" ("id" TEXT PRIMARY KEY, "orderId" TEXT REFERENCES "Order"("id") ON DELETE SET NULL, "cartId" TEXT, "productId" TEXT REFERENCES "Product"("id") ON DELETE SET NULL, "variantId" TEXT REFERENCES "ProductVariant"("id") ON DELETE SET NULL, "quantity" INTEGER NOT NULL, "status" "ReservationStatus" NOT NULL DEFAULT 'ACTIVE', "idempotencyKey" TEXT NOT NULL UNIQUE, "expiresAt" TIMESTAMP(3) NOT NULL, "releasedAt" TIMESTAMP(3), "consumedAt" TIMESTAMP(3), "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "StockMovement" ("id" TEXT PRIMARY KEY, "productId" TEXT REFERENCES "Product"("id") ON DELETE SET NULL, "variantId" TEXT REFERENCES "ProductVariant"("id") ON DELETE SET NULL, "type" "StockMovementType" NOT NULL, "quantity" INTEGER NOT NULL, "referenceType" TEXT, "referenceId" TEXT, "reason" TEXT NOT NULL, "createdBy" TEXT, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "Material" ("id" TEXT PRIMARY KEY, "name" TEXT NOT NULL, "kind" TEXT NOT NULL, "manufacturer" TEXT, "color" TEXT, "costCentsPerKg" INTEGER NOT NULL, "usefulGrams" INTEGER NOT NULL DEFAULT 1000, "active" BOOLEAN NOT NULL DEFAULT true, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "MaterialLot" ("id" TEXT PRIMARY KEY, "materialId" TEXT NOT NULL REFERENCES "Material"("id") ON DELETE RESTRICT, "lotCode" TEXT NOT NULL, "purchasedGrams" INTEGER NOT NULL, "remainingGrams" INTEGER NOT NULL, "costCentsPerKg" INTEGER NOT NULL, "purchasedAt" TIMESTAMP(3), "expiresAt" TIMESTAMP(3), "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "Printer" ("id" TEXT PRIMARY KEY, "name" TEXT NOT NULL UNIQUE, "model" TEXT, "status" TEXT NOT NULL DEFAULT 'available', "productiveHours" NUMERIC(10,2) NOT NULL DEFAULT 0, "hourlyRateCents" INTEGER NOT NULL DEFAULT 0, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "ProductionJob" ("id" TEXT PRIMARY KEY, "orderId" TEXT REFERENCES "Order"("id") ON DELETE SET NULL, "orderItemId" TEXT REFERENCES "OrderItem"("id") ON DELETE SET NULL, "productId" TEXT REFERENCES "Product"("id") ON DELETE SET NULL, "variantId" TEXT REFERENCES "ProductVariant"("id") ON DELETE SET NULL, "printerId" TEXT REFERENCES "Printer"("id") ON DELETE SET NULL, "createdBy" TEXT, "status" "ProductionJobStatus" NOT NULL DEFAULT 'QUEUED', "priority" INTEGER NOT NULL DEFAULT 0, "quantity" INTEGER NOT NULL DEFAULT 1, "material" TEXT, "color" TEXT, "plannedMinutes" INTEGER, "actualMinutes" INTEGER, "plannedGrams" INTEGER, "actualGrams" INTEGER, "dueAt" TIMESTAMP(3), "startedAt" TIMESTAMP(3), "completedAt" TIMESTAMP(3), "failureReason" TEXT, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "ProductionEvent" ("id" TEXT PRIMARY KEY, "jobId" TEXT NOT NULL REFERENCES "ProductionJob"("id") ON DELETE CASCADE, "type" TEXT NOT NULL, "message" TEXT, "metadata" JSONB, "createdBy" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "ProductSearchIndex" ("id" TEXT PRIMARY KEY, "productId" TEXT NOT NULL UNIQUE REFERENCES "Product"("id") ON DELETE CASCADE, "normalizedText" TEXT NOT NULL, "synonyms" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "availability" TEXT NOT NULL DEFAULT 'available', "relevanceScore" NUMERIC(8,3) NOT NULL DEFAULT 0, "indexedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "ConversationAssignment" ("id" TEXT PRIMARY KEY, "threadId" TEXT NOT NULL REFERENCES "ChatThread"("id") ON DELETE CASCADE, "assigneeId" TEXT, "status" TEXT NOT NULL DEFAULT 'active', "reason" TEXT, "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "releasedAt" TIMESTAMP(3));
CREATE TABLE IF NOT EXISTS "HandoffEvent" ("id" TEXT PRIMARY KEY, "threadId" TEXT NOT NULL REFERENCES "ChatThread"("id") ON DELETE CASCADE, "fromMode" "ConversationMode" NOT NULL, "toMode" "ConversationMode" NOT NULL, "reason" TEXT NOT NULL, "summary" TEXT, "createdBy" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "MessageOutbox" ("id" TEXT PRIMARY KEY, "threadId" TEXT NOT NULL REFERENCES "ChatThread"("id") ON DELETE CASCADE, "channel" TEXT NOT NULL, "body" TEXT NOT NULL, "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING', "idempotencyKey" TEXT NOT NULL UNIQUE, "attempts" INTEGER NOT NULL DEFAULT 0, "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "sentAt" TIMESTAMP(3), "providerMessageId" TEXT, "lastError" TEXT, "payload" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "WebhookEvent" ("id" TEXT PRIMARY KEY, "provider" TEXT NOT NULL, "externalEventId" TEXT NOT NULL, "signatureValid" BOOLEAN NOT NULL DEFAULT false, "status" TEXT NOT NULL DEFAULT 'RECEIVED', "attempts" INTEGER NOT NULL DEFAULT 0, "payload" JSONB NOT NULL, "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "processedAt" TIMESTAMP(3), "lastError" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "AiRun" ("id" TEXT PRIMARY KEY, "threadId" TEXT REFERENCES "ChatThread"("id") ON DELETE SET NULL, "provider" TEXT NOT NULL, "model" TEXT NOT NULL, "promptVersion" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'COMPLETED', "toolCalls" JSONB, "response" JSONB, "inputTokens" INTEGER, "outputTokens" INTEGER, "errorCode" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "KnowledgeArticle" ("id" TEXT PRIMARY KEY, "slug" TEXT NOT NULL UNIQUE, "title" TEXT NOT NULL, "content" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'DRAFT', "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "updatedBy" TEXT, "publishedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "DigitalEntitlement" ("id" TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE, "orderId" TEXT NOT NULL REFERENCES "Order"("id") ON DELETE CASCADE, "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE RESTRICT, "fileAssetId" TEXT REFERENCES "FileAsset"("id") ON DELETE SET NULL, "tokenHash" TEXT NOT NULL UNIQUE, "status" TEXT NOT NULL DEFAULT 'ACTIVE', "downloadCount" INTEGER NOT NULL DEFAULT 0, "downloadLimit" INTEGER NOT NULL DEFAULT 5, "expiresAt" TIMESTAMP(3), "lastDownloadedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);

CREATE INDEX IF NOT EXISTS "ProductSearchIndex_normalizedText_trgm_idx" ON "ProductSearchIndex" USING GIN ("normalizedText" gin_trgm_ops);

CREATE UNIQUE INDEX IF NOT EXISTS "PriceBatchItem_batchId_productId_variantId_key" ON "PriceBatchItem"("batchId", "productId", "variantId");
CREATE UNIQUE INDEX IF NOT EXISTS "Material_material_key" ON "Material"("name", "kind", "color");
CREATE UNIQUE INDEX IF NOT EXISTS "MaterialLot_materialId_lotCode_key" ON "MaterialLot"("materialId", "lotCode");
CREATE UNIQUE INDEX IF NOT EXISTS "WebhookEvent_provider_externalEventId_key" ON "WebhookEvent"("provider", "externalEventId");
CREATE INDEX IF NOT EXISTS "PricingVersion_status_updatedAt_idx" ON "PricingVersion"("status", "updatedAt");
CREATE INDEX IF NOT EXISTS "PriceBatch_status_updatedAt_idx" ON "PriceBatch"("status", "updatedAt");
CREATE INDEX IF NOT EXISTS "StockReservation_productId_status_expiresAt_idx" ON "StockReservation"("productId", "status", "expiresAt");
CREATE INDEX IF NOT EXISTS "StockReservation_expiresAt_status_idx" ON "StockReservation"("expiresAt", "status");
CREATE INDEX IF NOT EXISTS "StockMovement_productId_createdAt_idx" ON "StockMovement"("productId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProductionJob_status_priority_dueAt_idx" ON "ProductionJob"("status", "priority", "dueAt");
CREATE INDEX IF NOT EXISTS "ProductionJob_orderId_createdAt_idx" ON "ProductionJob"("orderId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProductionEvent_jobId_createdAt_idx" ON "ProductionEvent"("jobId", "createdAt");
CREATE INDEX IF NOT EXISTS "ConversationAssignment_threadId_status_idx" ON "ConversationAssignment"("threadId", "status");
CREATE INDEX IF NOT EXISTS "ConversationAssignment_assigneeId_status_idx" ON "ConversationAssignment"("assigneeId", "status");
CREATE INDEX IF NOT EXISTS "HandoffEvent_threadId_createdAt_idx" ON "HandoffEvent"("threadId", "createdAt");
CREATE INDEX IF NOT EXISTS "MessageOutbox_status_scheduledAt_idx" ON "MessageOutbox"("status", "scheduledAt");
CREATE INDEX IF NOT EXISTS "AiRun_threadId_createdAt_idx" ON "AiRun"("threadId", "createdAt");
CREATE INDEX IF NOT EXISTS "KnowledgeArticle_status_publishedAt_idx" ON "KnowledgeArticle"("status", "publishedAt");
CREATE INDEX IF NOT EXISTS "DigitalEntitlement_userId_status_idx" ON "DigitalEntitlement"("userId", "status");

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
