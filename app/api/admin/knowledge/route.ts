import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { applyNoStoreHeaders } from "@/lib/http-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const articleSchema = z.object({
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(180),
  content: z.string().trim().min(10).max(20_000),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

async function admin() {
  const user = await getServerSessionUser();
  return isAdminSession(user) ? user : null;
}

export async function GET() {
  const user = await admin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const articles = await prisma.knowledgeArticle.findMany({ orderBy: { updatedAt: "desc" }, take: 200 });
  return json({ ok: true, articles });
}

export async function POST(request: Request) {
  const user = await admin();
  if (!user) return json({ ok: false, error: "Unauthorized" }, { status: 403 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = articleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "KNOWLEDGE_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });

  try {
    const article = await prisma.knowledgeArticle.create({
      data: {
        ...parsed.data,
        updatedBy: user.id,
        publishedAt: parsed.data.status === "PUBLISHED" ? new Date() : null,
      },
    });
    return json({ ok: true, article }, { status: 201 });
  } catch (error) {
    const conflict = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    return json({ ok: false, code: conflict ? "KNOWLEDGE_SLUG_CONFLICT" : "KNOWLEDGE_CREATE_FAILED" }, { status: conflict ? 409 : 503 });
  }
}
