import { PACKAGES, type PackageCode } from "./domain.js";

export interface ReminderEmailConfig {
  RESEND_API_KEY?: string;
  NY_SITE_FROM_EMAIL?: string;
}

export interface BuyerReminderEmail {
  to: string;
  buyerName: string;
  recipientName: string;
  packageCode: PackageCode;
  activationUrl: string;
}

/** Sends a reminder to the buyer only. No recipient contact is stored. */
export async function sendBuyerReminder(input: BuyerReminderEmail, config: ReminderEmailConfig): Promise<void> {
  const apiKey = config.RESEND_API_KEY?.trim();
  const from = config.NY_SITE_FROM_EMAIL?.trim();
  if (!apiKey || !from) throw new Error("EMAIL_NOT_CONFIGURED");

  const packageTitle = PACKAGES[input.packageCode]?.title ?? input.packageCode;
  const subject = "Ваш новогодний подарок ждёт";
  const text = [
    `${input.buyerName}, здравствуйте!`,
    "",
    `Напоминаем: вы подарили сертификат на «${packageTitle}» для ${input.recipientName}.`,
    "Перешлите получателю ссылку на подарок:",
    input.activationUrl,
    "",
    "Если подарок уже отправлен — просто проигнорируйте это письмо.",
    "ПельцДизайн",
  ].join("\n");
  const html = `<p>${escapeHtml(input.buyerName)}, здравствуйте!</p>
<p>Напоминаем: вы подарили сертификат на «${escapeHtml(packageTitle)}» для ${escapeHtml(input.recipientName)}.</p>
<p><a href="${escapeHtml(input.activationUrl)}">Передать подарок получателю</a></p>
<p>Если подарок уже отправлен — просто проигнорируйте это письмо.</p>
<p>ПельцДизайн</p>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject,
      text,
      html,
    }),
  });
  if (!response.ok) throw new Error("EMAIL_SEND_FAILED");
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}
