import { NextRequest, NextResponse } from "next/server";
import { OutboxStatus } from "@prisma/client";
import { requireCronAuth } from "@/src/lib/platform/security/cron-auth";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { sendWhatsAppText } from "@/lib/meta/graph-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 3;

function providerMessageId(value: unknown) {
  if (!value || typeof value !== "object") return undefined;
  const messages = (value as { messages?: Array<{ id?: string }> }).messages;
  return messages?.[0]?.id;
}

export async function POST(request: NextRequest) {
  const denied = requireCronAuth(request);
  if (denied) return denied;
  if (!(await canConnectToDatabase())) return NextResponse.json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });

  const now = new Date();
  const candidates = await prisma.messageOutbox.findMany({
    where: {
      channel: "whatsapp",
      status: OutboxStatus.PENDING,
      scheduledAt: { lte: now },
      attempts: { lt: MAX_ATTEMPTS },
    },
    orderBy: [{ scheduledAt: "asc" }, { createdAt: "asc" }],
    take: 25,
    select: { id: true },
  });

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const candidate of candidates) {
    const claimed = await prisma.messageOutbox.updateMany({
      where: { id: candidate.id, status: OutboxStatus.PENDING },
      data: { status: OutboxStatus.PROCESSING, attempts: { increment: 1 } },
    });
    if (claimed.count !== 1) continue;

    const outbox = await prisma.messageOutbox.findUnique({
      where: { id: candidate.id },
      include: { thread: { include: { buyer: { select: { phone: true } } } } },
    });
    if (!outbox) continue;

    const phone = outbox.thread.buyer?.phone?.replace(/\D/g, "");
    if (!phone) {
      skipped += 1;
      await prisma.messageOutbox.update({ where: { id: outbox.id }, data: { status: OutboxStatus.FAILED, lastError: "buyer_phone_missing" } });
      continue;
    }

    const result = await sendWhatsAppText(phone, outbox.body);
    if (result.ok) {
      sent += 1;
      await prisma.messageOutbox.update({
        where: { id: outbox.id },
        data: { status: OutboxStatus.SENT, sentAt: new Date(), providerMessageId: providerMessageId(result.data) },
      });
    } else {
      failed += 1;
      const retryable = outbox.attempts < MAX_ATTEMPTS;
      await prisma.messageOutbox.update({
        where: { id: outbox.id },
        data: {
          status: retryable ? OutboxStatus.PENDING : OutboxStatus.FAILED,
          scheduledAt: retryable ? new Date(Date.now() + Math.min(60 * 60_000, 2 ** outbox.attempts * 60_000)) : undefined,
          lastError: result.error?.message || "whatsapp_send_failed",
        },
      });
    }
  }

  return NextResponse.json({ ok: true, scanned: candidates.length, sent, failed, skipped });
}

export async function GET(request: NextRequest) {
  return POST(request);
}
