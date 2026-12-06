import type {
  BaseOrder,
  Certificate,
  CertificateStatus,
  CaseConsent,
  Channel,
  NewBaseOrderRecord,
  NewCertificateRecord,
  PackageCode,
} from "../../ny-site/domain.js";
import type { NySiteOrderRepositoryPort } from "../../ports/ny-site-order-repository.js";

interface D1Result<T> { results?: T[]; success: boolean; meta?: { changes?: number } }
interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<unknown>>;
}
export interface NySiteD1DatabasePort {
  prepare(query: string): D1Statement;
  batch?<T = unknown>(statements: D1Statement[]): Promise<Array<D1Result<T>>>;
}

interface OrderRow {
  id: string;
  organization_id: string;
  base_order_id: string | null;
  kind: string;
  payer_type: string;
  buyer_name: string;
  buyer_email: string;
  recipient_name: string | null;
  greeting: string | null;
  package_code: string | null;
  package_value_minor: number;
  amount_minor: number;
  currency: string;
  status: string;
  source: string | null;
  terms_version: string;
  remind_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CertificateRow {
  id: string;
  order_id: string;
  public_token: string;
  code: string;
  package_code: string;
  package_value_minor: number;
  recipient_name: string;
  status: string;
  case_consent: string;
  channel: string | null;
  issued_at: string;
  expires_at: string;
  activation_deadline: string;
  viewed_at: string | null;
  channel_clicked_at: string | null;
  activated_at: string | null;
  case_consent_at: string | null;
  terms_accepted_at: string | null;
  offer_version: string | null;
  pdf_key: string | null;
  pdf_template_version: string | null;
  pdf_status: string;
  pdf_generated_at: string | null;
  created_at: string;
  updated_at: string;
}

export class D1NySiteOrderRepository implements NySiteOrderRepositoryPort {
  constructor(private readonly database: NySiteD1DatabasePort) {}

  async createBaseOrder(input: NewBaseOrderRecord): Promise<BaseOrder> {
    const orderId = crypto.randomUUID();
    const orderStatement = this.database.prepare(`
      INSERT INTO ny_site_orders (
        id, organization_id, kind, payer_type, buyer_name, buyer_email,
        recipient_name, greeting, package_code, package_value_minor,
        amount_minor, currency, status, source, terms_version, remind_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      orderId,
      input.organizationId,
      input.kind,
      input.payerType,
      input.buyerName,
      input.buyerEmail,
      input.recipientName,
      input.greeting ?? null,
      input.packageCode,
      input.packageValueMinor,
      input.amountMinor,
      input.currency,
      "awaiting_payment",
      input.source ?? null,
      input.termsVersion,
      input.remindAt ?? null,
      input.createdAt,
      input.updatedAt,
    );
    const itemStatement = this.database.prepare(`
      INSERT INTO ny_site_order_items (id, order_id, code, title, kind, quantity, amount_minor)
      VALUES (?, ?, ?, ?, 'package', 1, ?)
    `).bind(
      crypto.randomUUID(),
      orderId,
      input.packageCode,
      input.packageCode,
      input.amountMinor,
    );

    await this.runTogether([orderStatement, itemStatement]);
    return {
      id: orderId,
      organizationId: input.organizationId,
      kind: "base",
      payerType: "buyer",
      buyerName: input.buyerName,
      buyerEmail: input.buyerEmail,
      recipientName: input.recipientName,
      ...(input.greeting === undefined ? {} : { greeting: input.greeting }),
      packageCode: input.packageCode,
      packageValueMinor: input.packageValueMinor,
      amountMinor: input.amountMinor,
      currency: "RUB",
      status: "awaiting_payment",
      ...(input.source === undefined ? {} : { source: input.source }),
      termsVersion: input.termsVersion,
      ...(input.remindAt === undefined ? {} : { remindAt: input.remindAt }),
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
    };
  }

  async findOrderById(id: string): Promise<BaseOrder | null> {
    const row = await this.database.prepare("SELECT * FROM ny_site_orders WHERE id = ? LIMIT 1")
      .bind(id)
      .first<OrderRow>();
    return row ? mapOrder(row) : null;
  }

  async markOrderPaid(id: string, paidAt: string): Promise<BaseOrder> {
    const result = await this.database.prepare(
      "UPDATE ny_site_orders SET status = 'paid', updated_at = ? WHERE id = ? AND status = 'awaiting_payment'",
    ).bind(paidAt, id).run();
    if ((result.meta?.changes ?? 0) === 0) throw new Error("ORDER_NOT_PAYABLE");
    const order = await this.findOrderById(id);
    if (!order) throw new Error("ORDER_NOT_FOUND");
    return order;
  }

  async findCertificateByOrderId(orderId: string): Promise<Certificate | null> {
    const row = await this.database.prepare("SELECT * FROM ny_site_certificates WHERE order_id = ? LIMIT 1")
      .bind(orderId)
      .first<CertificateRow>();
    return row ? mapCertificate(row) : null;
  }

  async createCertificateForPaidOrder(input: NewCertificateRecord): Promise<Certificate> {
    const certificateId = crypto.randomUUID();
    const insert = this.database.prepare(`
      INSERT INTO ny_site_certificates (
        id, order_id, public_token, code, package_code, package_value_minor,
        recipient_name, status, case_consent, issued_at, expires_at,
        activation_deadline, offer_version, pdf_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'issued', 'unknown', ?, ?, ?, ?, 'pending', ?, ?)
    `).bind(
      certificateId,
      input.orderId,
      input.publicToken,
      input.code,
      input.packageCode,
      input.packageValueMinor,
      input.recipientName,
      input.issuedAt,
      input.expiresAt,
      input.activationDeadline,
      input.offerVersion,
      input.createdAt,
      input.updatedAt,
    );
    const update = this.database.prepare(
      "UPDATE ny_site_orders SET status = 'issued', updated_at = ? WHERE id = ? AND status = 'paid'",
    ).bind(input.updatedAt, input.orderId);

    const results = await this.runTogether([insert, update]);
    const updateResult = results[1];
    if (updateResult && (updateResult.meta?.changes ?? 0) === 0) {
      throw new Error("ORDER_NOT_PAID");
    }

    return {
      id: certificateId,
      orderId: input.orderId,
      publicToken: input.publicToken,
      code: input.code,
      packageCode: input.packageCode,
      packageValueMinor: input.packageValueMinor,
      recipientName: input.recipientName,
      status: "issued",
      caseConsent: "unknown",
      issuedAt: input.issuedAt,
      expiresAt: input.expiresAt,
      activationDeadline: input.activationDeadline,
      offerVersion: input.offerVersion,
      pdfStatus: "pending",
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
    };
  }

  private async runTogether(statements: D1Statement[]): Promise<Array<D1Result<unknown>>> {
    if (this.database.batch) return this.database.batch(statements);
    const results: Array<D1Result<unknown>> = [];
    for (const statement of statements) results.push(await statement.run());
    return results;
  }
}

function mapOrder(row: OrderRow): BaseOrder {
  if (row.kind !== "base" || row.payer_type !== "buyer") throw new Error("UNSUPPORTED_ORDER_SHAPE");
  if (!row.package_code) throw new Error("UNSUPPORTED_ORDER_SHAPE");
  if (!row.recipient_name) throw new Error("UNSUPPORTED_ORDER_SHAPE");
  return {
    id: row.id,
    organizationId: row.organization_id,
    kind: "base",
    payerType: "buyer",
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    recipientName: row.recipient_name,
    ...(row.greeting === null ? {} : { greeting: row.greeting }),
    packageCode: row.package_code as PackageCode,
    packageValueMinor: row.package_value_minor,
    amountMinor: row.amount_minor,
    currency: "RUB",
    status: row.status as BaseOrder["status"],
    ...(row.source === null ? {} : { source: row.source }),
    termsVersion: row.terms_version,
    ...(row.remind_at === null ? {} : { remindAt: row.remind_at }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCertificate(row: CertificateRow): Certificate {
  return {
    id: row.id,
    orderId: row.order_id,
    publicToken: row.public_token,
    code: row.code,
    packageCode: row.package_code as PackageCode,
    packageValueMinor: row.package_value_minor,
    recipientName: row.recipient_name,
    status: row.status as CertificateStatus,
    caseConsent: row.case_consent as CaseConsent,
    ...(row.channel === null ? {} : { channel: row.channel as Channel }),
    issuedAt: row.issued_at,
    expiresAt: row.expires_at,
    activationDeadline: row.activation_deadline,
    ...(row.viewed_at === null ? {} : { viewedAt: row.viewed_at }),
    ...(row.channel_clicked_at === null ? {} : { channelClickedAt: row.channel_clicked_at }),
    ...(row.activated_at === null ? {} : { activatedAt: row.activated_at }),
    ...(row.case_consent_at === null ? {} : { caseConsentAt: row.case_consent_at }),
    ...(row.terms_accepted_at === null ? {} : { termsAcceptedAt: row.terms_accepted_at }),
    ...(row.offer_version === null ? {} : { offerVersion: row.offer_version }),
    ...(row.pdf_key === null ? {} : { pdfKey: row.pdf_key }),
    ...(row.pdf_template_version === null ? {} : { pdfTemplateVersion: row.pdf_template_version }),
    pdfStatus: row.pdf_status as Certificate["pdfStatus"],
    ...(row.pdf_generated_at === null ? {} : { pdfGeneratedAt: row.pdf_generated_at }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
