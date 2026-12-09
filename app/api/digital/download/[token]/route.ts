import { NextResponse } from "next/server";
import { resolveDigitalEntitlement, DigitalEntitlementError } from "@/src/lib/digital/entitlements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: Context) {
  const { token } = await context.params;
  try {
    const result = await resolveDigitalEntitlement(token);
    return NextResponse.redirect(result.signedUrl, { status: 302, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof DigitalEntitlementError) return NextResponse.json({ ok: false, code: error.code, error: error.message }, { status: 403 });
    return NextResponse.json({ ok: false, code: "DIGITAL_DOWNLOAD_FAILED" }, { status: 503 });
  }
}
