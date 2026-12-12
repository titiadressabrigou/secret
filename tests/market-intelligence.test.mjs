import assert from "node:assert/strict";
import test from "node:test";
import { createProjectRequire } from "../scripts/catalog/ts-runtime.mjs";

const require = createProjectRequire();
const {
  MarketEvidenceValidationError,
  simulateMarketRepricing,
  evaluateMarketPrice,
} = require("@/src/lib/market-intelligence");

const observation = (overrides = {}) => ({
  id: "obs-1",
  productKey: "mdh-suporte-01",
  merchantId: "merchant-1",
  source: "catalog-api",
  observedAt: "2026-12-10T12:00:00.000Z",
  priceCents: 10_000,
  shippingCents: 0,
  currency: "BRL",
  quantity: 1,
  material: "PLA",
  dimensions: "100x50x40mm",
  active: true,
  evidenceHash: "hash-1",
  confidenceBps: 9_000,
  ...overrides,
});

test("sugere entre R$ 1 e R$ 2 abaixo da mediana sem atravessar o piso PRO", () => {
  const result = evaluateMarketPrice({
    productKey: "mdh-suporte-01",
    floorPriceCents: 8_000,
    currentPriceCents: 11_000,
    observations: [
      observation({ id: "obs-1", merchantId: "merchant-1", priceCents: 10_000 }),
      observation({ id: "obs-2", merchantId: "merchant-2", priceCents: 10_200, evidenceHash: "hash-2" }),
      observation({ id: "obs-3", merchantId: "merchant-3", priceCents: 9_800, evidenceHash: "hash-3" }),
    ],
    now: "2026-12-11T12:00:00.000Z",
  });

  assert.equal(result.status, "READY");
  assert.equal(result.comparableSellerCount, 3);
  assert.equal(result.medianPriceCents, 10_000);
  assert.deepEqual(result.targetRangeCents, { min: 9_800, max: 9_900 });
  assert.equal(result.suggestedPriceCents, 9_800);
  assert.equal(result.currentPriceCents, 11_000);
});

test("retém o piso quando ele está dentro da faixa competitiva", () => {
  const result = evaluateMarketPrice({
    productKey: "mdh-suporte-01",
    floorPriceCents: 9_850,
    currentPriceCents: 11_000,
    observations: [
      observation({ merchantId: "merchant-1", priceCents: 10_000 }),
      observation({ id: "obs-2", merchantId: "merchant-2", priceCents: 10_000, evidenceHash: "hash-2" }),
      observation({ id: "obs-3", merchantId: "merchant-3", priceCents: 10_000, evidenceHash: "hash-3" }),
    ],
  });

  assert.equal(result.status, "READY");
  assert.equal(result.suggestedPriceCents, 9_850);
});

test("não sugere preço quando o piso conflita com a faixa de mercado", () => {
  const result = evaluateMarketPrice({
    productKey: "mdh-suporte-01",
    floorPriceCents: 9_901,
    currentPriceCents: 11_000,
    observations: [
      observation({ merchantId: "merchant-1", priceCents: 10_000 }),
      observation({ id: "obs-2", merchantId: "merchant-2", priceCents: 10_000, evidenceHash: "hash-2" }),
      observation({ id: "obs-3", merchantId: "merchant-3", priceCents: 10_000, evidenceHash: "hash-3" }),
    ],
  });

  assert.equal(result.status, "CONFLITO_MARGEM");
  assert.equal(result.suggestedPriceCents, null);
  assert.equal(result.reason, "O piso PRO supera o limite de R$ 1 abaixo da mediana.");
});

test("deduplica evidência e não conta o mesmo vendedor duas vezes", () => {
  const result = evaluateMarketPrice({
    productKey: "mdh-suporte-01",
    floorPriceCents: 8_000,
    currentPriceCents: 11_000,
    observations: [
      observation({ merchantId: "merchant-1", priceCents: 10_000 }),
      observation({ id: "obs-duplicate", merchantId: "merchant-1", priceCents: 9_000, evidenceHash: "hash-duplicate" }),
      observation({ id: "obs-2", merchantId: "merchant-2", priceCents: 10_200, evidenceHash: "hash-2" }),
      observation({ id: "obs-3", merchantId: "merchant-3", priceCents: 9_800, evidenceHash: "hash-3" }),
    ],
  });

  assert.equal(result.status, "READY");
  assert.equal(result.comparableSellerCount, 3);
  assert.equal(result.rejectedObservations[0].reason, "VENDEDOR_DUPLICADO");
});

test("rejeita comparáveis expirados, inativos e incompatíveis sem inventar dados", () => {
  const result = evaluateMarketPrice({
    productKey: "mdh-suporte-01",
    floorPriceCents: 8_000,
    currentPriceCents: 11_000,
    expectedMaterial: "PLA",
    observations: [
      observation({ merchantId: "merchant-1", active: false }),
      observation({ id: "obs-2", merchantId: "merchant-2", material: "PETG", evidenceHash: "hash-2" }),
      observation({ id: "obs-3", merchantId: "merchant-3", observedAt: "2026-10-01T12:00:00.000Z", evidenceHash: "hash-3" }),
    ],
    now: "2026-12-11T12:00:00.000Z",
  });

  assert.equal(result.status, "SEM_COMPARAVEL");
  assert.equal(result.medianPriceCents, null);
  assert.equal(result.suggestedPriceCents, null);
  assert.equal(result.comparableSellerCount, 0);
  assert.equal(result.rejectedObservations.length, 3);
});

test("processa um lote determinístico e preserva o caráter de dry-run", () => {
  const result = simulateMarketRepricing([
    {
      productId: "product-1",
      productKey: "mdh-suporte-01",
      floorPriceCents: 8_000,
      currentPriceCents: 11_000,
      observations: [
        observation({ merchantId: "merchant-1" }),
        observation({ id: "obs-2", merchantId: "merchant-2", evidenceHash: "hash-2" }),
        observation({ id: "obs-3", merchantId: "merchant-3", evidenceHash: "hash-3" }),
      ],
    },
  ]);

  assert.equal(result.mode, "DRY_RUN");
  assert.equal(result.results[0].productId, "product-1");
  assert.equal(result.summary.ready, 1);
  assert.equal(result.summary.published, 0);
});

test("rejeita dinheiro negativo e moeda diferente de BRL", () => {
  assert.throws(
    () => evaluateMarketPrice({ productKey: "x", floorPriceCents: -1, currentPriceCents: 100, observations: [] }),
    (error) => error instanceof MarketEvidenceValidationError && error.code === "NEGATIVE_AMOUNT",
  );
  assert.throws(
    () => evaluateMarketPrice({ productKey: "x", floorPriceCents: 100, currentPriceCents: 100, observations: [observation({ currency: "USD" })] }),
    (error) => error instanceof MarketEvidenceValidationError && error.code === "INVALID_CURRENCY",
  );
});
