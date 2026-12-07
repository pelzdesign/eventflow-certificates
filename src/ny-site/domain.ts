export const PACKAGE_CODES = ["visit", "landing", "site", "catalog"] as const;
export type PackageCode = (typeof PACKAGE_CODES)[number];

export interface PackageDefinition {
  code: PackageCode;
  title: string;
  buyerAmountMinor: number;
  valueMinor: number;
}

/** Server-owned price list. The client never supplies amounts. */
export const PACKAGES: Record<PackageCode, PackageDefinition> = {
  visit: { code: "visit", title: "Визитка", buyerAmountMinor: 1_500_000, valueMinor: 3_000_000 },
  landing: { code: "landing", title: "Лендинг", buyerAmountMinor: 2_500_000, valueMinor: 5_000_000 },
  site: { code: "site", title: "Сайт", buyerAmountMinor: 5_000_000, valueMinor: 10_000_000 },
  catalog: { code: "catalog", title: "Каталог + бот", buyerAmountMinor: 7_500_000, valueMinor: 15_000_000 },
};

export const CURRENT_OFFER_VERSION = "offer-v1";
export const ORDER_CURRENCY = "RUB";

export type OrderKind = "base" | "level_upgrade" | "addon";
export type PayerType = "buyer" | "recipient";
export type OrderStatus = "draft" | "awaiting_payment" | "paid" | "issued" | "cancelled" | "refunded";
export type CertificateStatus = "issued" | "viewed" | "channel_clicked" | "activated" | "expired" | "cancelled" | "replaced";
export type CaseConsent = "unknown" | "open" | "anonymous" | "refused";
export type Channel = "vk" | "telegram" | "max" | "email";

export interface BaseOrder {
  id: string;
  organizationId: string;
  kind: "base";
  payerType: "buyer";
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  greeting?: string;
  isSelfGift: boolean;
  selfNote?: string;
  packageCode: PackageCode;
  packageValueMinor: number;
  amountMinor: number;
  currency: "RUB";
  status: OrderStatus;
  source?: string;
  termsVersion: string;
  remindAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewBaseOrderRecord extends Omit<BaseOrder, "id" | "status"> {}

export interface CreateBaseOrderInput {
  organizationId: string;
  buyerName: string;
  buyerEmail: string;
  recipientName?: string;
  greeting?: string;
  isSelfGift?: boolean;
  selfNote?: string;
  packageCode: PackageCode;
  source?: string;
  remindAt?: string;
  termsVersion?: string;
}

export interface Certificate {
  id: string;
  orderId: string;
  publicToken: string;
  code: string;
  packageCode: PackageCode;
  packageValueMinor: number;
  recipientName: string;
  status: CertificateStatus;
  caseConsent: CaseConsent;
  channel?: Channel;
  issuedAt: string;
  expiresAt: string;
  activationDeadline: string;
  viewedAt?: string;
  channelClickedAt?: string;
  activatedAt?: string;
  caseConsentAt?: string;
  termsAcceptedAt?: string;
  offerVersion?: string;
  pdfKey?: string;
  pdfTemplateVersion?: string;
  pdfStatus: "pending" | "ready" | "failed";
  pdfGeneratedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectType = "visit" | "landing" | "site" | "catalog" | "other";
export type MaterialsStatus = "yes" | "no" | "progress";
export type ProjectStatus = "queued" | "brief" | "in_progress" | "delivered" | "case_pending" | "case_published" | "cancelled";

export interface Project {
  id: string;
  certificateId: string;
  organizationId: string;
  status: ProjectStatus;
  effectivePackageCode: PackageCode;
  projectType?: ProjectType;
  materialsStatus?: MaterialsStatus;
  taskDescription?: string;
  queuePosition: number;
  startWindowStart?: string;
  startWindowEnd?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateView {
  certificate: Certificate;
  organizationId: string;
  greeting?: string;
  buyerName: string;
  isSelfGift: boolean;
  selfNote?: string;
  project?: Project;
}

export interface ActivationInput {
  projectType: ProjectType;
  materialsStatus: MaterialsStatus;
  taskDescription: string;
  caseConsent: Exclude<CaseConsent, "unknown">;
  channel: Channel;
}

export interface ActivationResult {
  certificate: Certificate;
  project: Project;
}

export interface AdminOrder {
  id: string;
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  packageCode: PackageCode;
  amountMinor: number;
  packageValueMinor: number;
  status: OrderStatus;
  createdAt: string;
  certificateCode?: string;
  certificateStatus?: CertificateStatus;
  publicToken?: string;
}

export interface AdminProject {
  id: string;
  certificateCode: string;
  recipientName: string;
  packageCode: PackageCode;
  projectType?: ProjectType;
  materialsStatus?: MaterialsStatus;
  taskDescription?: string;
  status: ProjectStatus;
  queuePosition: number;
  startWindowStart?: string;
  startWindowEnd?: string;
  createdAt: string;
}

export type ReminderKind = "buyer_day_3" | "buyer_day_10" | "buyer_day_30";
export type ReminderStatus = "pending" | "sent" | "skipped" | "failed";

export type CaseStatus = "draft" | "pending_approval" | "approved" | "published" | "declined";

export interface AdminCase {
  id: string;
  projectId: string;
  certificateCode: string;
  recipientName: string;
  type: "open" | "anonymous";
  status: CaseStatus;
  title?: string;
  summary?: string;
  publishedUrl?: string;
  createdAt: string;
}

export interface AdminReminder {
  id: string;
  orderId: string;
  kind: ReminderKind;
  scheduledAt: string;
  sentAt?: string;
  status: ReminderStatus;
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  packageCode: PackageCode;
  certificateCode?: string;
  publicToken?: string;
  certificateStatus?: CertificateStatus;
}

export interface NewCertificateRecord {
  orderId: string;
  publicToken: string;
  code: string;
  packageCode: PackageCode;
  packageValueMinor: number;
  recipientName: string;
  isSelfGift: boolean;
  issuedAt: string;
  expiresAt: string;
  activationDeadline: string;
  offerVersion: string;
  createdAt: string;
  updatedAt: string;
}
