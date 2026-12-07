import { getCertificateView } from "../../../../src/ny-site/activation-service.js";
import { jsonResponse } from "../../_shared.js";
import { nySiteRepository, type NySiteEnv } from "../_shared.js";

interface PagesContext { request: Request; env: NySiteEnv; params: { token: string } }

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { env, params } = context;
  try {
    const view = await getCertificateView(params.token, { repository: nySiteRepository(env) });
    const certificate = view.certificate;
    return jsonResponse({
      certificate: {
        code: certificate.code,
        packageCode: certificate.packageCode,
        packageValueMinor: certificate.packageValueMinor,
        recipientName: certificate.recipientName,
        isSelfGift: view.isSelfGift,
        status: certificate.status,
        caseConsent: certificate.caseConsent,
        channel: certificate.channel ?? null,
        issuedAt: certificate.issuedAt,
        expiresAt: certificate.expiresAt,
        activationDeadline: certificate.activationDeadline,
        pdfStatus: certificate.pdfStatus,
      },
      greeting: view.greeting ?? null,
      buyerName: view.buyerName,
      isSelfGift: view.isSelfGift,
      selfNote: view.selfNote ?? null,
      project: view.project ? {
        status: view.project.status,
        effectivePackageCode: view.project.effectivePackageCode,
        projectType: view.project.projectType ?? null,
        materialsStatus: view.project.materialsStatus ?? null,
      } : null,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "CERTIFICATE_LOAD_FAILED";
    if (code === "CERTIFICATE_NOT_FOUND" || code === "CERTIFICATE_TOKEN_REQUIRED") {
      return jsonResponse({ error: "CERTIFICATE_NOT_FOUND" }, 404);
    }
    return jsonResponse({ error: "CERTIFICATE_LOAD_FAILED" }, 500);
  }
}
