import { calculateCardPrice, normalizeMoney, roundToCents } from "@/lib/payment-pricing";
import { calculatePrice, type PricingPolicyPro } from "./pro";
import type { PriceOpsProductInput, PriceOpsProposal, PriceOpsRun } from "./types";

const DEFAULT_TARGET_MARGIN_PERCENT = 30;
const MINIMUM_ALLOWED_MARGIN_PERCENT = 20;

export const DEFAULT_PRICING_POLICY_PRO: PricingPolicyPro = {
  version: "priceops-pro-v1",
  currency: "BRL",
  variableFeeBps: 500,
  targetMarginBps: DEFAULT_TARGET_MARGIN_PERCENT * 100,
  reserveBps: 1000,
  minimumPriceCents: 1490,
  commercialStepCents: 500,
  commercialEndingCents: 490,
};

function calculateCostPrice(costBrl: number, targetMarginPercent: number) {
  const cost = normalizeMoney(costBrl);
  const targetMarginBps = Math.round(targetMarginPercent * 100);
  return calculatePrice(
    {
      currency: "BRL",
      directCostCents: Math.round(cost * 100),
    },
    {
      ...DEFAULT_PRICING_POLICY_PRO,
      variableFeeBps: 0,
      targetMarginBps,
      reserveBps: 0,
      minimumPriceCents: 0,
      commercialStepCents: 0,
      commercialEndingCents: 0,
    }
  );
}

export function calculatePixFromCost(costBrl: number, targetMarginPercent = DEFAULT_TARGET_MARGIN_PERCENT) {
  const result = calculateCostPrice(costBrl, targetMarginPercent);
  return result.recommendedPriceCents / 100;
}

export function evaluatePriceProposal(
  product: PriceOpsProductInput,
  targetMarginPercent = DEFAULT_TARGET_MARGIN_PERCENT
): PriceOpsProposal {
  const cost = normalizeMoney(product.costBrl);
  const result = calculateCostPrice(cost, targetMarginPercent);
  const proposedPixBrl = result.recommendedPriceCents / 100;
  const marginPercent = roundToCents(result.effectiveMarginBps / 100);
  const belowCost = proposedPixBrl * 100 < result.totalCostCents;
  const canApply = !belowCost && marginPercent >= MINIMUM_ALLOWED_MARGIN_PERCENT;

  return {
    ...product,
    pricingVersion: result.pricingVersion,
    costBrl: cost,
    currentPixBrl: normalizeMoney(product.currentPixBrl),
    currentCardBrl: normalizeMoney(product.currentCardBrl),
    targetMarginPercent,
    floorPixBrl: result.priceFloorCents / 100,
    proposedPixBrl,
    proposedCardBrl: calculateCardPrice(proposedPixBrl),
    marginPercent,
    belowCost,
    canApply,
    reason: canApply
      ? "dry-run aprovado; exige backup e rollback antes de aplicar"
      : "bloqueado por custo/margem minima",
  };
}

export function buildPriceOpsDryRun(
  products: PriceOpsProductInput[],
  targetMarginPercent = DEFAULT_TARGET_MARGIN_PERCENT
): PriceOpsRun {
  const proposals = products.map((product) => evaluatePriceProposal(product, targetMarginPercent));
  const blocked = proposals.filter((proposal) => !proposal.canApply);
  return {
    generatedAt: new Date().toISOString(),
    mode: "dry-run",
    autoApply: false,
    proposals,
    blocked,
    ok: blocked.length === 0,
  };
}
