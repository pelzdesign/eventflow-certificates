import { demoConfigurationReady, getDemoSession, jsonResponse } from "../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv }

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!demoConfigurationReady(env)) return jsonResponse({ error: "DEMO_NOT_CONFIGURED" }, 503);
  const session = await getDemoSession(request, env);
  if (!session) return jsonResponse({ error: "AUTHENTICATION_REQUIRED" }, 401);

  try {
    const repository = nySiteRepository(env);
    const [orders, projects] = await Promise.all([
      repository.listAdminOrders(session.organizationId, 100),
      repository.listAdminProjects(session.organizationId, 100),
    ]);
    return jsonResponse({
      counts: {
        orders: orders.length,
        awaitingPayment: orders.filter((order) => order.status === "awaiting_payment").length,
        issued: orders.filter((order) => order.certificateStatus === "issued" || order.certificateStatus === "viewed" || order.certificateStatus === "channel_clicked").length,
        activated: orders.filter((order) => order.certificateStatus === "activated").length,
        projects: projects.length,
        queued: projects.filter((project) => project.status === "queued").length,
      },
      orders,
      projects,
    });
  } catch {
    return jsonResponse({ error: "OVERVIEW_FAILED" }, 500);
  }
}
