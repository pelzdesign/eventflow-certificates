import { issueCertificateForPaidOrder, markOrderPaid } from "../../../../../src/ny-site/order-service.js";
import { demoConfigurationReady, getDemoSession, jsonResponse, sameOrigin } from "../../../_shared.js";
import { nySiteRepository, nySiteRuntime, type NySiteEnv } from "../../_shared.js";

interface PagesContext {
  request: Request;
  env: NySiteEnv;
  params: { id: string };
}

/**
 * PREVIEW-only payment transition. A real provider webhook replaces this
 * endpoint before launch; it exists so the rest of the flow can be tested
 * without collecting card data.
 */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!demoConfigurationReady(env)) return jsonResponse({ error: "DEMO_NOT_CONFIGURED" }, 503);
  const session = await getDemoSession(request, env);
  if (!session) return jsonResponse({ error: "AUTHENTICATION_REQUIRED" }, 401);
  if (!nySiteConfigurationReady(env)) return jsonResponse({ error: "NY_SITE_NOT_CONFIGURED" }, 503);

  const repository = nySiteRepository(env);
  const order = await repository.findOrderById(params.id);
  if (!order) return jsonResponse({ error: "ORDER_NOT_FOUND" }, 404);
  if (order.organizationId !== session.organizationId) return jsonResponse({ error: "ORGANIZATION_ACCESS_DENIED" }, 403);

  try {
    await markOrderPaid(order.id, { repository, runtime: nySiteRuntime() });
    const certificate = await issueCertificateForPaidOrder(order.id, { repository, runtime: nySiteRuntime() });
    return jsonResponse({
      certificate: {
        id: certificate.id,
        code: certificate.code,
        status: certificate.status,
        packageCode: certificate.packageCode,
        packageValueMinor: certificate.packageValueMinor,
        recipientName: certificate.recipientName,
        issuedAt: certificate.issuedAt,
        expiresAt: certificate.expiresAt,
        activationDeadline: certificate.activationDeadline,
        activationPath: `/ny-site/gift/${certificate.publicToken}`,
      },
    }, 200);
  } catch (error) {
    const code = error instanceof Error ? error.message : "PAYMENT_MARK_FAILED";
    if (code === "ORDER_NOT_PAYABLE" || code === "ORDER_NOT_PAID") return jsonResponse({ error: code }, 409);
    return jsonResponse({ error: "PAYMENT_MARK_FAILED" }, 500);
  }
}

function nySiteConfigurationReady(env: NySiteEnv): boolean {
  return Boolean((env.NY_SITE_ORGANIZATION_ID ?? env.DEMO_ORGANIZATION_ID ?? "").trim());
}
