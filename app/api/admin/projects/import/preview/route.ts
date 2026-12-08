import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { getClientIp, checkRateLimit } from "@/lib/security";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { isProjectStudioEnabled } from "@/lib/env";
import { buildProjectImportPreview } from "@/src/lib/project-studio/import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const projectImportFileSchema = z.object({
  name: z.string().trim().regex(/\.csv$/i),
  size: z.number().int().positive().max(2 * 1024 * 1024),
});

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 }));
  }
  if (!isProjectStudioEnabled()) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, code: "PROJECT_STUDIO_DISABLED" }, { status: 503 }));
  }

  const ip = getClientIp(request.headers);
  const rateLimit = checkRateLimit(`project_import_preview:${user.id}:${ip}`, 5, 60_000);
  if (!rateLimit.ok) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Muitas prévias. Aguarde antes de tentar novamente." }, { status: 429 }));
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Arquivo CSV obrigatório." }, { status: 400 }));
  }
  if (!projectImportFileSchema.safeParse({ name: file.name, size: file.size }).success) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "CSV fora do limite de 2 MB." }, { status: 400 }));
  }

  try {
    const preview = buildProjectImportPreview(await file.text());
    return applyNoStoreHeaders(NextResponse.json({ ok: true, persisted: false, preview }));
  } catch (error) {
    return applyNoStoreHeaders(
      NextResponse.json(
        { ok: false, code: "PROJECT_IMPORT_INVALID", error: error instanceof Error ? error.message : "CSV inválido." },
        { status: 400 },
      ),
    );
  }
}
