create table if not exists public."AnimePetSettings" (
  id text primary key,
  enabled boolean not null default false,
  "maxDesktop" integer not null default 3 check ("maxDesktop" between 1 and 3),
  "maxMobile" integer not null default 1 check ("maxMobile" = 1),
  size integer not null default 68 check (size between 48 and 92),
  speed numeric(3,1) not null default 1.0 check (speed between 0.6 and 1.6),
  "allowedRoutes" text[] not null default '{}',
  "enabledPetIds" text[] not null default '{}',
  "commercialEvents" boolean not null default true,
  "seasonalCampaign" text,
  "updatedBy" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."AnimePetAsset" (
  id text primary key,
  slug text not null unique,
  name text not null,
  "sourceType" text not null default 'ORIGINAL',
  "sourceUrl" text,
  "licenseUrl" text,
  "rightsStatus" text not null default 'PENDING_REVIEW',
  "rightsEvidence" text,
  status text not null default 'DRAFT',
  animations jsonb,
  "createdBy" text,
  "approvedBy" text,
  "approvedAt" timestamptz,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists "AnimePetSettings_enabled_updatedAt_idx" on public."AnimePetSettings" (enabled, "updatedAt");
create index if not exists "AnimePetAsset_status_rightsStatus_idx" on public."AnimePetAsset" (status, "rightsStatus");
create index if not exists "AnimePetAsset_createdBy_createdAt_idx" on public."AnimePetAsset" ("createdBy", "createdAt");

alter table public."AnimePetSettings" enable row level security;
alter table public."AnimePetAsset" enable row level security;
revoke all on table public."AnimePetSettings" from anon, authenticated;
revoke all on table public."AnimePetAsset" from anon, authenticated;
