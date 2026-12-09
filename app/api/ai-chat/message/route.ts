import { routeAiChatMessage } from "@/src/lib/ai-chat/router";
import { buildLeadFromMessage } from "@/src/lib/ai-chat/lead-capture";
import { platformJson } from "@/src/lib/platform/http/response";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await request.json().catch(() => ({}))
    : Object.fromEntries((await request.formData().catch(() => new FormData())).entries());
  const message = body.message || body.content || "";
  const response = await routeAiChatMessage(message);
  if (await canConnectToDatabase()) {
    await prisma.aiRun.create({
      data: {
        provider: "local-fallback",
        model: process.env.AI_PRIMARY_MODEL || "mdh-01-fallback",
        promptVersion: "mdh-01-v1",
        status: response.ok ? "COMPLETED" : "FAILED",
        response: response as unknown as Prisma.InputJsonValue,
      },
    }).catch(() => null);
  }
  return platformJson({ ...response, lead: buildLeadFromMessage(String(message)) });
}
