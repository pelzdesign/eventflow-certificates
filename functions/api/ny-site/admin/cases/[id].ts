import type { CaseStatus } from "../../../../../src/ny-site/domain.js";
import { demoConfigurationReady, getDemoSession, jsonResponse, sameOrigin } from "../../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { id: string } }
const STATUSES = new Set<CaseStatus>(["draft", "pending_approval", "approved", "published", "declined"]);

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!demoConfigurationReady(env)) return jsonResponse({ error: "DEMO_NOT_CONFIGURED" }, 503);
  const session = await getDemoSession(request, env);
  if (!session) return jsonResponse({ error: "AUTHENTICATION_REQUIRED" }, 401);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 16_000) return jsonResponse({ error: "REQUEST_TOO_LARGE" }, 413);
    body = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: "INVALID_JSON" }, 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return jsonResponse({ error: "INVALID_CASE_BODY" }, 400);
  }
  const record = body as Record<string, unknown>;
  const status = record.status;
  if (typeof status !== "string" || !STATUSES.has(status as CaseStatus)) {
    return jsonResponse({ error: "INVALID_CASE_STATUS" }, 400);
  }
  const publishedUrl = typeof record.publishedUrl === "string" ? record.publishedUrl.trim() : undefined;
  if (publishedUrl && !/^https?:\/\//i.test(publishedUrl)) return jsonResponse({ error: "INVALID_CASE_URL" }, 400);

  try {
    const updated = await nySiteRepository(env).updateCase({
      caseId: params.id,
      organizationId: session.organizationId,
      actorId: session.userId,
      status: status as CaseStatus,
      ...(typeof record.title === "string" ? { title: record.title.trim() } : {}),
      ...(typeof record.summary === "string" ? { summary: record.summary.trim() } : {}),
      ...(publishedUrl === undefined ? {} : { publishedUrl }),
      updatedAt: new Date().toISOString(),
    });
    return jsonResponse({ case: updated });
  } catch (error) {
    const code = error instanceof Error ? error.message : "CASE_UPDATE_FAILED";
    if (code === "CASE_NOT_FOUND") return jsonResponse({ error: code }, 404);
    if (code === "CASE_URL_REQUIRED" || code === "CASE_TRANSITION_NOT_ALLOWED" || code === "CASE_NOT_APPROVED" || code === "CASE_ALREADY_PUBLISHED" || code === "CASE_DECLINED") {
      return jsonResponse({ error: code }, 409);
    }
    return jsonResponse({ error: "CASE_UPDATE_FAILED" }, 500);
  }
}
