import { getCertificateView } from "../../../../../src/ny-site/activation-service.js";
import { generateCertificatePdf } from "../../../../../src/ny-site/pdf.js";
import { jsonResponse } from "../../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { token: string } }

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  try {
    const view = await getCertificateView(params.token, { repository: nySiteRepository(env) });
    const status = view.certificate.status;
    if (status === "cancelled" || status === "expired" || status === "replaced") {
      return jsonResponse({ error: "CERTIFICATE_NOT_AVAILABLE" }, 410);
    }

    const fontUrl = new URL("/fonts/PT_Sans-Web-Regular.ttf", request.url);
    const fontResponse = await fetch(fontUrl.toString());
    if (!fontResponse.ok) return jsonResponse({ error: "PDF_FONT_UNAVAILABLE" }, 500);
    const fontBytes = new Uint8Array(await fontResponse.arrayBuffer());
    const activationUrl = new URL(`/ny-site/gift/${encodeURIComponent(params.token)}`, request.url).toString();
    const pdf = await generateCertificatePdf({ view, activationUrl, fontBytes });

    return new Response(pdf.slice().buffer as ArrayBuffer, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="certificate-${view.certificate.code}.pdf"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "PDF_FAILED";
    if (code === "CERTIFICATE_NOT_FOUND" || code === "CERTIFICATE_TOKEN_REQUIRED") {
      return jsonResponse({ error: "CERTIFICATE_NOT_FOUND" }, 404);
    }
    return jsonResponse({ error: "PDF_FAILED" }, 500);
  }
}
