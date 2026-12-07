import { createBaseOrder, isPackageCode } from "../../../../src/ny-site/order-service.js";
import type { CreateBaseOrderInput } from "../../../../src/ny-site/domain.js";
import { jsonResponse, sameOrigin } from "../../_shared.js";
import { currentOfferVersion, nySiteOrganization, nySiteRepository, nySiteRuntime, type NySiteEnv } from "../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv }

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  const organizationId = nySiteOrganization(env);
  if (!organizationId) return jsonResponse({ error: "NY_SITE_NOT_CONFIGURED" }, 503);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 8_000) return jsonResponse({ error: "REQUEST_TOO_LARGE" }, 413);
    body = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: "INVALID_JSON" }, 400);
  }
  if (!isRecord(body)) return jsonResponse({ error: "INVALID_ORDER_BODY" }, 400);
  if (!isPackageCode(body.packageCode)) return jsonResponse({ error: "INVALID_PACKAGE_CODE" }, 400);

  try {
    const isSelfGift = body.isSelfGift === true;
    const input: CreateBaseOrderInput = {
      organizationId,
      buyerName: stringField(body, "buyerName"),
      buyerEmail: stringField(body, "buyerEmail"),
      isSelfGift,
      packageCode: body.packageCode,
      termsVersion: currentOfferVersion(),
    };
    if (!isSelfGift) input.recipientName = stringField(body, "recipientName");
    const greeting = optionalString(body, "greeting");
    if (greeting !== undefined) input.greeting = greeting;
    const selfNote = optionalString(body, "selfNote");
    if (selfNote !== undefined) input.selfNote = selfNote;
    const source = optionalString(body, "source");
    if (source !== undefined) input.source = source;
    const remindAt = optionalString(body, "remindAt");
    if (remindAt !== undefined) input.remindAt = remindAt;

    const order = await createBaseOrder(input, {
      repository: nySiteRepository(env),
      runtime: nySiteRuntime(),
    });
    return jsonResponse({
      order: {
        id: order.id,
        status: order.status,
        packageCode: order.packageCode,
        packageValueMinor: order.packageValueMinor,
        amountMinor: order.amountMinor,
        currency: order.currency,
        recipientName: order.recipientName,
        isSelfGift: order.isSelfGift,
        createdAt: order.createdAt,
      },
      payment: { status: "not_configured" },
    }, 201);
  } catch (error) {
    const code = error instanceof Error ? error.message : "ORDER_CREATE_FAILED";
    if (code.endsWith("_REQUIRED") || code.startsWith("INVALID_") || code.endsWith("_TOO_LONG")) {
      return jsonResponse({ error: code }, 400);
    }
    return jsonResponse({ error: "ORDER_CREATE_FAILED" }, 500);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringField(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value : "";
}

function optionalString(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") throw new Error("INVALID_" + key.toUpperCase());
  return value;
}
