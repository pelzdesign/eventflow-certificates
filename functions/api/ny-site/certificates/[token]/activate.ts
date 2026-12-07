import { activateCertificate, isActivationInput } from "../../../../../src/ny-site/activation-service.js";
import { jsonResponse, sameOrigin } from "../../../_shared.js";
import { nySiteRepository, nySiteRuntime, type NySiteEnv } from "../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { token: string } }

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 8_000) return jsonResponse({ error: "REQUEST_TOO_LARGE" }, 413);
    body = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: "INVALID_JSON" }, 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return jsonResponse({ error: "INVALID_ACTIVATION_BODY" }, 400);
  }
  const record = body as Record<string, unknown>;
  if (record.termsAccepted !== true) return jsonResponse({ error: "TERMS_NOT_ACCEPTED" }, 400);
  if (!isActivationInput(record)) return jsonResponse({ error: "INVALID_ACTIVATION_BODY" }, 400);

  try {
    const result = await activateCertificate(params.token, record, {
      repository: nySiteRepository(env),
      runtime: nySiteRuntime(),
    });
    return jsonResponse({
      certificate: {
        code: result.certificate.code,
        status: result.certificate.status,
        caseConsent: result.certificate.caseConsent,
        channel: result.certificate.channel ?? null,
        activatedAt: result.certificate.activatedAt ?? null,
      },
      project: {
        id: result.project.id,
        status: result.project.status,
        effectivePackageCode: result.project.effectivePackageCode,
        projectType: result.project.projectType ?? null,
        materialsStatus: result.project.materialsStatus ?? null,
        taskDescription: result.project.taskDescription ?? null,
      },
    }, 200);
  } catch (error) {
    const code = error instanceof Error ? error.message : "ACTIVATION_FAILED";
    if (code === "CERTIFICATE_NOT_FOUND" || code === "CERTIFICATE_TOKEN_REQUIRED") {
      return jsonResponse({ error: "CERTIFICATE_NOT_FOUND" }, 404);
    }
    if (code === "CERTIFICATE_EXPIRED") return jsonResponse({ error: code }, 410);
    if (code === "CERTIFICATE_NOT_ACTIVATABLE" || code === "CERTIFICATE_ALREADY_ACTIVATED") {
      return jsonResponse({ error: code }, 409);
    }
    if (code.startsWith("INVALID_")) return jsonResponse({ error: code }, 400);
    return jsonResponse({ error: "ACTIVATION_FAILED" }, 500);
  }
}
