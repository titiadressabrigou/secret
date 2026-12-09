import { NextResponse } from "next/server";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { metaConfig, isMetaConfigured } from "@/lib/meta/config";
import { OFFICIAL_WHATSAPP_NUMBER } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Unauthorized" }, { status: user ? 403 : 401 }));
  const credentialsReady = isMetaConfigured() && Boolean(metaConfig.phoneNumberId && metaConfig.wabaId && metaConfig.businessId);
  return applyNoStoreHeaders(NextResponse.json({
    ok: true,
    number: `+${OFFICIAL_WHATSAPP_NUMBER}`,
    status: credentialsReady ? "READY_FOR_META_ELIGIBILITY_CHECK" : "BLOCKED_MISSING_META_CONFIGURATION",
    liveOutboundEnabled: metaConfig.enableWhatsappOutbound && metaConfig.outboundMode === "live",
    checklist: [
      "Confirmar titularidade do número na Meta Business Manager.",
      "Verificar se o WhatsApp Business App atual é elegível para Coexistence.",
      "Executar onboarding em sandbox antes de qualquer migração.",
      "Preservar rollback e não desregistrar o aplicativo atual sem aceite humano.",
    ],
    credentials: { appSecret: Boolean(metaConfig.appSecret), systemUserToken: Boolean(metaConfig.systemUserToken), phoneNumberId: Boolean(metaConfig.phoneNumberId), wabaId: Boolean(metaConfig.wabaId), businessId: Boolean(metaConfig.businessId) },
  }));
}
