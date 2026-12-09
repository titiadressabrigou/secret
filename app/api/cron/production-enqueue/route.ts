import { NextRequest, NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { requireCronAuth } from "@/src/lib/platform/security/cron-auth";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { enqueueProductionForOrder } from "@/src/lib/production/workflow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const denied = requireCronAuth(request);
  if (denied) return denied;
  if (!(await canConnectToDatabase())) return NextResponse.json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const actor = await prisma.user.findFirst({ where: { role: "ADMIN", isActive: true }, select: { id: true } });
  if (!actor) return NextResponse.json({ ok: false, code: "ADMIN_NOT_FOUND" }, { status: 503 });
  const orders = await prisma.order.findMany({
    where: { paymentStatus: PaymentStatus.PAID, status: { in: ["PAID", "PENDING_PAYMENT"] } },
    select: { id: true },
    orderBy: { paidAt: "asc" },
    take: 100,
  });
  let enqueued = 0;
  for (const order of orders) {
    const jobs = await enqueueProductionForOrder(order.id, actor.id);
    if (jobs.length) enqueued += jobs.length;
  }
  return NextResponse.json({ ok: true, scanned: orders.length, enqueued });
}

export async function GET(request: NextRequest) {
  return POST(request);
}
