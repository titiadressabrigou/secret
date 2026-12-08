import { NextResponse } from "next/server";
import { ProjectLicenseStatus, ProjectStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isProjectStudioEnabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { canTransitionProjectStatus, getProjectPublicationDecision } from "@/src/lib/project-studio/contracts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(5_000).nullable().optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  licenseStatus: z.nativeEnum(ProjectLicenseStatus).optional(),
  commercialPhysicalUse: z.boolean().optional(),
  commercialDigitalUse: z.boolean().optional(),
  imageUseApproved: z.boolean().optional(),
  sourceUrl: z.string().trim().url().max(1_000).nullable().optional(),
  sourceAuthor: z.string().trim().max(240).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const include = {
  licenses: { orderBy: { updatedAt: "desc" as const }, take: 5 },
  assets: { orderBy: { createdAt: "desc" as const }, take: 25 },
  _count: { select: { assets: true, licenses: true, versions: true } },
};

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

function serialize(project: Awaited<ReturnType<typeof prisma.project.findUnique<{ where: { id: string }; include: typeof include }>>>) {
  if (!project) return null;
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    status: project.status,
    licenseStatus: project.licenseStatus,
    commercialPhysicalUse: project.commercialPhysicalUse,
    commercialDigitalUse: project.commercialDigitalUse,
    imageUseApproved: project.imageUseApproved,
    sourceUrl: project.sourceUrl,
    sourceAuthor: project.sourceAuthor,
    productId: project.productId,
    metadata: project.metadata,
    assets: project.assets.map((asset) => ({ id: asset.id, assetType: asset.assetType, isOriginal: asset.isOriginal, isPublic: asset.isPublic, createdAt: asset.createdAt })),
    licenses: project.licenses.map((license) => ({ id: license.id, status: license.status, licenseType: license.licenseType, sourceUrl: license.sourceUrl, commercialPhysicalUse: license.commercialPhysicalUse, commercialDigitalUse: license.commercialDigitalUse, expiresAt: license.expiresAt })),
    counts: project._count,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isProjectStudioEnabled()) return json({ ok: false, code: "PROJECT_STUDIO_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const { id } = await context.params;
  const project = await prisma.project.findUnique({ where: { id }, include });
  if (!project) return json({ ok: false, error: "Projeto não encontrado." }, { status: 404 });
  return json({ ok: true, project: serialize(project) });
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isProjectStudioEnabled()) return json({ ok: false, code: "PROJECT_STUDIO_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "PROJECT_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });

  const { id } = await context.params;
  const current = await prisma.project.findUnique({ where: { id }, include });
  if (!current) return json({ ok: false, error: "Projeto não encontrado." }, { status: 404 });
  const nextStatus = parsed.data.status || current.status;
  if (!canTransitionProjectStatus(current.status, nextStatus)) return json({ ok: false, code: "PROJECT_INVALID_TRANSITION", error: `Transição ${current.status} → ${nextStatus} não permitida.` }, { status: 409 });

  const currentMetadata = current.metadata && typeof current.metadata === "object" && !Array.isArray(current.metadata) ? current.metadata as Record<string, unknown> : {};
  const metadata = parsed.data.metadata ? { ...currentMetadata, ...parsed.data.metadata } : currentMetadata;
  if (nextStatus === ProjectStatus.PUBLISHED) {
    const decision = getProjectPublicationDecision({
      licenseStatus: parsed.data.licenseStatus || current.licenseStatus,
      commercialPhysicalUse: parsed.data.commercialPhysicalUse ?? current.commercialPhysicalUse,
      commercialDigitalUse: parsed.data.commercialDigitalUse ?? current.commercialDigitalUse,
      imageUseApproved: parsed.data.imageUseApproved ?? current.imageUseApproved,
      hasPrimaryMedia: current.assets.some((asset) => /^(image|preview|thumbnail)$/i.test(asset.assetType)),
      hasProductionCost: Number(metadata.productionCostCents || metadata.productionCost || 0) > 0,
      hasDescription: Boolean((parsed.data.description ?? (current.description || "")).trim()),
      hasManufacturingValidation: metadata.manufacturingValidated === true,
      isDigitalProduct: metadata.isDigitalProduct === true,
    });
    if (!decision.publishable) return json({ ok: false, code: "PROJECT_PUBLICATION_BLOCKED", decision }, { status: 422 });
  }

  try {
    const project = await prisma.project.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.description !== undefined && { description: parsed.data.description }),
        ...(parsed.data.status !== undefined && { status: parsed.data.status }),
        ...(parsed.data.licenseStatus !== undefined && { licenseStatus: parsed.data.licenseStatus }),
        ...(parsed.data.commercialPhysicalUse !== undefined && { commercialPhysicalUse: parsed.data.commercialPhysicalUse }),
        ...(parsed.data.commercialDigitalUse !== undefined && { commercialDigitalUse: parsed.data.commercialDigitalUse }),
        ...(parsed.data.imageUseApproved !== undefined && { imageUseApproved: parsed.data.imageUseApproved }),
        ...(parsed.data.sourceUrl !== undefined && { sourceUrl: parsed.data.sourceUrl }),
        ...(parsed.data.sourceAuthor !== undefined && { sourceAuthor: parsed.data.sourceAuthor }),
        metadata: metadata as Prisma.InputJsonValue,
        updatedAt: new Date(),
      },
      include,
    });
    return json({ ok: true, persisted: true, project: serialize(project) });
  } catch {
    return json({ ok: false, code: "PROJECT_UPDATE_FAILED", error: "Não foi possível atualizar o projeto." }, { status: 503 });
  }
}
