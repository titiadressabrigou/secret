import { NextResponse } from "next/server";
import { ProjectLicenseStatus, ProjectStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isProjectStudioEnabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const projectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().trim().max(5_000).optional(),
  licenseStatus: z.nativeEnum(ProjectLicenseStatus).default(ProjectLicenseStatus.UNKNOWN),
  commercialPhysicalUse: z.boolean().default(false),
  commercialDigitalUse: z.boolean().default(false),
  imageUseApproved: z.boolean().default(false),
  sourceUrl: z.string().trim().url().max(1_000).optional(),
  sourceAuthor: z.string().trim().max(240).optional(),
  productId: z.string().trim().min(1).max(120).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.DRAFT),
});

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

function enabledGuard(user: Awaited<ReturnType<typeof getServerSessionUser>>) {
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isProjectStudioEnabled()) return json({ ok: false, code: "PROJECT_STUDIO_DISABLED" }, { status: 503 });
  return null;
}

function serializeProject(project: {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  status: ProjectStatus;
  licenseStatus: ProjectLicenseStatus;
  commercialPhysicalUse: boolean;
  commercialDigitalUse: boolean;
  imageUseApproved: boolean;
  sourceUrl: string | null;
  sourceAuthor: string | null;
  productId: string | null;
  metadata: Prisma.JsonValue | null;
  createdAt: Date;
  updatedAt: Date;
  _count?: { assets: number; licenses: number; versions: number };
}) {
  return {
    id: project.id,
    name: project.name,
    slug: project.slug,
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
    counts: project._count || { assets: 0, licenses: 0, versions: 0 },
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function GET() {
  const user = await getServerSessionUser();
  const denied = enabledGuard(user);
  if (denied) return denied;
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });

  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: { _count: { select: { assets: true, licenses: true, versions: true } } },
  });
  return json({ ok: true, projects: projects.map(serializeProject) });
}

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  const denied = enabledGuard(user);
  if (denied) return denied;
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });

  const rate = checkRateLimit(`project_create:${user?.id || "unknown"}:${getClientIp(request.headers)}`, 20, 60_000);
  if (!rate.ok) return json({ ok: false, error: "Muitas criações em sequência." }, { status: 429 });

  const parsed = projectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "PROJECT_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  if (parsed.data.status === ProjectStatus.PUBLISHED) {
    return json({ ok: false, code: "PROJECT_PUBLICATION_REQUIRES_VALIDATION", error: "Crie o projeto como rascunho e conclua as validações antes de publicar." }, { status: 422 });
  }

  const slug = parsed.data.slug || `${slugify(parsed.data.name)}-${crypto.randomUUID().slice(0, 8)}`;
  try {
    const project = await prisma.project.create({
      data: {
        ownerUserId: user?.id,
        productId: parsed.data.productId,
        slug,
        name: parsed.data.name,
        description: parsed.data.description,
        status: parsed.data.status,
        licenseStatus: parsed.data.licenseStatus,
        commercialPhysicalUse: parsed.data.commercialPhysicalUse,
        commercialDigitalUse: parsed.data.commercialDigitalUse,
        imageUseApproved: parsed.data.imageUseApproved,
        sourceUrl: parsed.data.sourceUrl,
        sourceAuthor: parsed.data.sourceAuthor,
        metadata: parsed.data.metadata as Prisma.InputJsonValue | undefined,
      },
      include: { _count: { select: { assets: true, licenses: true, versions: true } } },
    });
    return json({ ok: true, persisted: true, project: serializeProject(project) }, { status: 201 });
  } catch (error) {
    const isConflict = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    return json({ ok: false, code: isConflict ? "PROJECT_SLUG_CONFLICT" : "PROJECT_CREATE_FAILED", error: isConflict ? "Já existe um projeto com esse slug." : "Não foi possível criar o projeto." }, { status: isConflict ? 409 : 503 });
  }
}
