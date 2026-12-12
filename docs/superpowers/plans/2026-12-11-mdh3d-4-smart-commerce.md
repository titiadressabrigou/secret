# MDH3D 4.0 Smart Commerce Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the existing MDH3D storefront into a measurable, license-aware and production-verifiable commerce operation without rewriting the existing backend or inventing production data.

**Architecture:** Keep the Next.js monolith modular. Extend the existing Pricing PRO, Project Studio, catalog repository, inventory, production, Inbox and AI tool boundaries; add market evidence and content operations as additive domains with server-authoritative decisions. External services remain adapters behind feature flags until their environments are identified and tested.

**Tech Stack:** Next.js 15.5.25, React 19, TypeScript, Prisma 6.19.3, PostgreSQL/Supabase, Vercel, Playwright, Vitest/Jest where already configured, Node 24.x and npm 10+.

**Spec:** `C:\Users\markkk\Downloads\MDH3D_4_PROMPT_CODEX.md` (working copy: `M:\loja\mdh3d-fase0-artifacts\MDH3D_4_PROMPT_CODEX.md`).

## Global Constraints

- Preserve products, customers, orders, files, URLs, historical prices, inventory and `+5521974137662`.
- Do not apply remote migrations, change active prices, charge payments, send campaigns, migrate WhatsApp or deploy production without the required gate and authorization.
- Use additive expand/contract migrations; choose one migration authority and never apply the same DDL twice.
- Use integer cents or exact decimals for money; never use floating-point pricing.
- Market observations require source, merchant, timestamp, comparable match and confidence; weak evidence is `UNKNOWN`.
- No fake reviews, metrics, sales, licenses, stock, demand or screenshots.
- Public catalog excludes placeholders, blocked items, unverified licenses and private customer files.
- Every claim ends with an executable verification command or a recorded external blocker.

## Review Focus

- A market price lower than the safe floor must become `CONFLICT_MARGEM`, never an automatic discount; test the R$1/R$2 target with fixed fees.
- A duplicate or non-comparable market listing must not influence the median; test merchant, variant, material, dimensions, quantity and date matching.
- A catalog filter must affect the first server render and deep link, not only hydrated client state; test no-JS and query-string navigation.
- A private asset or client project must remain inaccessible to another user and absent from public feeds; test RLS/storage with synthetic users A and B.
- A deployment is not production until READY, alias, SHA and `/api/release` agree; test staged and public release evidence independently.

### Task 1: G0 reconciliation and evidence matrix

**Files:**
- Create: `docs/MDH3D_STATUS.md` append-only update.
- Create: `reports/release-evidence.json`.
- Create: `reports/requirements-matrix.csv`.
- Create: `reports/tool-usage.md`.
- Modify: `RELATORIO-EXECUCAO-MARKETPLACE.md` through `npm run marketplace:phase0`.
- Test: existing repository gates and read-only GitHub/Vercel/Supabase checks.

- [ ] Record HEAD, origin, branch, working tree, GitHub commit/status, Vercel project/deployments and Supabase projects without mutating accounts.
- [ ] Map every MDH3D 4.0 section to `NOT_STARTED`, `CODED`, `UNIT_TESTED`, `INTEGRATION_TESTED`, `STAGING_VERIFIED`, `PROD_VERIFIED` or `BLOCKED`.
- [ ] Record the verified current baseline `2a143881e0167afee940be951073f965d52e3c24` and production READY baseline `bc6f420f3e2553e4387f7bf7934f4ff757462242` as separate environments.
- [ ] Run `npm run marketplace:phase0`, `npm run prisma:validate`, `npm run typecheck`, `npm run lint:check`, `npm run test:images` and `npm run validate:assets:fs`; preserve failures as evidence.
- [ ] Commit only the evidence artifacts after review; do not call G0 complete while Vercel/Supabase identity remains unresolved.

### Task 2: Market Intelligence dry-run domain

**Files:**
- Create: `src/lib/market-intelligence/contracts.ts`.
- Create: `src/lib/market-intelligence/matching.ts`.
- Create: `src/lib/market-intelligence/repricing.ts`.
- Create: `app/api/admin/market-intelligence/route.ts`.
- Create: `app/admin/market-intelligence/page.tsx`.
- Create: `tests/market-intelligence.spec.ts`.
- Modify: `prisma/schema.prisma` and one selected migration authority only after schema review.

- [ ] Write failing unit tests for exact-cent arithmetic, comparable matching, three-merchant median, stale observations, duplicate listings, `SEM_COMPARAVEL`, and `CONFLITO_MARGEM`.
- [ ] Implement pure functions `normalizeObservation`, `matchComparableOffer`, `calculateMarketMedian`, and `buildRepricingDecision` without network access.
- [ ] Add an admin-only dry-run endpoint that accepts approved CSV/evidence records and returns proposals without publishing prices.
- [ ] Connect decisions to the existing Pricing PRO batch service; do not create a second price publisher.
- [ ] Test row-level authorization, idempotency, version conflicts, export and no-public-cost leakage.

### Task 3: Opportunity catalog and Project Studio completion

**Files:**
- Create: `src/lib/catalog-opportunities/contracts.ts`.
- Create: `app/api/admin/catalog/opportunities/route.ts`.
- Create: `app/admin/catalog-opportunities/page.tsx`.
- Modify: existing Project Studio validation/import routes only where a test identifies a gap.
- Test: synthetic CSV, STL, 3MF and OBJ fixtures with malicious traversal and oversized inputs.

- [ ] Add evidence-backed candidate records with license, attribution, physical/digital rights, safety, source and confidence states.
- [ ] Deduplicate by source ID/URL/hash and product geometry/purpose before draft creation.
- [ ] Keep all imported projects private and convert only to product `DRAFT` after review.
- [ ] Validate geometry and resource limits in an isolated worker boundary; never execute G-code or active archive content.
- [ ] Test storage privacy, EXIF stripping, ownership, license blockers and public feed exclusion.

### Task 4: Storefront/UX redesign and SSR integrity

**Files:**
- Modify: existing catalog/home/PDP/cart/checkout components only after screenshots and route measurements.
- Create: `reports/ux-before-after/` evidence files, not production media.
- Test: Playwright at 360, 390, 768, 1440 and 1920 px; keyboard, reduced-motion, no-JS basic path and touch.

- [ ] Capture baseline screenshots and route metrics before edits.
- [ ] Fix server-rendered pagination, filters, empty/error/retry states and canonical deep links before decorative motion.
- [ ] Preserve the existing dark industrial direction, make original characters decorative and accessible, and use transform/opacity only for motion.
- [ ] Add a visible reduced-motion control and pause offscreen/hidden animations.
- [ ] Run Playwright, axe and Lighthouse; do not claim improvement without before/after evidence.

### Task 5: MDH-01, Content Studio, SEO/AEO/GEO and analytics

**Files:**
- Create: `app/admin/content-studio/page.tsx` and server-side content contracts only if existing routes do not cover them.
- Modify: existing sitemap, feed, JSON-LD, robots, FAQ, blog and analytics adapters.
- Create: `reports/ai-eval.json` and `reports/content-pilot.md` with synthetic/anonymized cases.

- [ ] Keep MDH-01 restricted to approved catalog, policy and order tools; evaluate 50 cases with prompt injection and third-party data tests.
- [ ] Build content briefs and video scripts from measured demand, not fabricated virality; keep publishing behind human approval.
- [ ] Validate canonical URLs, Product/Offer/Breadcrumb/Organization schema, sitemap status, crawler access, visible FAQs and privacy/noindex rules.
- [ ] Validate browser events and consent through Tag Assistant or equivalent; do not include raw PII.
- [ ] Use PromptScout/AEO/GEO evidence as dated editorial guidance, not as ranking guarantees.

### Task 6: Staging integrations and progressive release

**Files:**
- Modify: environment/runbooks only; never commit secret values.
- Create: `docs/runbooks/staging-release.md` and `reports/release-evidence.json` updates.

- [ ] Confirm Supabase project, backup, isolated restore, RLS and migration authority.
- [ ] Configure preview-only Mercado Pago, SMTP, Meta/WhatsApp sandbox and AI gateway through scoped environment variables.
- [ ] Verify webhooks, idempotency, inventory, production, outbox, handoff and entitlement flows with synthetic data.
- [ ] Resolve Vercel commit verification and create a preview deployment for the exact SHA.
- [ ] Promote only after owner authorization; verify READY, aliases, public SHA, smoke routes and rollback evidence.

## Definition of Done

- No P0/P1 defect remains open for the changed domain.
- Every published SKU has validated cost, license and media evidence.
- No market proposal can publish below the approved floor.
- Critical tests have no unexplained skips.
- Preview and production are distinguished by explicit SHA and `/api/release` evidence.
- Remote migrations, deploys and external integrations have independent audit evidence.
