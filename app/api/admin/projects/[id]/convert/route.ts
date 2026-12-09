import { NextResponse } from "next/server";
import { Prisma, ProductStatus, ProductVisibility, ProjectStatus } from "@prisma/client";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isProjectStudioEnabled } from "@/lib/env";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { getProjectPublicationDecision } from "@/src/lib/project-studio/contracts";
import { calculateCardPrice } from "@/lib/payment-pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

const inputSchema = z.object({
  sku: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9._-]+$/),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  pricePixCents: z.number().int().positive().max(100_000_000),
  material: z.string().trim().min(1).max(80).default("PLA"),
  grams: z.number().int().positive().max(100_000),
  hours: z.number().positive().max(10_000),
  productionWindow: z.string().trim().min(1).max(120).default("Sob consulta"),
});

export async function POST(request: Request, context: Context) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isProjectStudioEnabled()) return json({ ok: false, code: "PROJECT_STUDIO_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "PROJECT_CONVERSION_INPUT_INVALID", errors: parsed.error.flatten() }, { status: 400 });
  const { id } = await context.params;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({
        where: { id },
        include: { assets: { include: { fileAsset: true } }, licenses: { orderBy: { updatedAt: "desc" }, take: 1 } },
      });
      if (!project) throw new Error("PROJECT_NOT_FOUND");
      const metadata = project.metadata && typeof project.metadata === "object" && !Array.isArray(project.metadata) ? project.metadata as Record<string, unknown> : {};
      const decision = getProjectPublicationDecision({
        licenseStatus: project.licenseStatus,
        commercialPhysicalUse: project.commercialPhysicalUse,
        commercialDigitalUse: project.commercialDigitalUse,
        imageUseApproved: project.imageUseApproved,
        hasPrimaryMedia: project.assets.some((asset) => /^(image|preview|thumbnail)$/i.test(asset.assetType)),
        hasProductionCost: Number(metadata.productionCostCents || metadata.productionCost || 0) > 0,
        hasDescription: Boolean(project.description?.trim()),
        hasManufacturingValidation: metadata.manufacturingValidated === true,
        isDigitalProduct: metadata.isDigitalProduct === true,
      });
      if (!decision.publishable) throw new Error(`PROJECT_CONVERSION_BLOCKED:${decision.reasons.join("|")}`);

      const pricePix = parsed.data.pricePixCents / 100;
      const priceCard = calculateCardPrice(pricePix);
      const product = await tx.product.create({
        data: {
          id: `studio-${crypto.randomUUID()}`,
          sku: parsed.data.sku,
          slug: parsed.data.slug,
          title: project.name,
          description: project.description || project.name,
          searchText: `${project.name} ${project.description || ""} ${parsed.data.sku}`.toLowerCase(),
          material: parsed.data.material,
          finish: "Padrão",
          colors: [],
          materials: [parsed.data.material],
          sizes: [],
          tags: ["project-studio"],
          grams: parsed.data.grams,
          hours: parsed.data.hours,
          pricePix,
          priceCard,
          marketplaceSuggested: priceCard,
          estimatedUnitCost: Number(metadata.productionCostCents || 0) / 100 || null,
          productionWindow: parsed.data.productionWindow,
          stock: 0,
          readyToShip: false,
          customizable: false,
          status: ProductStatus.DRAFT,
          visibility: ProductVisibility.DRAFT,
        },
      });

      const publicAssets = project.assets.filter((asset) => asset.isPublic && asset.fileAsset.publicUrl && /^(image|preview|thumbnail)$/i.test(asset.assetType));
      for (const asset of publicAssets) {
        await tx.productMedia.create({
          data: {
            productId: product.id,
            type: "IMAGE",
            url: asset.fileAsset.publicUrl!,
            altText: project.name,
            source: "project-studio",
            isPrimary: asset.assetType.toLowerCase() === "image",
            metadata: { projectId: project.id, assetId: asset.id } as Prisma.InputJsonValue,
          },
        });
      }
      const updatedProject = await tx.project.update({ where: { id: project.id }, data: { productId: product.id, status: ProjectStatus.READY } });
      await tx.adminActionLog.create({
        data: { actorId: user.id, action: "PROJECT_CONVERTED_TO_PRODUCT", entityType: "Project", entityId: project.id, summary: "Projeto convertido em produto rascunho.", metadata: { productId: product.id, sku: product.sku } },
      });
      return { product, project: updatedProject };
    });
    return json({ ok: true, product: result.product, project: result.project }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PROJECT_CONVERSION_FAILED";
    if (message === "PROJECT_NOT_FOUND") return json({ ok: false, code: message }, { status: 404 });
    if (message.startsWith("PROJECT_CONVERSION_BLOCKED:")) return json({ ok: false, code: "PROJECT_CONVERSION_BLOCKED", reasons: message.slice("PROJECT_CONVERSION_BLOCKED:".length).split("|") }, { status: 422 });
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return json({ ok: false, code: "PRODUCT_IDENTITY_CONFLICT" }, { status: 409 });
    return json({ ok: false, code: "PROJECT_CONVERSION_FAILED" }, { status: 503 });
  }
}
