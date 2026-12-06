import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import qrcode from "qrcode-generator";
import { PACKAGES, type CertificateView } from "./domain.js";

export const PDF_TEMPLATE_VERSION = "ny-site-2027-v1";

export interface CertificatePdfInput {
  view: CertificateView;
  activationUrl: string;
  fontBytes: Uint8Array;
}

/** One A4 landscape template. All personal values are drawn into a fresh page. */
export async function generateCertificatePdf(input: CertificatePdfInput): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  document.registerFontkit(fontkit);
  const font = await document.embedFont(input.fontBytes, { subset: true });
  const page = document.addPage([842, 595]);
  const { certificate } = input.view;
  const packageDefinition = PACKAGES[certificate.packageCode];
  const width = page.getWidth();

  page.drawRectangle({ x: 0, y: 0, width, height: page.getHeight(), color: rgb(0.957, 0.937, 0.894) });
  page.drawRectangle({ x: 28, y: 28, width: 786, height: 539, borderColor: rgb(0.086, 0.2, 0.161), borderWidth: 1.5 });
  page.drawRectangle({ x: 38, y: 38, width: 766, height: 519, borderColor: rgb(0.776, 0.635, 0.361), borderWidth: 0.6 });

  centered(page, "ПОДАРОЧНЫЙ СЕРТИФИКАТ", 520, 11, font, rgb(0.604, 0.482, 0.271));
  centered(page, "ПельцДизайн", 488, 22, font, rgb(0.086, 0.2, 0.161));

  centered(page, "Получатель", 446, 9, font, rgb(0.42, 0.4, 0.35));
  centered(page, certificate.recipientName, 402, fitSize(certificate.recipientName, font, 40, 620), font, rgb(0.11, 0.13, 0.1));

  page.drawLine({ start: { x: 340, y: 375 }, end: { x: 502, y: 375 }, thickness: 0.6, color: rgb(0.776, 0.635, 0.361) });

  centered(page, `Пакет «${packageDefinition.title}»`, 340, 20, font, rgb(0.11, 0.13, 0.1));
  centered(page, `${formatMoney(certificate.packageValueMinor)} · дизайн и сборка включены`, 316, 11, font, rgb(0.42, 0.4, 0.35));
  centered(page, "Доплачивать не нужно — сертификат покрывает пакет полностью", 294, 10, font, rgb(0.42, 0.4, 0.35));

  page.drawText(`№ ${certificate.code}`, { x: 62, y: 120, size: 10, font, color: rgb(0.42, 0.4, 0.35) });
  page.drawText(`Действует до ${formatDate(certificate.expiresAt)}`, { x: 62, y: 100, size: 10, font, color: rgb(0.42, 0.4, 0.35) });
  page.drawText(`От: ${input.view.buyerName}`, { x: 62, y: 82, size: 8, font, color: rgb(0.55, 0.52, 0.45) });

  drawQr(page, input.activationUrl, 676, 96, 100);
  const qrCaption = "Наведите камеру";
  const qrCaptionWidth = font.widthOfTextAtSize(qrCaption, 7);
  page.drawText(qrCaption, { x: 676 + (100 - qrCaptionWidth) / 2, y: 78, size: 7, font, color: rgb(0.42, 0.4, 0.35) });

  if (input.view.greeting) {
    const greeting = truncate(input.view.greeting, font, 8.5, 540);
    page.drawText(greeting, { x: 62, y: 240, size: 8.5, font, color: rgb(0.42, 0.4, 0.35), maxWidth: 540 });
  }

  return document.save();
}

function centered(page: PDFPage, text: string, y: number, size: number, font: PDFFont, color: ReturnType<typeof rgb>): void {
  const safe = truncate(text, font, size, 680);
  const width = font.widthOfTextAtSize(safe, size);
  page.drawText(safe, { x: (page.getWidth() - width) / 2, y, size, font, color });
}

function drawQr(page: PDFPage, value: string, x: number, y: number, size: number): void {
  page.drawRectangle({ x: x - 8, y: y - 8, width: size + 16, height: size + 16, color: rgb(1, 1, 1), borderColor: rgb(0.86, 0.82, 0.74), borderWidth: 0.5 });
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const cell = size / count;
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (!qr.isDark(row, column)) continue;
      page.drawRectangle({
        x: x + column * cell,
        y: y + size - (row + 1) * cell,
        width: cell,
        height: cell,
        color: rgb(0.04, 0.08, 0.06),
      });
    }
  }
}

function fitSize(text: string, font: PDFFont, size: number, maxWidth: number): number {
  let current = size;
  while (current > 8 && font.widthOfTextAtSize(text, current) > maxWidth) current -= 1;
  return current;
}

function truncate(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (font.widthOfTextAtSize(clean, size) <= maxWidth) return clean;
  let end = clean.length;
  while (end > 0 && font.widthOfTextAtSize(`${clean.slice(0, end).trim()}…`, size) > maxWidth) end -= 1;
  return `${clean.slice(0, end).trim()}…`;
}

function formatMoney(minor: number): string {
  return `${Math.round(minor / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₽`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
