import {
  CURRENT_OFFER_VERSION,
  ORDER_CURRENCY,
  PACKAGES,
  type BaseOrder,
  type Certificate,
  type CreateBaseOrderInput,
  type NewBaseOrderRecord,
  type NewCertificateRecord,
  type PackageCode,
} from "./domain.js";
import type { NySiteOrderRepositoryPort, NySiteRuntimePorts } from "../ports/ny-site-order-repository.js";

export interface CreateBaseOrderDependencies {
  repository: NySiteOrderRepositoryPort;
  runtime: NySiteRuntimePorts;
}

export interface IssueCertificateDependencies {
  repository: NySiteOrderRepositoryPort;
  runtime: NySiteRuntimePorts;
}

const MAX_NAME = 60;
const MAX_GREETING = 220;
const MAX_SOURCE = 80;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isPackageCode(value: unknown): value is PackageCode {
  return value === "visit" || value === "landing" || value === "site" || value === "catalog";
}

export async function createBaseOrder(
  input: CreateBaseOrderInput,
  dependencies: CreateBaseOrderDependencies,
): Promise<BaseOrder> {
  const organizationId = requireText(input.organizationId, "ORGANIZATION_REQUIRED", 120);
  const buyerName = requireText(input.buyerName, "BUYER_NAME_REQUIRED", MAX_NAME);
  const isSelfGift = input.isSelfGift === true;
  const recipientName = isSelfGift
    ? buyerName
    : requireText(input.recipientName ?? "", "RECIPIENT_NAME_REQUIRED", MAX_NAME);
  const buyerEmail = requireEmail(input.buyerEmail);
  if (!isPackageCode(input.packageCode)) throw new Error("INVALID_PACKAGE_CODE");
  const packageDefinition = PACKAGES[input.packageCode];

  const now = dependencies.runtime.now();
  const nowIso = now.toISOString();
  const record: NewBaseOrderRecord = {
    organizationId,
    kind: "base",
    payerType: "buyer",
    buyerName,
    buyerEmail,
    recipientName,
    isSelfGift,
    packageCode: packageDefinition.code,
    packageValueMinor: packageDefinition.valueMinor,
    amountMinor: packageDefinition.buyerAmountMinor,
    currency: ORDER_CURRENCY,
    termsVersion: input.termsVersion?.trim() || CURRENT_OFFER_VERSION,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (!isSelfGift) {
    const greeting = optionalText(input.greeting, MAX_GREETING, "GREETING_TOO_LONG");
    if (greeting) record.greeting = greeting;
  }
  if (isSelfGift) {
    const selfNote = optionalText(input.selfNote, MAX_GREETING, "SELF_NOTE_TOO_LONG");
    if (selfNote) record.selfNote = selfNote;
  }
  const source = optionalText(input.source, MAX_SOURCE, "SOURCE_TOO_LONG");
  if (source) record.source = source;
  if (!isSelfGift) {
    const remindAt = optionalIsoDate(input.remindAt, "INVALID_REMIND_AT");
    if (remindAt) record.remindAt = remindAt;
  }

  return dependencies.repository.createBaseOrder(record);
}

export async function markOrderPaid(
  orderId: string,
  dependencies: Pick<CreateBaseOrderDependencies, "repository" | "runtime">,
): Promise<BaseOrder> {
  const id = requireText(orderId, "ORDER_ID_REQUIRED", 120);
  const order = await dependencies.repository.findOrderById(id);
  if (!order) throw new Error("ORDER_NOT_FOUND");
  if (order.status === "paid" || order.status === "issued") return order;
  if (order.status !== "awaiting_payment") throw new Error("ORDER_NOT_PAYABLE");
  return dependencies.repository.markOrderPaid(id, dependencies.runtime.now().toISOString());
}

export async function issueCertificateForPaidOrder(
  orderId: string,
  dependencies: IssueCertificateDependencies,
): Promise<Certificate> {
  const id = requireText(orderId, "ORDER_ID_REQUIRED", 120);
  const existing = await dependencies.repository.findCertificateByOrderId(id);
  if (existing) return existing;

  const order = await dependencies.repository.findOrderById(id);
  if (!order) throw new Error("ORDER_NOT_FOUND");
  if (order.status !== "paid" && order.status !== "issued") throw new Error("ORDER_NOT_PAID");

  const now = dependencies.runtime.now();
  const expiresAt = new Date(now);
  expiresAt.setUTCFullYear(expiresAt.getUTCFullYear() + 1);
  const activationDeadline = new Date(now);
  activationDeadline.setUTCDate(activationDeadline.getUTCDate() + 90);

  const record: NewCertificateRecord = {
    orderId: order.id,
    publicToken: dependencies.runtime.newPublicToken(),
    code: dependencies.runtime.newCertificateCode(),
    packageCode: order.packageCode,
    packageValueMinor: order.packageValueMinor,
    recipientName: order.recipientName,
    isSelfGift: order.isSelfGift,
    issuedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    activationDeadline: activationDeadline.toISOString(),
    offerVersion: order.termsVersion || CURRENT_OFFER_VERSION,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  return dependencies.repository.createCertificateForPaidOrder(record);
}

function requireText(value: string, errorCode: string, maxLength: number): string {
  if (typeof value !== "string") throw new Error(errorCode);
  const text = value.trim();
  if (!text || text.length > maxLength) throw new Error(errorCode);
  return text;
}

function optionalText(value: string | undefined, maxLength: number, errorCode: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw new Error(errorCode);
  const text = value.trim();
  if (!text) return undefined;
  if (text.length > maxLength) throw new Error(errorCode);
  return text;
}

function requireEmail(value: string): string {
  const email = requireText(value, "BUYER_EMAIL_REQUIRED", 254);
  if (!EMAIL.test(email)) throw new Error("INVALID_BUYER_EMAIL");
  return email;
}

function optionalIsoDate(value: string | undefined, errorCode: string): string | undefined {
  if (value === undefined) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(errorCode);
  return date.toISOString();
}
