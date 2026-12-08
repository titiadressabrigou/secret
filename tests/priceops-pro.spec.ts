import { expect, test } from "@playwright/test";
import { calculatePrice, PricingValidationError } from "../src/lib/priceops/pro";

const policy = {
  version: "pricing-pro-test-v1",
  currency: "BRL" as const,
  variableFeeBps: 500,
  targetMarginBps: 3000,
  reserveBps: 1000,
  minimumPriceCents: 1490,
  commercialStepCents: 500,
  commercialEndingCents: 490,
};

test("calculates the industrial floor and commercial price in integer cents", () => {
  const result = calculatePrice(
    {
      currency: "BRL",
      material: {
        grams: 300,
        spoolPriceCentsPerKg: 10_000,
        usefulGrams: 1_000,
      },
      machine: {
        productiveMinutes: 480,
        powerWatts: 1_000,
        energyTariffCentsPerKwh: 150,
      },
      laborCents: 600,
      packagingCents: 400,
      hardwareCents: 300,
    },
    policy
  );

  expect(result.totalCostCents).toBe(5_920);
  expect(result.priceFloorCents).toBe(9_108);
  expect(result.recommendedPriceCents).toBe(9_490);
  expect(result.variableFeeCents).toBe(475);
  expect(result.profitCents).toBe(3_095);
  expect(result.effectiveMarginBps).toBe(3_261);
  expect(result.pricingVersion).toBe("pricing-pro-test-v1");
});

test("divides shared material and machine cost by approved batch units", () => {
  const result = calculatePrice(
    {
      currency: "BRL",
      batchUnits: 2,
      material: {
        grams: 100,
        spoolPriceCentsPerKg: 10_000,
        usefulGrams: 1_000,
      },
      machine: {
        productiveMinutes: 60,
        powerWatts: 1_000,
        energyTariffCentsPerKwh: 120,
      },
      packagingCents: 250,
    },
    { ...policy, variableFeeBps: 0, targetMarginBps: 0, reserveBps: 0, commercialStepCents: 0, commercialEndingCents: 0 }
  );

  expect(result.materialCents).toBe(500);
  expect(result.machineCents).toBe(60);
  expect(result.totalCostCents).toBe(810);
});

test("rejects a variable fee and margin that consume the entire price", () => {
  expect(() =>
    calculatePrice(
      { currency: "BRL", directCostCents: 1000 },
      { ...policy, variableFeeBps: 7000, targetMarginBps: 3000 }
    )
  ).toThrow(PricingValidationError);
});

test("marks a market reference below the floor without lowering the price", () => {
  const result = calculatePrice(
    { currency: "BRL", directCostCents: 5_920, marketPriceCents: 8_000 },
    policy
  );

  expect(result.marketBelowFloor).toBe(true);
  expect(result.recommendedPriceCents).toBe(9_490);
});
