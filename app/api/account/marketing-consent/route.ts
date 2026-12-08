import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { getServerSessionUser } from "@/lib/server-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const consentSchema = z.object({
  email: z.boolean(),
  whatsapp: z.boolean(),
  source: z.string().trim().max(120).optional(),
});

export async function GET() {
  const user = await getServerSessionUser();
  if (!user?.id) return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 }));
  if (!(await canConnectToDatabase())) return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Banco indisponível." }, { status: 503 }));
  const record = await prisma.user.findUnique({ where: { id: user.id }, select: { marketingEmailOptIn: true, marketingWhatsappOptIn: true, marketingConsentAt: true, marketingConsentSource: true } });
  if (!record) return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Conta não encontrada." }, { status: 404 }));
  return applyNoStoreHeaders(NextResponse.json({ ok: true, consent: record }));
}

export async function PATCH(request: Request) {
  const user = await getServerSessionUser();
  if (!user?.id) return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 }));
  if (!(await canConnectToDatabase())) return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Banco indisponível." }, { status: 503 }));
  const parsed = consentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Preferências de consentimento inválidas." }, { status: 400 }));
  const consent = await prisma.user.update({
    where: { id: user.id },
    data: {
      marketingEmailOptIn: parsed.data.email,
      marketingWhatsappOptIn: parsed.data.whatsapp,
      marketingConsentAt: new Date(),
      marketingConsentSource: parsed.data.source || "account",
    },
    select: { marketingEmailOptIn: true, marketingWhatsappOptIn: true, marketingConsentAt: true, marketingConsentSource: true },
  });
  return applyNoStoreHeaders(NextResponse.json({ ok: true, consent }));
}
