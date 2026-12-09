import { NextResponse } from "next/server";
import { z } from "zod";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { applyNoStoreHeaders } from "@/lib/http-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  content: z.string().trim().min(10).max(20_000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
});

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function PATCH(request: Request, context: Context) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "KNOWLEDGE_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const { id } = await context.params;
  const current = await prisma.knowledgeArticle.findUnique({ where: { id } });
  if (!current) return json({ ok: false, code: "KNOWLEDGE_NOT_FOUND" }, { status: 404 });
  const status = parsed.data.status || current.status;
  const article = await prisma.knowledgeArticle.update({
    where: { id },
    data: {
      ...parsed.data,
      updatedBy: user.id,
      publishedAt: status === "PUBLISHED" ? (current.publishedAt || new Date()) : status === "DRAFT" ? null : current.publishedAt,
    },
  });
  return json({ ok: true, article });
}
