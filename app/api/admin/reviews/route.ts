import { NextResponse } from "next/server";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { applyNoStoreHeaders } from "@/lib/http-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

async function requireAdmin() {
  const user = await getServerSessionUser();
  return isAdminSession(user) ? user : null;
}

export async function GET(request: Request) {
  const user = await requireAdmin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const status = new URL(request.url).searchParams.get("status");
  const reviews = await prisma.catalogReview.findMany({
    where: status === "approved" ? { approved: true } : status === "pending" ? { approved: false } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return json({ ok: true, reviews });
}

export async function PATCH(request: Request) {
  const user = await requireAdmin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const body = await request.json().catch(() => null) as { id?: string; approved?: boolean } | null;
  if (!body?.id || typeof body.approved !== "boolean") return json({ ok: false, code: "REVIEW_INPUT_INVALID" }, { status: 400 });
  const review = await prisma.catalogReview.update({ where: { id: body.id }, data: { approved: body.approved } }).catch(() => null);
  if (!review) return json({ ok: false, code: "REVIEW_NOT_FOUND" }, { status: 404 });
  return json({ ok: true, review });
}
