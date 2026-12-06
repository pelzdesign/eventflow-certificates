import { demoConfigurationReady, getDemoSession, jsonResponse, sameOrigin } from "../../../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../../../_shared.js";
import type { ProjectStatus } from "../../../../../../src/ny-site/domain.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { id: string } }

const STATUSES = new Set<ProjectStatus>(["queued", "brief", "in_progress", "delivered", "case_pending", "case_published", "cancelled"]);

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
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return jsonResponse({ error: "INVALID_SCHEDULE_BODY" }, 400);
  }
  const record = body as Record<string, unknown>;
  const status = record.status;
  if (status !== undefined && (typeof status !== "string" || !STATUSES.has(status as ProjectStatus))) {
    return jsonResponse({ error: "INVALID_PROJECT_STATUS" }, 400);
  }
  const queuePosition = record.queuePosition;
  if (queuePosition !== undefined && (typeof queuePosition !== "number" || !Number.isInteger(queuePosition) || queuePosition < 0)) {
    return jsonResponse({ error: "INVALID_QUEUE_POSITION" }, 400);
  }
  const startWindowStart = parseOptionalDate(record.startWindowStart);
  const startWindowEnd = parseOptionalDate(record.startWindowEnd);
  if (startWindowStart === undefined || startWindowEnd === undefined) {
    return jsonResponse({ error: "INVALID_START_WINDOW" }, 400);
  }
  if (startWindowStart && startWindowEnd && startWindowStart > startWindowEnd) {
    return jsonResponse({ error: "INVALID_START_WINDOW" }, 400);
  }
  if (status === undefined && queuePosition === undefined && !startWindowStart && !startWindowEnd) {
    return jsonResponse({ error: "EMPTY_SCHEDULE" }, 400);
  }

  try {
    const project = await nySiteRepository(env).updateProjectSchedule({
      projectId: params.id,
      organizationId: session.organizationId,
      actorId: session.userId,
      ...(status === undefined ? {} : { status: status as ProjectStatus }),
      ...(queuePosition === undefined ? {} : { queuePosition }),
      ...(startWindowStart === undefined ? {} : { startWindowStart }),
      ...(startWindowEnd === undefined ? {} : { startWindowEnd }),
      updatedAt: new Date().toISOString(),
    });
    return jsonResponse({ project });
  } catch (error) {
    const code = error instanceof Error ? error.message : "SCHEDULE_FAILED";
    if (code === "PROJECT_NOT_FOUND") return jsonResponse({ error: code }, 404);
    return jsonResponse({ error: "SCHEDULE_FAILED" }, 500);
  }
}

function parseOptionalDate(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}
