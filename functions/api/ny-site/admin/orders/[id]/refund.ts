import { demoConfigurationReady, getDemoSession, jsonResponse, sameOrigin } from "../../../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { id: string } }

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!demoConfigurationReady(env)) return jsonResponse({ error: "DEMO_NOT_CONFIGURED" }, 503);
  const session = await getDemoSession(request, env);
  if (!session) return jsonResponse({ error: "AUTHENTICATION_REQUIRED" }, 401);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4_000) return jsonResponse({ error: "REQUEST_TOO_LARGE" }, 413);
    body = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: "INVALID_JSON" }, 400);
  }
  const reason = typeof body === "object" && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>).reason
    : undefined;
  if (typeof reason !== "string" || !reason.trim() || reason.trim().length > 300) {
    return jsonResponse({ error: "REFUND_REASON_REQUIRED" }, 400);
  }

  try {
    await nySiteRepository(env).refundOrder({
      orderId: params.id,
      organizationId: session.organizationId,
      actorId: session.userId,
      reason: reason.trim(),
      refundedAt: new Date().toISOString(),
    });
    return jsonResponse({ status: "refunded" });
  } catch (error) {
    const code = error instanceof Error ? error.message : "REFUND_FAILED";
    if (code === "REFUND_NOT_ALLOWED") return jsonResponse({ error: code }, 409);
    return jsonResponse({ error: "REFUND_FAILED" }, 500);
  }
}
