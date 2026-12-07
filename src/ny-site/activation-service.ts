import type {
  ActivationInput,
  ActivationResult,
  Certificate,
  CertificateView,
  Channel,
  Project,
  ProjectType,
  MaterialsStatus,
  CaseConsent,
} from "./domain.js";
import { CURRENT_OFFER_VERSION } from "./domain.js";
import type { NySiteOrderRepositoryPort, NySiteRuntimePorts } from "../ports/ny-site-order-repository.js";

const PROJECT_TYPES = new Set<ProjectType>(["visit", "landing", "site", "catalog", "other"]);
const MATERIALS = new Set<MaterialsStatus>(["yes", "no", "progress"]);
const CASE_CONSENTS = new Set<CaseConsent>(["open", "anonymous", "refused"]);
const CHANNELS = new Set<Channel>(["vk", "telegram", "max", "email"]);
const TASK_DESCRIPTION_MAX = 280;

export interface ActivationDependencies {
  repository: NySiteOrderRepositoryPort;
  runtime: NySiteRuntimePorts;
}

export async function getCertificateView(token: string, dependencies: Pick<ActivationDependencies, "repository">): Promise<CertificateView> {
  const normalized = requireToken(token);
  const view = await dependencies.repository.findCertificateViewByToken(normalized);
  if (!view) throw new Error("CERTIFICATE_NOT_FOUND");
  return view;
}

export async function recordCertificateView(
  token: string,
  dependencies: Pick<ActivationDependencies, "repository" | "runtime">,
): Promise<Certificate | null> {
  const normalized = requireToken(token);
  return dependencies.repository.recordCertificateView(normalized, dependencies.runtime.now().toISOString());
}

export async function recordChannelClick(
  token: string,
  channel: string,
  dependencies: Pick<ActivationDependencies, "repository" | "runtime">,
): Promise<Certificate | null> {
  const normalized = requireToken(token);
  if (!isChannel(channel)) throw new Error("INVALID_CHANNEL");
  return dependencies.repository.recordChannelClick(normalized, channel, dependencies.runtime.now().toISOString());
}

export async function activateCertificate(
  token: string,
  input: ActivationInput,
  dependencies: ActivationDependencies,
): Promise<ActivationResult> {
  const normalized = requireToken(token);
  const view = await dependencies.repository.findCertificateViewByToken(normalized);
  if (!view) throw new Error("CERTIFICATE_NOT_FOUND");

  if (view.certificate.status === "activated") {
    if (view.project) return { certificate: view.certificate, project: view.project };
    throw new Error("CERTIFICATE_ALREADY_ACTIVATED");
  }
  if (view.certificate.status === "cancelled" || view.certificate.status === "replaced") {
    throw new Error("CERTIFICATE_NOT_ACTIVATABLE");
  }
  if (view.certificate.status === "expired") throw new Error("CERTIFICATE_EXPIRED");
  if (Date.parse(view.certificate.expiresAt) <= dependencies.runtime.now().getTime()) {
    throw new Error("CERTIFICATE_EXPIRED");
  }

  if (!PROJECT_TYPES.has(input.projectType)) throw new Error("INVALID_PROJECT_TYPE");
  if (!MATERIALS.has(input.materialsStatus)) throw new Error("INVALID_MATERIALS_STATUS");
  if (!CASE_CONSENTS.has(input.caseConsent)) {
    throw new Error("INVALID_CASE_CONSENT");
  }
  if (!isChannel(input.channel)) throw new Error("INVALID_CHANNEL");

  const taskDescription = typeof input.taskDescription === "string" ? input.taskDescription.trim() : "";
  if (!taskDescription) throw new Error("TASK_DESCRIPTION_REQUIRED");
  if (taskDescription.length > TASK_DESCRIPTION_MAX) throw new Error("TASK_DESCRIPTION_TOO_LONG");

  return dependencies.repository.activateCertificate({
    certificate: view.certificate,
    organizationId: view.organizationId,
    activation: { ...input, taskDescription },
    termsVersion: CURRENT_OFFER_VERSION,
    activatedAt: dependencies.runtime.now().toISOString(),
  });
}

function requireToken(value: string): string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) throw new Error("CERTIFICATE_TOKEN_REQUIRED");
  return value.trim();
}

function isChannel(value: string): value is Channel {
  return CHANNELS.has(value as Channel);
}

export function isActivationInput(value: unknown): value is ActivationInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return PROJECT_TYPES.has(record.projectType as ProjectType)
    && MATERIALS.has(record.materialsStatus as MaterialsStatus)
    && typeof record.taskDescription === "string"
    && record.taskDescription.trim().length > 0
    && record.taskDescription.trim().length <= TASK_DESCRIPTION_MAX
    && CASE_CONSENTS.has(record.caseConsent as CaseConsent)
    && record.caseConsent !== "unknown"
    && CHANNELS.has(record.channel as Channel);
}
