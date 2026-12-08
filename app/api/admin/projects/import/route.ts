import { NextResponse } from "next/server";
import { ProjectLicenseStatus, ProjectStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isProjectStudioEnabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { buildProjectImportPreview } from "@/src/lib/project-studio/import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;

const projectImportFileSchema = z.object({
  name: z.string().trim().max(240).regex(/\.csv$/i),
  size: z.number().int().positive().max(MAX_BYTES),
});

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isProjectStudioEnabled()) return json({ ok: false, code: "PROJECT_STUDIO_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });

  const idempotencyKey = request.headers.get("idempotency-key")?.trim() || "";
  if (!idempotencyKey || idempotencyKey.length > 160) return json({ ok: false, code: "IDEMPOTENCY_KEY_REQUIRED", error: "Envie um Idempotency-Key para evitar importações duplicadas." }, { status: 400 });

  const rate = checkRateLimit(`project_import:${user.id}:${getClientIp(request.headers)}`, 5, 60_000);
  if (!rate.ok) return json({ ok: false, error: "Muitas importações em sequência." }, { status: 429 });

  const existing = await prisma.projectImportJob.findUnique({ where: { idempotencyKey } });
  if (existing) return json({ ok: true, persisted: true, replayed: true, job: existing });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return json({ ok: false, error: "Arquivo CSV obrigatório." }, { status: 400 });
  if (!projectImportFileSchema.safeParse({ name: file.name, size: file.size }).success) return json({ ok: false, error: "CSV fora do limite de 2 MB." }, { status: 400 });

  try {
    const preview = buildProjectImportPreview(await file.text());
    const result = await prisma.$transaction(async (tx) => {
      const skus = preview.rows.filter((row) => row.status !== "REJECTED").map((row) => row.sku);
      const products = skus.length ? await tx.product.findMany({ where: { sku: { in: skus } }, select: { id: true, sku: true } }) : [];
      const productBySku = new Map(products.map((product) => [product.sku, product.id]));
      const job = await tx.projectImportJob.create({
        data: {
          createdBy: user.id,
          idempotencyKey,
          sourceName: file.name.slice(0, 240),
          status: "IMPORTED",
          totalRows: preview.rows.length,
          acceptedRows: preview.acceptedRows,
          reviewRows: preview.reviewRows,
          rejectedRows: preview.rejectedRows,
          report: preview as unknown as Prisma.InputJsonValue,
        },
      });
      const projectIds: string[] = [];
      for (const row of preview.rows) {
        let projectId: string | undefined;
        if (row.status !== "REJECTED") {
          const project = await tx.project.create({
            data: {
              ownerUserId: user.id,
              productId: productBySku.get(row.sku),
              slug: `import-${row.sku.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`,
              name: row.title,
              description: "Projeto importado; complete mídia, custo e validação de fabricação antes de publicar.",
              status: ProjectStatus.REVIEW,
              licenseStatus: row.licenseStatus as ProjectLicenseStatus,
              commercialPhysicalUse: false,
              commercialDigitalUse: false,
              imageUseApproved: false,
              sourceUrl: row.sourceUrl || undefined,
              metadata: { sku: row.sku, pricePixCents: row.pricePixCents, importedFrom: file.name },
            },
          });
          projectId = project.id;
          projectIds.push(project.id);
          await tx.projectLicense.create({
            data: {
              projectId: project.id,
              status: row.licenseStatus as ProjectLicenseStatus,
              licenseType: "imported-review",
              sourceUrl: row.sourceUrl || undefined,
              commercialPhysicalUse: false,
              commercialDigitalUse: false,
            },
          });
        }
        await tx.projectImportRow.create({
          data: {
            jobId: job.id,
            rowNumber: row.rowNumber,
            sku: row.sku || undefined,
            title: row.title || undefined,
            status: row.status,
            error: row.errors.length ? row.errors.join("; ") : undefined,
            raw: row as unknown as Prisma.InputJsonValue,
            normalized: { sku: row.sku, title: row.title, pricePixCents: row.pricePixCents, licenseStatus: row.licenseStatus, sourceUrl: row.sourceUrl },
            projectId,
          },
        });
      }
      return { job, projectIds };
    });
    return json({ ok: true, persisted: true, replayed: false, job: result.job, projectIds: result.projectIds });
  } catch (error) {
    const isConflict = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    return json({ ok: false, code: isConflict ? "IMPORT_ALREADY_EXISTS" : "PROJECT_IMPORT_FAILED", error: isConflict ? "Esta importação já foi processada." : "Não foi possível persistir a importação." }, { status: isConflict ? 409 : 503 });
  }
}
