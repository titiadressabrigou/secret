import "server-only";

import { Prisma } from "@prisma/client";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { evaluateMarketPrice, type MarketBatchCandidate } from "@/src/lib/market-intelligence";

export async function persistMarketDryRun(input: {
  actorId: string;
  idempotencyKey: string;
  candidates: MarketBatchCandidate[];
}) {
  if (!(await canConnectToDatabase())) {
    const error = new Error("Banco operacional indisponível; o dry-run não foi persistido.");
    error.name = "DATABASE_UNAVAILABLE";
    throw error;
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.repricingRun.findUnique({ where: { idempotencyKey: input.idempotencyKey }, select: { id: true, status: true, mode: true, summary: true } });
    if (existing) return { run: existing, reused: true };

    const run = await tx.repricingRun.create({
      data: {
        status: "RUNNING",
        mode: "DRY_RUN",
        idempotencyKey: input.idempotencyKey,
        createdBy: input.actorId,
      },
    });
    const results = [];
    const matchedObservationIds = new Set<string>();

    for (const candidate of input.candidates) {
      const decision = evaluateMarketPrice(candidate);
      const acceptedIds = new Set(decision.acceptedObservationIds);
      const rejectedById = new Map(decision.rejectedObservations.map((item) => [item.id, item.reason]));

      for (const observation of candidate.observations) {
        const source = await tx.marketSource.upsert({
          where: { sourceKey: observation.source },
          update: { name: observation.source, active: true },
          create: { sourceKey: observation.source, name: observation.source, kind: "MANUAL_EVIDENCE" },
          select: { id: true },
        });
        const storedObservation = await tx.marketObservation.upsert({
          where: { evidenceHash: observation.evidenceHash },
          update: {
            active: observation.active,
            validUntil: observation.validUntil ? new Date(observation.validUntil) : null,
            confidenceBps: observation.confidenceBps,
            updatedAt: new Date(),
          },
          create: {
            sourceId: source.id,
            productKey: observation.productKey,
            merchantId: observation.merchantId,
            material: observation.material ?? null,
            dimensions: observation.dimensions ?? null,
            quantity: observation.quantity,
            priceCents: observation.priceCents,
            shippingCents: observation.shippingCents,
            currency: observation.currency,
            observedAt: new Date(observation.observedAt),
            validUntil: observation.validUntil ? new Date(observation.validUntil) : null,
            active: observation.active,
            evidenceHash: observation.evidenceHash,
            confidenceBps: observation.confidenceBps,
          },
          select: { id: true },
        });

        if (!matchedObservationIds.has(storedObservation.id)) {
          matchedObservationIds.add(storedObservation.id);
          await tx.marketMatch.create({
            data: {
              repricingRunId: run.id,
              observationId: storedObservation.id,
              productId: candidate.productId,
              comparisonStatus: acceptedIds.has(observation.id) ? "COMPARABLE" : "REJECTED",
              rejectReason: rejectedById.get(observation.id),
              similarityBps: acceptedIds.has(observation.id) ? 10_000 : null,
            },
          });
        }
      }

      const savedDecision = await tx.priceDecision.create({
        data: {
          repricingRunId: run.id,
          productId: candidate.productId,
          productKey: decision.productKey,
          status: decision.status,
          reason: decision.reason,
          currentPriceCents: decision.currentPriceCents,
          floorPriceCents: decision.floorPriceCents,
          medianPriceCents: decision.medianPriceCents,
          targetMinCents: decision.targetRangeCents?.min ?? null,
          targetMaxCents: decision.targetRangeCents?.max ?? null,
          suggestedPriceCents: decision.suggestedPriceCents,
          comparableSellerCount: decision.comparableSellerCount,
        },
      });
      results.push(savedDecision);
    }

    const summary = {
      total: results.length,
      ready: results.filter((result) => result.status === "READY").length,
      noComparable: results.filter((result) => result.status === "SEM_COMPARAVEL").length,
      marginConflict: results.filter((result) => result.status === "CONFLITO_MARGEM").length,
      published: 0,
    };
    const completed = await tx.repricingRun.update({
      where: { id: run.id },
      data: { status: "COMPLETED_DRY_RUN", finishedAt: new Date(), summary: summary as Prisma.InputJsonValue },
      select: { id: true, status: true, mode: true, summary: true, finishedAt: true },
    });
    await tx.adminActionLog.create({
      data: {
        actorId: input.actorId,
        action: "MARKET_REPRICING_DRY_RUN_CREATED",
        entityType: "RepricingRun",
        entityId: run.id,
        summary: `Dry-run de mercado criado com ${results.length} decisão(ões).`,
        metadata: summary,
      },
    });

    return { run: completed, reused: false };
  });
}
