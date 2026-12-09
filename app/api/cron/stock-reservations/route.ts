import { NextRequest, NextResponse } from "next/server";
import { requireCronAuth } from "@/src/lib/platform/security/cron-auth";
import { canConnectToDatabase } from "@/lib/prisma";
import { expireStockReservations } from "@/src/lib/inventory/reservations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const denied = requireCronAuth(request);
  if (denied) return denied;
  if (!(await canConnectToDatabase())) return NextResponse.json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const result = await expireStockReservations();
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(request: NextRequest) {
  return POST(request);
}
