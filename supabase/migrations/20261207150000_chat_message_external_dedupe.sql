ALTER TABLE "ChatMessage" ADD COLUMN IF NOT EXISTS "externalProvider" TEXT;
ALTER TABLE "ChatMessage" ADD COLUMN IF NOT EXISTS "externalMessageId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "ChatMessage_externalProvider_externalMessageId_key"
  ON "ChatMessage" ("externalProvider", "externalMessageId")
  WHERE "externalProvider" IS NOT NULL AND "externalMessageId" IS NOT NULL;
