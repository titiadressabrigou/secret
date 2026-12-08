import { NextResponse } from "next/server";
import { z } from "zod";
import { applyNoStoreHeaders } from "@/lib/http-cache";
import { isProjectStudioEnabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { getProjectPublicationDecision } from "@/src/lib/project-studio/contracts";

export const dynamic = "force-dynamic";

const validationSchema = z.object({
  licenseStatus: z.enum(["UNKNOWN", "REVIEW_REQUIRED", "VERIFIED", "RESTRICTED", "EXPIRED"]),
  commercialPhysicalUse: z.boolean(),
  commercialDigitalUse: z.boolean(),
  imageUseApproved: z.boolean(),
  hasPrimaryMedia: z.boolean(),
  hasProductionCost: z.boolean(),
  hasDescription: z.boolean(),
  hasManufacturingValidation: z.boolean(),
  isDigitalProduct: z.boolean().optional(),
});

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 }));
  }
  if (!isProjectStudioEnabled()) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, code: "PROJECT_STUDIO_DISABLED" }, { status: 503 }));
  }

  const parsed = validationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return applyNoStoreHeaders(NextResponse.json({ ok: false, code: "PROJECT_VALIDATION_INVALID", errors: parsed.error.flatten() }, { status: 400 }));
  }

  return applyNoStoreHeaders(NextResponse.json({ ok: true, decision: getProjectPublicationDecision(parsed.data) }));
}
