import { D1NySiteOrderRepository, type NySiteD1DatabasePort } from "../../../src/adapters/cloudflare/d1-ny-site-order-repository.js";
import { CURRENT_OFFER_VERSION } from "../../../src/ny-site/domain.js";
import type { NySiteRuntimePorts } from "../../../src/ports/ny-site-order-repository.js";
import type { CertificatesEnv } from "../_shared.js";

export interface NySiteEnv extends CertificatesEnv {
  NY_SITE_ORGANIZATION_ID?: string;
}

export function nySiteOrganization(env: NySiteEnv): string | null {
  const organizationId = (env.NY_SITE_ORGANIZATION_ID ?? env.DEMO_ORGANIZATION_ID ?? "").trim();
  return organizationId || null;
}

export function nySiteRepository(env: NySiteEnv): D1NySiteOrderRepository {
  return new D1NySiteOrderRepository(env.CERTIFICATES_DB as unknown as NySiteD1DatabasePort);
}

export function nySiteRuntime(): NySiteRuntimePorts {
  return {
    newId: () => crypto.randomUUID(),
    newPublicToken: () => crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", ""),
    newCertificateCode: () => `EF-2027-${randomDigits(6)}`,
    now: () => new Date(),
  };
}

export function currentOfferVersion(): string {
  return CURRENT_OFFER_VERSION;
}

function randomDigits(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => String(byte % 10)).join("");
}
