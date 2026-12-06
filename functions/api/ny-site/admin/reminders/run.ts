import { sendBuyerReminder } from "../../../../../src/ny-site/email.js";
import { demoConfigurationReady, getDemoSession, jsonResponse, sameOrigin } from "../../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv }

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!sameOrigin(request)) return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!demoConfigurationReady(env)) return jsonResponse({ error: "DEMO_NOT_CONFIGURED" }, 503);
  const session = await getDemoSession(request, env);
  if (!session) return jsonResponse({ error: "AUTHENTICATION_REQUIRED" }, 401);
  if (!env.RESEND_API_KEY || !env.NY_SITE_FROM_EMAIL) return jsonResponse({ error: "EMAIL_NOT_CONFIGURED" }, 503);

  const repository = nySiteRepository(env);
  const now = Date.now();
  const baseUrl = (env.NY_SITE_PUBLIC_URL?.trim() || new URL(request.url).origin).replace(/\/+$/, "");
  let sent = 0;
  let failed = 0;

  try {
    const reminders = await repository.listAdminReminders(session.organizationId, 200);
    for (const reminder of reminders) {
      if (reminder.status !== "pending" || Date.parse(reminder.scheduledAt) > now || !reminder.publicToken) continue;
      try {
        await sendBuyerReminder({
          to: reminder.buyerEmail,
          buyerName: reminder.buyerName,
          recipientName: reminder.recipientName,
          packageCode: reminder.packageCode,
          activationUrl: `${baseUrl}/ny-site/gift/${encodeURIComponent(reminder.publicToken)}`,
        }, { RESEND_API_KEY: env.RESEND_API_KEY, NY_SITE_FROM_EMAIL: env.NY_SITE_FROM_EMAIL });
        await repository.markReminderSent({
          reminderId: reminder.id,
          organizationId: session.organizationId,
          status: "sent",
          sentAt: new Date().toISOString(),
        });
        sent += 1;
      } catch {
        await repository.markReminderSent({
          reminderId: reminder.id,
          organizationId: session.organizationId,
          status: "failed",
          sentAt: new Date().toISOString(),
        }).catch(() => {});
        failed += 1;
      }
    }
    return jsonResponse({ sent, failed });
  } catch {
    return jsonResponse({ error: "REMINDERS_RUN_FAILED" }, 500);
  }
}
