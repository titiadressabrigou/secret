import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PriceBatchStatus } from "@prisma/client";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { isPricingV2Enabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { approvePricingBatch, PricingBatchConflictError, publishPricingBatch } from "@/src/lib/pricing/batch-service";
import { invalidateCatalogCache } from "@/lib/runtime-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

function json(payload: unknown, init?: ResponseInit) {
  return applyNoStoreHeaders(NextResponse.json(payload, init));
}

const actionSchema = z.object({
  action: z.enum(["approve", "publish", "reject"]),
  expectedVersion: z.number().int().positive(),
  note: z.string().trim().max(1_000).optional(),
});

async function refreshCatalogViews() {
  try {
    await invalidateCatalogCache();
    revalidatePath("/");
    revalidatePath("/catalogo");
    revalidatePath("/catalogo/[slug]", "page");
    revalidatePath("/catalog-data.json");
    revalidatePath("/busca");
    revalidatePath("/produto/[slug]", "page");
    return { cacheRefreshed: true };
  } catch {
    return { cacheRefreshed: false, cacheWarning: "Preço publicado, mas a atualização de cache falhou; confira a vitrine antes de divulgar." };
  }
}

export async function POST(request: Request, context: Context) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 });
  if (!isPricingV2Enabled()) return json({ ok: false, code: "PRICING_V2_DISABLED" }, { status: 503 });
  if (!(await canConnectToDatabase())) return json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const { id } = await context.params;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, code: "PRICING_BATCH_ACTION_INVALID", errors: parsed.error.flatten() }, { status: 400 });

  try {
    if (parsed.data.action === "approve") {
      const batch = await approvePricingBatch({ batchId: id, actorId: user.id, expectedVersion: parsed.data.expectedVersion, note: parsed.data.note });
      return json({ ok: true, batch });
    }
    if (parsed.data.action === "publish") {
      const batch = await publishPricingBatch({ batchId: id, actorId: user.id, expectedVersion: parsed.data.expectedVersion });
      return json({ ok: true, batch, ...(await refreshCatalogViews()) });
    }
    const changed = await prisma.priceBatch.updateMany({
      where: { id, status: PriceBatchStatus.PENDING_APPROVAL, version: parsed.data.expectedVersion },
      data: { status: PriceBatchStatus.REJECTED, approvalNote: parsed.data.note, version: { increment: 1 } },
    });
    if (changed.count !== 1) throw new PricingBatchConflictError();
    await prisma.adminActionLog.create({
      data: { actorId: user.id, action: "PRICING_BATCH_REJECTED", entityType: "PriceBatch", entityId: id, summary: "Lote de precificação rejeitado.", metadata: { note: parsed.data.note } },
    });
    return json({ ok: true, status: "REJECTED" });
  } catch (error) {
    if (error instanceof PricingBatchConflictError) return json({ ok: false, code: "PRICING_BATCH_CONFLICT", error: error.message }, { status: 409 });
    return json({ ok: false, code: "PRICING_BATCH_ACTION_FAILED", error: "Não foi possível atualizar o lote." }, { status: 503 });
  }
}
