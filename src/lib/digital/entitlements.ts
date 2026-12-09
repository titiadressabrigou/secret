import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createPrivateSignedUrl } from "@/lib/storage/supabase-storage-provider";

export class DigitalEntitlementError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "DigitalEntitlementError";
    this.code = code;
  }
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueDigitalEntitlement(input: { userId: string; orderId: string; productId: string; fileAssetId: string; downloadLimit?: number; expiresAt?: Date | null }) {
  const token = randomBytes(32).toString("base64url");
  const entitlement = await prisma.digitalEntitlement.create({
    data: {
      userId: input.userId,
      orderId: input.orderId,
      productId: input.productId,
      fileAssetId: input.fileAssetId,
      tokenHash: hashToken(token),
      downloadLimit: input.downloadLimit ?? 5,
      expiresAt: input.expiresAt,
    },
  });
  return { entitlement, token };
}

export async function resolveDigitalEntitlement(token: string) {
  if (!/^[A-Za-z0-9_-]{40,100}$/.test(token)) throw new DigitalEntitlementError("TOKEN_INVALID", "Link de download inválido.");
  const entitlement = await prisma.digitalEntitlement.findUnique({ where: { tokenHash: hashToken(token) }, include: { fileAsset: true } });
  if (!entitlement || !entitlement.fileAsset) throw new DigitalEntitlementError("ENTITLEMENT_NOT_FOUND", "Download não autorizado.");
  if (entitlement.status !== "ACTIVE") throw new DigitalEntitlementError("ENTITLEMENT_INACTIVE", "Este entitlement não está ativo.");
  if (entitlement.expiresAt && entitlement.expiresAt <= new Date()) throw new DigitalEntitlementError("ENTITLEMENT_EXPIRED", "Este link expirou.");
  const updated = await prisma.digitalEntitlement.updateMany({
    where: { id: entitlement.id, status: "ACTIVE", downloadCount: { lt: entitlement.downloadLimit } },
    data: { downloadCount: { increment: 1 }, lastDownloadedAt: new Date() },
  });
  if (updated.count !== 1) throw new DigitalEntitlementError("DOWNLOAD_LIMIT", "O limite de downloads foi atingido.");
  const signedUrl = await createPrivateSignedUrl({ bucket: entitlement.fileAsset.bucket, path: entitlement.fileAsset.path, expiresInSeconds: 300 });
  if (!signedUrl) throw new DigitalEntitlementError("STORAGE_UNAVAILABLE", "Armazenamento privado indisponível.");
  return { signedUrl, mimeType: entitlement.fileAsset.mimeType, fileName: String((entitlement.fileAsset.metadata as { originalName?: unknown } | null)?.originalName || "mdh3d-arquivo") };
}
