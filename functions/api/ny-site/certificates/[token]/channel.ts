import { recordChannelClick } from "../../../../../src/ny-site/activation-service.js";
import { jsonResponse, sameOrigin } from "../../../_shared.js";
import { nySiteRepository, nySiteRuntime, type NySiteEnv } from "../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { token: string } }

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 2_000) return jsonResponse({ error: "REQUEST_TOO_LARGE" }, 413);
    body = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: "INVALID_JSON" }, 400);
  }
  const channel = typeof body === "object" && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>).channel
    : null;
  if (typeof channel !== "string") return jsonResponse({ error: "INVALID_CHANNEL" }, 400);

  try {
    const certificate = await recordChannelClick(params.token, channel, {
      repository: nySiteRepository(env),
      runtime: nySiteRuntime(),
    });
    if (!certificate) return jsonResponse({ error: "CERTIFICATE_NOT_FOUND" }, 404);
    return jsonResponse({ status: certificate.status, channel: certificate.channel ?? channel });
  } catch (error) {
    const code = error instanceof Error ? error.message : "CHANNEL_RECORD_FAILED";
    if (code === "INVALID_CHANNEL") return jsonResponse({ error: code }, 400);
    if (code === "CERTIFICATE_TOKEN_REQUIRED") return jsonResponse({ error: "CERTIFICATE_NOT_FOUND" }, 404);
    return jsonResponse({ error: "CHANNEL_RECORD_FAILED" }, 500);
  }
}
