create table if not exists public."MarketSource" (
  "id" text primary key,
  "sourceKey" text not null unique,
  "name" text not null,
  "kind" text not null,
  "baseUrl" text,
  "termsUrl" text,
  "allowedForResearch" boolean not null default false,
  "active" boolean not null default true,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists "MarketSource_active_kind_idx" on public."MarketSource"("active", "kind");

create table if not exists public."MarketObservation" (
  "id" text primary key,
  "sourceId" text not null references public."MarketSource"("id") on delete restrict,
  "productKey" text not null,
  "merchantId" text not null,
  "variantKey" text,
  "material" text,
  "dimensions" text,
  "quantity" integer not null default 1,
  "priceCents" integer not null,
  "shippingCents" integer not null default 0,
  "currency" text not null default 'BRL',
  "observedAt" timestamptz not null,
  "validUntil" timestamptz,
  "active" boolean not null default true,
  "evidenceHash" text not null unique,
  "evidenceUrl" text,
  "confidenceBps" integer not null default 0,
  "metadata" jsonb,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists "MarketObservation_productKey_observedAt_idx" on public."MarketObservation"("productKey", "observedAt");
create index if not exists "MarketObservation_merchantId_observedAt_idx" on public."MarketObservation"("merchantId", "observedAt");
create index if not exists "MarketObservation_sourceId_observedAt_idx" on public."MarketObservation"("sourceId", "observedAt");

create table if not exists public."RepricingRun" (
  "id" text primary key,
  "status" text not null default 'DRY_RUN',
  "mode" text not null default 'DRY_RUN',
  "idempotencyKey" text not null unique,
  "createdBy" text,
  "summary" jsonb,
  "startedAt" timestamptz not null default now(),
  "finishedAt" timestamptz,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists "RepricingRun_status_createdAt_idx" on public."RepricingRun"("status", "createdAt");
create index if not exists "RepricingRun_createdBy_createdAt_idx" on public."RepricingRun"("createdBy", "createdAt");

create table if not exists public."MarketMatch" (
  "id" text primary key,
  "repricingRunId" text not null references public."RepricingRun"("id") on delete cascade,
  "observationId" text not null references public."MarketObservation"("id") on delete cascade,
  "productId" text not null,
  "comparisonStatus" text not null,
  "rejectReason" text,
  "similarityBps" integer,
  "createdAt" timestamptz not null default now(),
  unique ("repricingRunId", "observationId")
);
create index if not exists "MarketMatch_productId_comparisonStatus_idx" on public."MarketMatch"("productId", "comparisonStatus");

create table if not exists public."PriceDecision" (
  "id" text primary key,
  "repricingRunId" text not null references public."RepricingRun"("id") on delete cascade,
  "productId" text not null,
  "productKey" text not null,
  "status" text not null,
  "reason" text not null,
  "currentPriceCents" integer not null,
  "floorPriceCents" integer not null,
  "medianPriceCents" integer,
  "targetMinCents" integer,
  "targetMaxCents" integer,
  "suggestedPriceCents" integer,
  "comparableSellerCount" integer not null default 0,
  "approvedBy" text,
  "approvedAt" timestamptz,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  unique ("repricingRunId", "productId")
);
create index if not exists "PriceDecision_productId_createdAt_idx" on public."PriceDecision"("productId", "createdAt");
create index if not exists "PriceDecision_status_createdAt_idx" on public."PriceDecision"("status", "createdAt");

alter table public."MarketSource" enable row level security;
alter table public."MarketObservation" enable row level security;
alter table public."RepricingRun" enable row level security;
alter table public."MarketMatch" enable row level security;
alter table public."PriceDecision" enable row level security;

revoke all on table public."MarketSource", public."MarketObservation", public."RepricingRun", public."MarketMatch", public."PriceDecision" from anon, authenticated;
