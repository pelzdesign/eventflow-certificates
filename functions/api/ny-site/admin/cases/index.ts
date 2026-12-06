import { demoConfigurationReady, getDemoSession, jsonResponse, sameOrigin } from "../../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv }

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;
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
  const projectId = stringField(record, "projectId");
  const type = record.type;
  const title = stringField(record, "title");
  const summary = stringField(record, "summary");
  if (!projectId || (type !== "open" && type !== "anonymous") || !title || !summary) {
    return jsonResponse({ error: "INVALID_CASE_BODY" }, 400);
  }
  if (title.length > 160 || summary.length > 2_000) return jsonResponse({ error: "INVALID_CASE_BODY" }, 400);

  const publishedUrl = optionalString(record, "publishedUrl");
  try {
    const created = await nySiteRepository(env).createCase({
      projectId,
      organizationId: session.organizationId,
      actorId: session.userId,
      type,
      title,
      summary,
      ...(publishedUrl === undefined ? {} : { publishedUrl }),
      createdAt: new Date().toISOString(),
    });
    return jsonResponse({ case: created }, 201);
  } catch (error) {
    const code = error instanceof Error ? error.message : "CASE_CREATE_FAILED";
    if (code === "PROJECT_NOT_FOUND") return jsonResponse({ error: code }, 404);
    if (code === "PROJECT_NOT_DELIVERED" || code === "CASE_CONSENT_REQUIRED") return jsonResponse({ error: code }, 409);
    return jsonResponse({ error: "CASE_CREATE_FAILED" }, 500);
  }
}

function stringField(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value.trim() : "";
}

function optionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = stringField(record, key);
  return value || undefined;
}

