import "server-only";

import { ConversationMode, OutboxStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function legacyStatus(mode: ConversationMode) {
  if (mode === ConversationMode.HUMAN_PENDING) return "needs_human";
  if (mode === ConversationMode.HUMAN_ACTIVE) return "open";
  if (mode === ConversationMode.RESOLVED) return "resolved";
  return "open";
}

export async function transitionConversationMode(input: {
  threadId: string;
  mode: ConversationMode;
  actorId?: string;
  reason: string;
  summary?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const thread = await tx.chatThread.findUnique({ where: { id: input.threadId } });
    if (!thread) throw new Error("THREAD_NOT_FOUND");
    const fromMode = thread.status === "needs_human" ? ConversationMode.HUMAN_PENDING : thread.status === "resolved" ? ConversationMode.RESOLVED : thread.sellerId ? ConversationMode.HUMAN_ACTIVE : ConversationMode.BOT_ACTIVE;
    const updated = await tx.chatThread.update({
      where: { id: input.threadId },
      data: {
        status: legacyStatus(input.mode),
        unread: input.mode !== ConversationMode.RESOLVED,
        ...(input.mode === ConversationMode.HUMAN_ACTIVE && input.actorId ? { sellerId: input.actorId } : {}),
        ...(input.mode === ConversationMode.BOT_ACTIVE ? { sellerId: null } : {}),
      },
    });
    await tx.handoffEvent.create({
      data: { threadId: input.threadId, fromMode, toMode: input.mode, reason: input.reason, summary: input.summary, createdBy: input.actorId },
    });
    if (input.mode === ConversationMode.HUMAN_ACTIVE && input.actorId) {
      await tx.conversationAssignment.updateMany({ where: { threadId: input.threadId, status: "active" }, data: { status: "released", releasedAt: new Date() } });
      await tx.conversationAssignment.create({ data: { threadId: input.threadId, assigneeId: input.actorId, reason: input.reason } });
    }
    return updated;
  });
}

export async function createOutboundOutbox(input: { threadId: string; channel: string; body: string; idempotencyKey: string; payload?: Record<string, unknown> }) {
  return prisma.messageOutbox.create({
    data: {
      threadId: input.threadId,
      channel: input.channel,
      body: input.body,
      idempotencyKey: input.idempotencyKey,
      payload: input.payload as Prisma.InputJsonValue | undefined,
    },
  });
}

export async function finishOutboundOutbox(id: string, input: { status: OutboxStatus; providerMessageId?: string; lastError?: string }) {
  return prisma.messageOutbox.update({
    where: { id },
    data: {
      status: input.status,
      providerMessageId: input.providerMessageId,
      lastError: input.lastError,
      ...(input.status === OutboxStatus.SENT ? { sentAt: new Date() } : {}),
    },
  });
}
