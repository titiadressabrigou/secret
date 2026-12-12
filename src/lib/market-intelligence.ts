export type MarketObservation = {
  id: string;
  productKey: string;
  merchantId: string;
  source: string;
  observedAt: string;
  validUntil?: string | null;
  priceCents: number;
  shippingCents: number;
  currency: "BRL";
  quantity: number;
  material?: string | null;
  dimensions?: string | null;
  active: boolean;
  evidenceHash: string;
  confidenceBps: number;
};

export type MarketPriceInput = {
  productKey: string;
  floorPriceCents: number;
  currentPriceCents: number;
  observations: MarketObservation[];
  expectedMaterial?: string | null;
  expectedDimensions?: string | null;
  expectedQuantity?: number;
  now?: string | Date;
  maxAgeDays?: number;
  minimumConfidenceBps?: number;
};

export type MarketDecisionStatus = "READY" | "SEM_COMPARAVEL" | "CONFLITO_MARGEM";

export type MarketRejectedObservation = {
  id: string;
  reason:
    | "VENDEDOR_DUPLICADO"
    | "EVIDENCIA_DUPLICADA"
    | "PRODUTO_DIFERENTE"
    | "MATERIAL_DIFERENTE"
    | "DIMENSOES_DIFERENTES"
    | "QUANTIDADE_DIFERENTE"
    | "INATIVO"
    | "EXPIRADO"
    | "FORA_DA_JANELA"
    | "DATA_FUTURA"
    | "CONFIANCA_BAIXA";
};

export type MarketPriceDecision = {
  productKey: string;
  status: MarketDecisionStatus;
  reason: string;
  currentPriceCents: number;
  floorPriceCents: number;
  medianPriceCents: number | null;
  targetRangeCents: { min: number; max: number } | null;
  suggestedPriceCents: number | null;
  comparableSellerCount: number;
  acceptedObservationIds: string[];
  rejectedObservations: MarketRejectedObservation[];
};

export type MarketBatchCandidate = MarketPriceInput & { productId: string };

export type MarketBatchDryRun = {
  mode: "DRY_RUN";
  publishable: false;
  results: Array<MarketPriceDecision & { productId: string }>;
  summary: {
    total: number;
    ready: number;
    noComparable: number;
    marginConflict: number;
    published: 0;
  };
};

export class MarketEvidenceValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "MarketEvidenceValidationError";
    this.code = code;
  }
}

const MIN_COMPARABLE_SELLERS = 3;
const DEFAULT_MAX_AGE_DAYS = 30;

function assertSafeInteger(value: number, field: string) {
  if (!Number.isSafeInteger(value)) {
    throw new MarketEvidenceValidationError("INVALID_INTEGER", `${field} deve ser um inteiro seguro.`);
  }
}

function assertNonNegativeInteger(value: number, field: string) {
  assertSafeInteger(value, field);
  if (value < 0) {
    throw new MarketEvidenceValidationError("NEGATIVE_AMOUNT", `${field} não pode ser negativo.`);
  }
}

function assertPositiveInteger(value: number, field: string) {
  assertSafeInteger(value, field);
  if (value <= 0) {
    throw new MarketEvidenceValidationError("INVALID_POSITIVE_VALUE", `${field} deve ser maior que zero.`);
  }
}

function requiredText(value: string, field: string) {
  if (!value.trim()) {
    throw new MarketEvidenceValidationError("MISSING_FIELD", `${field} é obrigatório.`);
  }
}

function parseDate(value: string, field: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new MarketEvidenceValidationError("INVALID_DATE", `${field} deve ser uma data ISO válida.`);
  }
  return parsed;
}

function normalizeComparableText(value: string | null | undefined) {
  return value?.trim().toLocaleLowerCase("pt-BR") || null;
}

function medianCents(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle];
  return Math.floor((sorted[middle - 1] + sorted[middle]) / 2);
}

function validateInput(input: MarketPriceInput) {
  requiredText(input.productKey, "productKey");
  assertNonNegativeInteger(input.floorPriceCents, "floorPriceCents");
  assertNonNegativeInteger(input.currentPriceCents, "currentPriceCents");
  if (input.observations.length === 0) return;

  const maxAgeDays = input.maxAgeDays ?? DEFAULT_MAX_AGE_DAYS;
  const minimumConfidenceBps = input.minimumConfidenceBps ?? 0;
  assertPositiveInteger(maxAgeDays, "maxAgeDays");
  assertNonNegativeInteger(minimumConfidenceBps, "minimumConfidenceBps");
  if (minimumConfidenceBps > 10_000) {
    throw new MarketEvidenceValidationError("INVALID_CONFIDENCE", "minimumConfidenceBps não pode exceder 10000.");
  }

  for (const observation of input.observations) {
    requiredText(observation.id, "observation.id");
    requiredText(observation.productKey, "observation.productKey");
    requiredText(observation.merchantId, "observation.merchantId");
    requiredText(observation.source, "observation.source");
    requiredText(observation.evidenceHash, "observation.evidenceHash");
    if (observation.currency !== "BRL") {
      throw new MarketEvidenceValidationError("INVALID_CURRENCY", "Observações de mercado devem usar BRL.");
    }
    assertPositiveInteger(observation.priceCents, "observation.priceCents");
    assertNonNegativeInteger(observation.shippingCents, "observation.shippingCents");
    assertPositiveInteger(observation.quantity, "observation.quantity");
    assertNonNegativeInteger(observation.confidenceBps, "observation.confidenceBps");
    if (observation.confidenceBps > 10_000) {
      throw new MarketEvidenceValidationError("INVALID_CONFIDENCE", "observation.confidenceBps não pode exceder 10000.");
    }
    parseDate(observation.observedAt, "observation.observedAt");
    if (observation.validUntil) parseDate(observation.validUntil, "observation.validUntil");
  }
}

export function evaluateMarketPrice(input: MarketPriceInput): MarketPriceDecision {
  validateInput(input);

  const now = input.now ? (input.now instanceof Date ? input.now : parseDate(input.now, "now")) : new Date();
  const maxAgeDays = input.maxAgeDays ?? DEFAULT_MAX_AGE_DAYS;
  const minimumConfidenceBps = input.minimumConfidenceBps ?? 0;
  const maxAgeMilliseconds = maxAgeDays * 24 * 60 * 60 * 1_000;
  const accepted: MarketObservation[] = [];
  const rejectedObservations: MarketRejectedObservation[] = [];
  const seenMerchants = new Set<string>();
  const seenEvidenceHashes = new Set<string>();
  const expectedMaterial = normalizeComparableText(input.expectedMaterial);
  const expectedDimensions = normalizeComparableText(input.expectedDimensions);

  for (const observation of input.observations) {
    const merchantKey = observation.merchantId.trim().toLocaleLowerCase("pt-BR");
    const observedAt = new Date(observation.observedAt);
    const validUntil = observation.validUntil ? new Date(observation.validUntil) : null;
    let reason: MarketRejectedObservation["reason"] | null = null;

    if (seenMerchants.has(merchantKey)) reason = "VENDEDOR_DUPLICADO";
    else if (seenEvidenceHashes.has(observation.evidenceHash)) reason = "EVIDENCIA_DUPLICADA";
    else if (observation.productKey !== input.productKey) reason = "PRODUTO_DIFERENTE";
    else if (expectedMaterial && normalizeComparableText(observation.material) !== expectedMaterial) reason = "MATERIAL_DIFERENTE";
    else if (expectedDimensions && normalizeComparableText(observation.dimensions) !== expectedDimensions) reason = "DIMENSOES_DIFERENTES";
    else if (input.expectedQuantity !== undefined && observation.quantity !== input.expectedQuantity) reason = "QUANTIDADE_DIFERENTE";
    else if (!observation.active) reason = "INATIVO";
    else if (validUntil && validUntil.getTime() <= now.getTime()) reason = "EXPIRADO";
    else if (observedAt.getTime() > now.getTime()) reason = "DATA_FUTURA";
    else if (now.getTime() - observedAt.getTime() > maxAgeMilliseconds) reason = "FORA_DA_JANELA";
    else if (observation.confidenceBps < minimumConfidenceBps) reason = "CONFIANCA_BAIXA";

    if (reason) {
      rejectedObservations.push({ id: observation.id, reason });
      continue;
    }

    seenMerchants.add(merchantKey);
    seenEvidenceHashes.add(observation.evidenceHash);
    accepted.push(observation);
  }

  const base = {
    productKey: input.productKey,
    currentPriceCents: input.currentPriceCents,
    floorPriceCents: input.floorPriceCents,
    acceptedObservationIds: accepted.map((observation) => observation.id),
    rejectedObservations,
    comparableSellerCount: accepted.length,
  };

  if (accepted.length < MIN_COMPARABLE_SELLERS) {
    return {
      ...base,
      status: "SEM_COMPARAVEL",
      reason: `São necessários pelo menos ${MIN_COMPARABLE_SELLERS} vendedores independentes comparáveis.`,
      medianPriceCents: null,
      targetRangeCents: null,
      suggestedPriceCents: null,
    };
  }

  const medianPrice = medianCents(accepted.map((observation) => observation.priceCents));
  const targetRangeCents = {
    min: Math.max(0, medianPrice - 200),
    max: Math.max(0, medianPrice - 100),
  };

  if (input.floorPriceCents > targetRangeCents.max) {
    return {
      ...base,
      status: "CONFLITO_MARGEM",
      reason: "O piso PRO supera o limite de R$ 1 abaixo da mediana.",
      medianPriceCents: medianPrice,
      targetRangeCents,
      suggestedPriceCents: null,
    };
  }

  return {
    ...base,
    status: "READY",
    reason: "Evidência suficiente; decisão pronta para aprovação humana.",
    medianPriceCents: medianPrice,
    targetRangeCents,
    suggestedPriceCents: Math.max(input.floorPriceCents, targetRangeCents.min),
  };
}

export function simulateMarketRepricing(candidates: MarketBatchCandidate[]): MarketBatchDryRun {
  const results = candidates.map((candidate) => {
    requiredText(candidate.productId, "productId");
    const { productId, ...priceInput } = candidate;
    return { productId, ...evaluateMarketPrice(priceInput) };
  });

  return {
    mode: "DRY_RUN",
    publishable: false,
    results,
    summary: {
      total: results.length,
      ready: results.filter((result) => result.status === "READY").length,
      noComparable: results.filter((result) => result.status === "SEM_COMPARAVEL").length,
      marginConflict: results.filter((result) => result.status === "CONFLITO_MARGEM").length,
      published: 0,
    },
  };
}
