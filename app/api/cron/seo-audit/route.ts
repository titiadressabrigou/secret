import { NextResponse } from "next/server";
import { persistSeoAuditReport, runCommercialSeoAudit } from "@/lib/seo-audit-service";

function isAuthorized(request: Request) {
  const expected = (process.env.CRON_SECRET || "").trim();
  if (!expected) return false;

  const headerToken = request.headers.get("x-cron-secret");
  const authHeader = request.headers.get("authorization");
  return headerToken === expected || authHeader === `Bearer ${expected}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const baseUrl = url.searchParams.get("baseUrl") || undefined;
  const report = await runCommercialSeoAudit(baseUrl);
  const stored = await persistSeoAuditReport(report);

  return NextResponse.json({
    ok: true,
    stored,
    report,
  });
}
