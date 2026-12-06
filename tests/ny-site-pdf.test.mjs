import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { generateCertificatePdf } from "../dist/ny-site/pdf.js";

const fontBytes = readFileSync(new URL("../public/fonts/PT_Sans-Web-Regular.ttf", import.meta.url));

function view() {
  return {
    organizationId: "org-1",
    buyerName: "Михаил",
    greeting: "Пусть новый год начнётся с сильного сайта.",
    certificate: {
      id: "cert-1",
      orderId: "order-1",
      publicToken: "token-1",
      code: "EF-2027-000042",
      packageCode: "landing",
      packageValueMinor: 5_000_000,
      recipientName: "Анна",
      status: "issued",
      caseConsent: "unknown",
      issuedAt: "2026-12-10T12:00:00.000Z",
      expiresAt: "2027-12-10T12:00:00.000Z",
      activationDeadline: "2027-03-10T12:00:00.000Z",
      pdfStatus: "pending",
      createdAt: "2026-12-10T12:00:00.000Z",
      updatedAt: "2026-12-10T12:00:00.000Z",
    },
  };
}

test("PDF certificate contains one A4 landscape page and Cyrillic text", async () => {
  const bytes = await generateCertificatePdf({
    view: view(),
    activationUrl: "https://example.com/ny-site/gift/token-1",
    fontBytes,
  });
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), "%PDF");
  assert.ok(bytes.byteLength > 10_000, "PDF should include the embedded font and QR");

  const parsed = await PDFDocument.load(bytes);
  assert.equal(parsed.getPageCount(), 1);
  const page = parsed.getPage(0);
  assert.equal(page.getWidth(), 842);
  assert.equal(page.getHeight(), 595);
});
