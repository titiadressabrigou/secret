import { NextResponse } from "next/server";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { createPrivateSignedUrl } from "@/lib/storage/supabase-storage-provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  if (!(await canConnectToDatabase())) return NextResponse.json({ ok: false, code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  const { id } = await context.params;
  const [asset, approvedReview] = await Promise.all([
    prisma.fileAsset.findUnique({ where: { id }, select: { bucket: true, path: true, publicUrl: true, mimeType: true, purpose: true } }),
    prisma.catalogReview.findFirst({ where: { approved: true, OR: [{ photos: { has: id } }, { videos: { has: id } }] }, select: { id: true } }),
  ]);
  if (!asset || asset.purpose !== "review-media" || !approvedReview) return NextResponse.json({ ok: false, error: "Mídia não disponível." }, { status: 404 });
  const signedUrl = asset.publicUrl || await createPrivateSignedUrl({ bucket: asset.bucket, path: asset.path, expiresInSeconds: 300 });
  if (!signedUrl) return NextResponse.json({ ok: false, code: "MEDIA_STORAGE_UNAVAILABLE" }, { status: 503 });
  return NextResponse.redirect(signedUrl, { status: 302, headers: { "Cache-Control": "private, max-age=300" } });
}
