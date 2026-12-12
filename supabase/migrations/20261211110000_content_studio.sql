create table if not exists public."ContentCampaign" (
  "id" text primary key,
  "title" text not null,
  "sourceType" text not null default 'MANUAL',
  "sourceRef" text,
  "objective" text not null,
  "cta" text not null,
  "status" text not null default 'DRAFT',
  "channels" text[] not null default array[]::text[],
  "script" text,
  "mediaAssetIds" text[] not null default array[]::text[],
  "scheduledAt" timestamptz,
  "createdBy" text,
  "approvedBy" text,
  "approvedAt" timestamptz,
  "publishedAt" timestamptz,
  "metrics" jsonb,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists "ContentCampaign_status_updatedAt_idx" on public."ContentCampaign"("status", "updatedAt");
create index if not exists "ContentCampaign_createdBy_createdAt_idx" on public."ContentCampaign"("createdBy", "createdAt");
alter table public."ContentCampaign" enable row level security;
revoke all on table public."ContentCampaign" from anon, authenticated;
