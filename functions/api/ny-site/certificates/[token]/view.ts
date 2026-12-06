import { recordCertificateView } from "../../../../../src/ny-site/activation-service.js";
import { jsonResponse, sameOrigin } from "../../../_shared.js";
import { nySiteRepository, nySiteRuntime, type NySiteEnv } from "../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { token: string } }

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  try {
    const certificate = await recordCertificateView(params.token, {
      repository: nySiteRepository(env),
      runtime: nySiteRuntime(),
    });
    if (!certificate) return jsonResponse({ error: "CERTIFICATE_NOT_FOUND" }, 404);
    return jsonResponse({ status: certificate.status });
  } catch (error) {
    const code = error instanceof Error ? error.message : "VIEW_RECORD_FAILED";
    if (code === "CERTIFICATE_TOKEN_REQUIRED") return jsonResponse({ error: "CERTIFICATE_NOT_FOUND" }, 404);
    return jsonResponse({ error: "VIEW_RECORD_FAILED" }, 500);
  }
}
