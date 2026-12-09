import "server-only";

import { OrderStatus, ProductionJobStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const transitions: Record<ProductionJobStatus, ProductionJobStatus[]> = {
  QUEUED: [ProductionJobStatus.PRINTING, ProductionJobStatus.CANCELED],
  PRINTING: [ProductionJobStatus.QUALITY_ASSURANCE, ProductionJobStatus.FAILED, ProductionJobStatus.CANCELED],
  QUALITY_ASSURANCE: [ProductionJobStatus.PACKED, ProductionJobStatus.FAILED, ProductionJobStatus.QUEUED],
  PACKED: [ProductionJobStatus.SHIPPED, ProductionJobStatus.FAILED],
  SHIPPED: [],
  FAILED: [ProductionJobStatus.QUEUED, ProductionJobStatus.CANCELED],
  CANCELED: [],
};

export class ProductionTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductionTransitionError";
  }
}

function canTransition(from: ProductionJobStatus, to: ProductionJobStatus) {
  return from === to || transitions[from].includes(to);
}

export async function enqueueProductionForOrder(orderId: string, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { productionJobs: true, product: true, variant: true } } },
    });
    if (!order) throw new ProductionTransitionError("Pedido não encontrado.");

    const jobs = [];
    for (const item of order.items) {
      if (!item.productId) continue;
      if (item.productionJobs.length) {
        jobs.push(...item.productionJobs);
        continue;
      }
      const job = await tx.productionJob.create({
        data: {
          orderId: order.id,
          orderItemId: item.id,
          productId: item.productId,
          variantId: item.variantId,
          createdBy: actorId,
          quantity: item.quantity,
          material: item.material || item.product?.material,
          color: item.color,
          plannedMinutes: item.product?.printMinutes || (item.product ? Math.round(Number(item.product.hours) * 60) : null),
          plannedGrams: item.product?.grams,
          status: ProductionJobStatus.QUEUED,
          events: {
            create: {
              type: "QUEUED",
              message: "Pedido confirmado e enviado para a fila de produção.",
              createdBy: actorId,
            },
          },
        },
      });
      jobs.push(job);
    }
    if (jobs.length && order.status === OrderStatus.PAID) {
      await tx.order.update({ where: { id: order.id }, data: { status: OrderStatus.PRINTING } });
    }
    return jobs;
  });
}

export async function transitionProductionJob(input: {
  jobId: string;
  to: ProductionJobStatus;
  actorId: string;
  message?: string;
  actualMinutes?: number;
  actualGrams?: number;
  printerId?: string | null;
}) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.productionJob.findUnique({ where: { id: input.jobId } });
    if (!current) throw new ProductionTransitionError("Trabalho de produção não encontrado.");
    if (!canTransition(current.status, input.to)) {
      throw new ProductionTransitionError(`Transição ${current.status} → ${input.to} não é permitida.`);
    }

    const now = new Date();
    const job = await tx.productionJob.update({
      where: { id: input.jobId },
      data: {
        status: input.to,
        printerId: input.printerId === undefined ? undefined : input.printerId,
        actualMinutes: input.actualMinutes,
        actualGrams: input.actualGrams,
        ...(input.to === ProductionJobStatus.PRINTING ? { startedAt: now } : {}),
        ...(input.to === ProductionJobStatus.SHIPPED || input.to === ProductionJobStatus.PACKED ? { completedAt: now } : {}),
        ...(input.to === ProductionJobStatus.FAILED ? { failureReason: input.message || "Falha registrada pela produção." } : {}),
        events: {
          create: {
            type: input.to,
            message: input.message,
            createdBy: input.actorId,
            metadata: { from: current.status, to: input.to },
          },
        },
      },
      include: { events: { orderBy: { createdAt: "desc" }, take: 10 } },
    });

    if (job.orderId) {
      const remaining = await tx.productionJob.count({
        where: { orderId: job.orderId, status: { notIn: [ProductionJobStatus.SHIPPED, ProductionJobStatus.CANCELED] } },
      });
      if (input.to === ProductionJobStatus.SHIPPED && remaining === 0) {
        await tx.order.update({ where: { id: job.orderId }, data: { status: OrderStatus.SHIPPED } });
      } else if (input.to === ProductionJobStatus.PACKED) {
        await tx.order.update({ where: { id: job.orderId }, data: { status: OrderStatus.READY_TO_SHIP } });
      } else if (input.to === ProductionJobStatus.PRINTING) {
        await tx.order.update({ where: { id: job.orderId }, data: { status: OrderStatus.PRINTING } });
      }
    }
    return job;
  });
}

export async function listProductionJobs(input: { status?: ProductionJobStatus; take?: number } = {}) {
  return prisma.productionJob.findMany({
    where: input.status ? { status: input.status } : undefined,
    orderBy: [{ priority: "desc" }, { dueAt: "asc" }, { createdAt: "asc" }],
    take: Math.min(Math.max(input.take ?? 100, 1), 500),
    include: {
      order: { select: { id: true, orderNumber: true, customerName: true, status: true } },
      product: { select: { id: true, title: true, sku: true } },
      printer: { select: { id: true, name: true, status: true } },
      events: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
}
