export type PricingPolicyPro = {
  version: string;
  currency: "BRL";
  variableFeeBps: number;
  targetMarginBps: number;
  reserveBps: number;
  minimumPriceCents: number;
  commercialStepCents: number;
  commercialEndingCents: number;
};

export type PricingInputPro = {
  currency: "BRL";
  directCostCents?: number;
  material?: {
    grams: number;
    spoolPriceCentsPerKg: number;
    usefulGrams: number;
    supportGrams?: number;
    purgeGrams?: number;
    wasteBps?: number;
  };
  machine?: {
    productiveMinutes: number;
    powerWatts?: number;
    energyTariffCentsPerKwh?: number;
    depreciationCentsPerHour?: number;
    maintenanceCentsPerHour?: number;
  };
  batchUnits?: number;
  laborCents?: number;
  packagingCents?: number;
  hardwareCents?: number;
  licenseCents?: number;
  fixedOverheadCents?: number;
  shippingSubsidyCents?: number;
  fixedPaymentFeeCents?: number;
  marketPriceCents?: number;
};

export type PricingBreakdownPro = {
  pricingVersion: string;
  currency: "BRL";
  batchUnits: number;
  materialCents: number;
  machineCents: number;
  laborCents: number;
  packagingCents: number;
  hardwareCents: number;
  licenseCents: number;
  fixedOverheadCents: number;
  reserveCents: number;
  shippingSubsidyCents: number;
  fixedPaymentFeeCents: number;
  totalCostCents: number;
  priceFloorCents: number;
  recommendedPriceCents: number;
  marketPriceCents: number | null;
  marketBelowFloor: boolean;
  variableFeeCents: number;
  profitCents: number;
  effectiveMarginBps: number;
};

export class PricingValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "PricingValidationError";
    this.code = code;
  }
}

const BASIS_POINTS = 10_000;

function assertInteger(value: number, field: string) {
  if (!Number.isSafeInteger(value)) {
    throw new PricingValidationError("INVALID_INTEGER", `${field} deve ser um inteiro seguro.`);
  }
}

function nonNegativeInteger(value: number | undefined, field: string, fallback = 0) {
  const resolved = value ?? fallback;
  assertInteger(resolved, field);
  if (resolved < 0) {
    throw new PricingValidationError("NEGATIVE_VALUE", `${field} não pode ser negativo.`);
  }
  return resolved;
}

function positiveInteger(value: number, field: string) {
  assertInteger(value, field);
  if (value <= 0) {
    throw new PricingValidationError("INVALID_POSITIVE_VALUE", `${field} deve ser maior que zero.`);
  }
  return value;
}

function boundedBps(value: number, field: string) {
  assertInteger(value, field);
  if (value < 0 || value >= BASIS_POINTS) {
    throw new PricingValidationError("INVALID_RATE", `${field} deve estar entre 0 e 9999 basis points.`);
  }
  return value;
}

function ceilDiv(numerator: number, denominator: number) {
  return Math.floor((numerator + denominator - 1) / denominator);
}

function roundUpToCommercialEnding(floorCents: number, stepCents: number, endingCents: number) {
  if (stepCents === 0) return floorCents;
  const candidate = ceilDiv(Math.max(0, floorCents - endingCents), stepCents) * stepCents + endingCents;
  return Math.max(floorCents, candidate);
}

function calculateMaterialCents(input: PricingInputPro["material"]) {
  if (!input) return 0;

  const grams = positiveInteger(input.grams, "material.grams");
  const spoolPriceCentsPerKg = positiveInteger(input.spoolPriceCentsPerKg, "material.spoolPriceCentsPerKg");
  const usefulGrams = positiveInteger(input.usefulGrams, "material.usefulGrams");
  const supportGrams = nonNegativeInteger(input.supportGrams, "material.supportGrams");
  const purgeGrams = nonNegativeInteger(input.purgeGrams, "material.purgeGrams");
  const wasteBps = boundedBps(input.wasteBps ?? 0, "material.wasteBps");
  const consumedGrams = grams + supportGrams + purgeGrams;
  const billableGrams = ceilDiv(consumedGrams * (BASIS_POINTS + wasteBps), BASIS_POINTS);

  return ceilDiv(spoolPriceCentsPerKg * billableGrams, usefulGrams);
}

function calculateMachineCents(input: PricingInputPro["machine"]) {
  if (!input) return 0;

  const productiveMinutes = positiveInteger(input.productiveMinutes, "machine.productiveMinutes");
  const powerWatts = nonNegativeInteger(input.powerWatts, "machine.powerWatts");
  const energyTariffCentsPerKwh = nonNegativeInteger(input.energyTariffCentsPerKwh, "machine.energyTariffCentsPerKwh");
  const depreciationCentsPerHour = nonNegativeInteger(input.depreciationCentsPerHour, "machine.depreciationCentsPerHour");
  const maintenanceCentsPerHour = nonNegativeInteger(input.maintenanceCentsPerHour, "machine.maintenanceCentsPerHour");
  const energyCents = ceilDiv(powerWatts * productiveMinutes * energyTariffCentsPerKwh, 1_000 * 60);
  const depreciationCents = ceilDiv(depreciationCentsPerHour * productiveMinutes, 60);
  const maintenanceCents = ceilDiv(maintenanceCentsPerHour * productiveMinutes, 60);

  return energyCents + depreciationCents + maintenanceCents;
}

function validatePolicy(policy: PricingPolicyPro) {
  if (policy.currency !== "BRL") {
    throw new PricingValidationError("INVALID_CURRENCY", "O Pricing Engine PRO aceita apenas BRL nesta versão.");
  }
  if (!policy.version.trim()) {
    throw new PricingValidationError("MISSING_POLICY_VERSION", "A versão da política é obrigatória.");
  }
  const variableFeeBps = boundedBps(policy.variableFeeBps, "variableFeeBps");
  const targetMarginBps = boundedBps(policy.targetMarginBps, "targetMarginBps");
  const reserveBps = boundedBps(policy.reserveBps, "reserveBps");
  if (variableFeeBps + targetMarginBps >= BASIS_POINTS) {
    throw new PricingValidationError("RATE_SUM_TOO_HIGH", "Taxas variáveis e margem alvo não podem somar 100% ou mais.");
  }
  const minimumPriceCents = nonNegativeInteger(policy.minimumPriceCents, "minimumPriceCents");
  const commercialStepCents = nonNegativeInteger(policy.commercialStepCents, "commercialStepCents");
  const commercialEndingCents = nonNegativeInteger(policy.commercialEndingCents, "commercialEndingCents");
  if (commercialStepCents > 0 && commercialEndingCents >= commercialStepCents) {
    throw new PricingValidationError("INVALID_COMMERCIAL_STEP", "O final comercial deve ser menor que o degrau.");
  }
  return { variableFeeBps, targetMarginBps, reserveBps, minimumPriceCents, commercialStepCents, commercialEndingCents };
}

export function calculatePrice(input: PricingInputPro, policy: PricingPolicyPro): PricingBreakdownPro {
  const normalizedPolicy = validatePolicy(policy);
  if (input.currency !== "BRL") {
    throw new PricingValidationError("INVALID_CURRENCY", "A entrada deve usar BRL.");
  }
  if (input.directCostCents === undefined && !input.material && !input.machine) {
    throw new PricingValidationError("MISSING_COST_BASIS", "Informe custo direto, material ou máquina.");
  }

  const batchUnits = positiveInteger(input.batchUnits ?? 1, "batchUnits");
  const directCostCents = input.directCostCents === undefined ? null : positiveInteger(input.directCostCents, "directCostCents");
  const materialCents = directCostCents ?? calculateMaterialCents(input.material);
  const machineCents = directCostCents === null ? calculateMachineCents(input.machine) : 0;
  if (materialCents === 0 && machineCents === 0 && !input.laborCents && !input.packagingCents && !input.hardwareCents && !input.licenseCents && !input.fixedOverheadCents) {
    throw new PricingValidationError("EMPTY_COST_BASIS", "O custo calculado não pode ser zero sem uma justificativa explícita.");
  }

  const materialPerUnit = ceilDiv(materialCents, batchUnits);
  const machinePerUnit = ceilDiv(machineCents, batchUnits);
  const laborCents = nonNegativeInteger(input.laborCents, "laborCents");
  const packagingCents = nonNegativeInteger(input.packagingCents, "packagingCents");
  const hardwareCents = nonNegativeInteger(input.hardwareCents, "hardwareCents");
  const licenseCents = nonNegativeInteger(input.licenseCents, "licenseCents");
  const fixedOverheadCents = nonNegativeInteger(input.fixedOverheadCents, "fixedOverheadCents");
  const shippingSubsidyCents = nonNegativeInteger(input.shippingSubsidyCents, "shippingSubsidyCents");
  const fixedPaymentFeeCents = nonNegativeInteger(input.fixedPaymentFeeCents, "fixedPaymentFeeCents");
  const reserveCents = directCostCents === null
    ? ceilDiv((materialPerUnit + machinePerUnit) * normalizedPolicy.reserveBps, BASIS_POINTS)
    : 0;
  const totalCostCents =
    materialPerUnit +
    machinePerUnit +
    laborCents +
    packagingCents +
    hardwareCents +
    licenseCents +
    fixedOverheadCents +
    reserveCents;
  const denominator = BASIS_POINTS - normalizedPolicy.variableFeeBps - normalizedPolicy.targetMarginBps;
  const priceFloorCents = Math.max(
    normalizedPolicy.minimumPriceCents,
    ceilDiv((totalCostCents + shippingSubsidyCents + fixedPaymentFeeCents) * BASIS_POINTS, denominator)
  );
  const recommendedPriceCents = roundUpToCommercialEnding(
    priceFloorCents,
    normalizedPolicy.commercialStepCents,
    normalizedPolicy.commercialEndingCents
  );
  const marketPriceCents = input.marketPriceCents === undefined ? null : nonNegativeInteger(input.marketPriceCents, "marketPriceCents");
  const variableFeeCents = ceilDiv(recommendedPriceCents * normalizedPolicy.variableFeeBps, BASIS_POINTS);
  const profitCents = recommendedPriceCents - totalCostCents - variableFeeCents - shippingSubsidyCents - fixedPaymentFeeCents;
  const effectiveMarginBps = Math.floor((profitCents * BASIS_POINTS) / recommendedPriceCents);

  return {
    pricingVersion: policy.version,
    currency: "BRL",
    batchUnits,
    materialCents: materialPerUnit,
    machineCents: machinePerUnit,
    laborCents,
    packagingCents,
    hardwareCents,
    licenseCents,
    fixedOverheadCents,
    reserveCents,
    shippingSubsidyCents,
    fixedPaymentFeeCents,
    totalCostCents,
    priceFloorCents,
    recommendedPriceCents,
    marketPriceCents,
    marketBelowFloor: marketPriceCents !== null && marketPriceCents < priceFloorCents,
    variableFeeCents,
    profitCents,
    effectiveMarginBps,
  };
}
