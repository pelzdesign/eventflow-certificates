import type {
  ActivationInput,
  ActivationResult,
  AdminCase,
  AdminOrder,
  AdminProject,
  AdminReminder,
  BaseOrder,
  CaseStatus,
  Certificate,
  CertificateStatus,
  CertificateView,
  CaseConsent,
  Channel,
  MaterialsStatus,
  NewBaseOrderRecord,
  NewCertificateRecord,
  PackageCode,
  Project,
  ProjectStatus,
  ProjectType,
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
  is_self_gift: number;
  self_note: string | null;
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

interface AdminOrderRow {
  id: string;
  buyer_name: string;
  buyer_email: string;
  recipient_name: string;
  package_code: string;
  package_value_minor: number;
  amount_minor: number;
  status: string;
  created_at: string;
  certificate_code: string | null;
  certificate_status: string | null;
  public_token: string | null;
}

interface AdminCaseRow {
  id: string;
  project_id: string;
  certificate_code: string;
  recipient_name: string;
  type: string;
  status: string;
  title: string | null;
  summary: string | null;
  published_url: string | null;
  created_at: string;
}

interface AdminReminderRow {
  id: string;
  order_id: string;
  kind: string;
  scheduled_at: string;
  sent_at: string | null;
  status: string;
  buyer_name: string;
  buyer_email: string;
  recipient_name: string;
  package_code: string;
  certificate_code: string | null;
  public_token: string | null;
  certificate_status: string | null;
}

interface AdminProjectRow {
  id: string;
  certificate_code: string;
  recipient_name: string;
  package_code: string;
  project_type: string | null;
  materials_status: string | null;
  task_description: string | null;
  status: string;
  queue_position: number;
  start_window_start: string | null;
  start_window_end: string | null;
  created_at: string;
}

interface ProjectRow {
  id: string;
  certificate_id: string;
  organization_id: string;
  status: string;
  effective_package_code: string;
  project_type: string | null;
  materials_status: string | null;
  task_description: string | null;
  queue_position: number;
  start_window_start: string | null;
  start_window_end: string | null;
  created_at: string;
  updated_at: string;
}

interface CertificateViewRow extends CertificateRow {
  greeting: string | null;
  buyer_name: string;
  organization_id: string;
  is_self_gift: number;
  self_note: string | null;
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
        recipient_name, greeting, is_self_gift, self_note, package_code, package_value_minor,
        amount_minor, currency, status, source, terms_version, remind_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      orderId,
      input.organizationId,
      input.kind,
      input.payerType,
      input.buyerName,
      input.buyerEmail,
      input.recipientName,
      input.greeting ?? null,
      input.isSelfGift ? 1 : 0,
      input.selfNote ?? null,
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
      isSelfGift: input.isSelfGift,
      ...(input.selfNote === undefined ? {} : { selfNote: input.selfNote }),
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

    const reminders = input.isSelfGift ? [] : ([3, 10, 30] as const).map((days) => this.reminderStatement(
      input.orderId,
      `buyer_day_${days}` as const,
      addDays(input.issuedAt, days),
    ));
    const results = await this.runTogether([insert, update, ...reminders]);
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

  async findCertificateViewByToken(token: string): Promise<CertificateView | null> {
    const row = await this.database.prepare(`
      SELECT c.*, o.greeting, o.buyer_name, o.organization_id, o.is_self_gift, o.self_note
      FROM ny_site_certificates c
      JOIN ny_site_orders o ON o.id = c.order_id
      WHERE c.public_token = ? LIMIT 1
    `).bind(token).first<CertificateViewRow>();
    if (!row) return null;
    const certificate = mapCertificate(row);
    const project = await this.findProjectByCertificateId(certificate.id);
    return {
      certificate,
      organizationId: row.organization_id,
      buyerName: row.buyer_name,
      isSelfGift: row.is_self_gift === 1,
      ...(row.greeting === null ? {} : { greeting: row.greeting }),
      ...(row.self_note === null ? {} : { selfNote: row.self_note }),
      ...(project === null ? {} : { project }),
    };
  }

  async findProjectByCertificateId(certificateId: string): Promise<Project | null> {
    const row = await this.database.prepare("SELECT * FROM ny_site_projects WHERE certificate_id = ? LIMIT 1")
      .bind(certificateId)
      .first<ProjectRow>();
    return row ? mapProject(row) : null;
  }

  async recordCertificateView(token: string, viewedAt: string): Promise<Certificate | null> {
    const view = await this.findCertificateViewByToken(token);
    if (!view) return null;
    if (view.certificate.status !== "issued") return view.certificate;

    const update = this.database.prepare(`
      UPDATE ny_site_certificates
      SET status = 'viewed', viewed_at = COALESCE(viewed_at, ?), updated_at = ?
      WHERE id = ? AND status = 'issued'
    `).bind(viewedAt, viewedAt, view.certificate.id);
    const event = this.eventStatement(view.certificate.id, view.certificate.orderId, "viewed", null, viewedAt);
    await this.runTogether([update, event]);
    return { ...view.certificate, status: "viewed", viewedAt: view.certificate.viewedAt ?? viewedAt, updatedAt: viewedAt };
  }

  async recordChannelClick(token: string, channel: Channel, clickedAt: string): Promise<Certificate | null> {
    const view = await this.findCertificateViewByToken(token);
    if (!view) return null;
    if (view.certificate.status === "activated" || view.certificate.status === "cancelled" || view.certificate.status === "expired" || view.certificate.status === "replaced") {
      return view.certificate;
    }

    const update = this.database.prepare(`
      UPDATE ny_site_certificates
      SET status = 'channel_clicked', channel = ?, channel_clicked_at = COALESCE(channel_clicked_at, ?), updated_at = ?
      WHERE id = ? AND status IN ('issued', 'viewed', 'channel_clicked')
    `).bind(channel, clickedAt, clickedAt, view.certificate.id);
    const event = this.eventStatement(view.certificate.id, view.certificate.orderId, "channel_clicked", channel, clickedAt);
    await this.runTogether([update, event]);
    return { ...view.certificate, status: "channel_clicked", channel, channelClickedAt: view.certificate.channelClickedAt ?? clickedAt, updatedAt: clickedAt };
  }

  async activateCertificate(input: {
    certificate: Certificate;
    organizationId: string;
    activation: ActivationInput;
    termsVersion: string;
    activatedAt: string;
  }): Promise<ActivationResult> {
    const projectId = crypto.randomUUID();
    const project: Project = {
      id: projectId,
      certificateId: input.certificate.id,
      organizationId: input.organizationId,
      status: "queued",
      effectivePackageCode: input.certificate.packageCode,
      projectType: input.activation.projectType,
      materialsStatus: input.activation.materialsStatus,
      taskDescription: input.activation.taskDescription,
      queuePosition: 0,
      createdAt: input.activatedAt,
      updatedAt: input.activatedAt,
    };

    const update = this.database.prepare(`
      UPDATE ny_site_certificates
      SET status = 'activated', case_consent = ?, channel = ?, activated_at = ?,
          case_consent_at = ?, terms_accepted_at = ?, offer_version = ?, updated_at = ?
      WHERE id = ? AND status IN ('issued', 'viewed', 'channel_clicked')
    `).bind(
      input.activation.caseConsent,
      input.activation.channel,
      input.activatedAt,
      input.activatedAt,
      input.activatedAt,
      input.termsVersion,
      input.activatedAt,
      input.certificate.id,
    );

    const insertProject = this.database.prepare(`
      INSERT INTO ny_site_projects (
        id, certificate_id, organization_id, status, effective_package_code,
        project_type, materials_status, task_description, queue_position, created_at, updated_at
      ) VALUES (?, ?, ?, 'queued', ?, ?, ?, ?, 0, ?, ?)
    `).bind(
      projectId,
      input.certificate.id,
      project.organizationId,
      project.effectivePackageCode,
      input.activation.projectType,
      input.activation.materialsStatus,
      input.activation.taskDescription,
      input.activatedAt,
      input.activatedAt,
    );

    const consentStatements = [
      this.consentStatement(input.certificate.id, "offer", input.termsVersion, input.activatedAt),
    ];
    if (input.activation.caseConsent === "open" || input.activation.caseConsent === "anonymous") {
      consentStatements.push(this.consentStatement(
        input.certificate.id,
        input.activation.caseConsent === "open" ? "case_open" : "case_anonymous",
        input.termsVersion,
        input.activatedAt,
      ));
    }
    const skipReminders = this.database.prepare(
      "UPDATE ny_site_reminders SET status = 'skipped' WHERE order_id = ? AND status = 'pending'",
    ).bind(input.certificate.orderId);
    const event = this.eventStatement(input.certificate.id, input.certificate.orderId, "activated", input.activation.channel, input.activatedAt);
    const results = await this.runTogether([update, insertProject, ...consentStatements, skipReminders, event]);
    if ((results[0]?.meta?.changes ?? 0) === 0) {
      const existing = await this.findProjectByCertificateId(input.certificate.id);
      if (existing) {
        const view = await this.findCertificateViewByToken(input.certificate.publicToken);
        if (view) return { certificate: view.certificate, project: existing };
      }
      throw new Error("CERTIFICATE_NOT_ACTIVATABLE");
    }

    return {
      certificate: {
        ...input.certificate,
        status: "activated",
        caseConsent: input.activation.caseConsent,
        channel: input.activation.channel,
        activatedAt: input.activatedAt,
        caseConsentAt: input.activatedAt,
        termsAcceptedAt: input.activatedAt,
        offerVersion: input.termsVersion,
        updatedAt: input.activatedAt,
      },
      project,
    };
  }

  async listAdminOrders(organizationId: string, limit: number): Promise<AdminOrder[]> {
    const rows = await this.database.prepare(`
      SELECT o.id, o.buyer_name, o.buyer_email, o.recipient_name, o.package_code,
             o.package_value_minor, o.amount_minor, o.status, o.created_at,
             c.code AS certificate_code, c.status AS certificate_status, c.public_token
      FROM ny_site_orders o
      LEFT JOIN ny_site_certificates c ON c.order_id = o.id
      WHERE o.organization_id = ? AND o.kind = 'base'
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT ?
    `).bind(organizationId, Math.min(Math.max(Math.trunc(limit), 1), 200)).all<AdminOrderRow>();

    return (rows.results ?? []).map((row) => ({
      id: row.id,
      buyerName: row.buyer_name,
      buyerEmail: row.buyer_email,
      recipientName: row.recipient_name,
      packageCode: row.package_code as PackageCode,
      amountMinor: row.amount_minor,
      packageValueMinor: row.package_value_minor,
      status: row.status as BaseOrder["status"],
      createdAt: row.created_at,
      ...(row.certificate_code === null ? {} : { certificateCode: row.certificate_code }),
      ...(row.certificate_status === null ? {} : { certificateStatus: row.certificate_status as CertificateStatus }),
      ...(row.public_token === null ? {} : { publicToken: row.public_token }),
    }));
  }

  async listAdminProjects(organizationId: string, limit: number): Promise<AdminProject[]> {
    const rows = await this.database.prepare(`
      SELECT p.id, c.code AS certificate_code, o.recipient_name, c.package_code,
             p.project_type, p.materials_status, p.task_description, p.status, p.queue_position,
             p.start_window_start, p.start_window_end, p.created_at
      FROM ny_site_projects p
      JOIN ny_site_certificates c ON c.id = p.certificate_id
      JOIN ny_site_orders o ON o.id = c.order_id
      WHERE p.organization_id = ?
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT ?
    `).bind(organizationId, Math.min(Math.max(Math.trunc(limit), 1), 200)).all<AdminProjectRow>();

    return (rows.results ?? []).map(mapAdminProject);
  }

  async refundOrder(input: {
    orderId: string;
    organizationId: string;
    actorId: string;
    reason: string;
    refundedAt: string;
  }): Promise<void> {
    const current = await this.database.prepare(`
      SELECT o.status AS order_status, c.status AS certificate_status
      FROM ny_site_orders o
      LEFT JOIN ny_site_certificates c ON c.order_id = o.id
      WHERE o.id = ? AND o.organization_id = ?
      LIMIT 1
    `).bind(input.orderId, input.organizationId).first<{ order_status: string; certificate_status: string | null }>();
    if (!current || (current.order_status !== "paid" && current.order_status !== "issued") || current.certificate_status === "activated") {
      throw new Error("REFUND_NOT_ALLOWED");
    }

    const updateOrder = this.database.prepare(`
      UPDATE ny_site_orders
      SET status = 'refunded', updated_at = ?
      WHERE id = ? AND organization_id = ? AND status IN ('paid', 'issued')
        AND NOT EXISTS (
          SELECT 1 FROM ny_site_certificates
          WHERE order_id = ny_site_orders.id AND status = 'activated'
        )
    `).bind(input.refundedAt, input.orderId, input.organizationId);
    const updateCertificate = this.database.prepare(`
      UPDATE ny_site_certificates
      SET status = 'cancelled', updated_at = ?
      WHERE order_id = ? AND status IN ('issued', 'viewed', 'channel_clicked')
    `).bind(input.refundedAt, input.orderId);
    const audit = this.auditStatement(
      input.organizationId,
      input.actorId,
      "refund",
      "order",
      input.orderId,
      "paid",
      "refunded",
      JSON.stringify({ reason: input.reason }),
      input.refundedAt,
    );

    const results = await this.runTogether([updateOrder, updateCertificate, audit]);
    if ((results[0]?.meta?.changes ?? 0) === 0) throw new Error("REFUND_NOT_ALLOWED");
  }

  async updateProjectSchedule(input: {
    projectId: string;
    organizationId: string;
    actorId: string;
    status?: ProjectStatus;
    queuePosition?: number;
    startWindowStart?: string | null;
    startWindowEnd?: string | null;
    updatedAt: string;
  }): Promise<AdminProject> {
    const current = await this.findAdminProjectById(input.projectId, input.organizationId);
    if (!current) throw new Error("PROJECT_NOT_FOUND");

    const update = this.database.prepare(`
      UPDATE ny_site_projects
      SET status = COALESCE(?, status),
          queue_position = COALESCE(?, queue_position),
          start_window_start = COALESCE(?, start_window_start),
          start_window_end = COALESCE(?, start_window_end),
          updated_at = ?
      WHERE id = ? AND organization_id = ?
    `).bind(
      input.status ?? null,
      input.queuePosition ?? null,
      input.startWindowStart ?? null,
      input.startWindowEnd ?? null,
      input.updatedAt,
      input.projectId,
      input.organizationId,
    );
    const audit = this.auditStatement(
      input.organizationId,
      input.actorId,
      "schedule",
      "project",
      input.projectId,
      current.status,
      input.status ?? current.status,
      JSON.stringify({
        queuePosition: input.queuePosition ?? current.queuePosition,
        startWindowStart: input.startWindowStart ?? current.startWindowStart ?? null,
        startWindowEnd: input.startWindowEnd ?? current.startWindowEnd ?? null,
      }),
      input.updatedAt,
    );

    const results = await this.runTogether([update, audit]);
    if ((results[0]?.meta?.changes ?? 0) === 0) throw new Error("PROJECT_NOT_FOUND");
    const updated = await this.findAdminProjectById(input.projectId, input.organizationId);
    if (!updated) throw new Error("PROJECT_NOT_FOUND");
    return updated;
  }

  private async findAdminProjectById(projectId: string, organizationId: string): Promise<AdminProject | null> {
    const row = await this.database.prepare(`
      SELECT p.id, c.code AS certificate_code, o.recipient_name, c.package_code,
             p.project_type, p.materials_status, p.task_description, p.status, p.queue_position,
             p.start_window_start, p.start_window_end, p.created_at
      FROM ny_site_projects p
      JOIN ny_site_certificates c ON c.id = p.certificate_id
      JOIN ny_site_orders o ON o.id = c.order_id
      WHERE p.id = ? AND p.organization_id = ?
      LIMIT 1
    `).bind(projectId, organizationId).first<AdminProjectRow>();
    return row ? mapAdminProject(row) : null;
  }

  async listAdminReminders(organizationId: string, limit: number): Promise<AdminReminder[]> {
    const rows = await this.database.prepare(`
      SELECT r.id, r.order_id, r.kind, r.scheduled_at, r.sent_at, r.status,
             o.buyer_name, o.buyer_email, o.recipient_name, o.package_code,
             c.code AS certificate_code, c.public_token, c.status AS certificate_status
      FROM ny_site_reminders r
      JOIN ny_site_orders o ON o.id = r.order_id
      LEFT JOIN ny_site_certificates c ON c.order_id = r.order_id
      WHERE o.organization_id = ?
      ORDER BY r.scheduled_at ASC, r.id ASC
      LIMIT ?
    `).bind(organizationId, Math.min(Math.max(Math.trunc(limit), 1), 200)).all<AdminReminderRow>();

    return (rows.results ?? []).map((row) => ({
      id: row.id,
      orderId: row.order_id,
      kind: row.kind as AdminReminder["kind"],
      scheduledAt: row.scheduled_at,
      ...(row.sent_at === null ? {} : { sentAt: row.sent_at }),
      status: row.status as AdminReminder["status"],
      buyerName: row.buyer_name,
      buyerEmail: row.buyer_email,
      recipientName: row.recipient_name,
      packageCode: row.package_code as PackageCode,
      ...(row.certificate_code === null ? {} : { certificateCode: row.certificate_code }),
      ...(row.public_token === null ? {} : { publicToken: row.public_token }),
      ...(row.certificate_status === null ? {} : { certificateStatus: row.certificate_status as CertificateStatus }),
    }));
  }

  async markReminderSent(input: {
    reminderId: string;
    organizationId: string;
    status: "sent" | "failed";
    sentAt: string;
  }): Promise<void> {
    const result = await this.database.prepare(`
      UPDATE ny_site_reminders
      SET status = ?, sent_at = ?
      WHERE id = ? AND order_id IN (
        SELECT id FROM ny_site_orders WHERE organization_id = ?
      )
    `).bind(input.status, input.sentAt, input.reminderId, input.organizationId).run();
    if ((result.meta?.changes ?? 0) === 0) throw new Error("REMINDER_NOT_FOUND");
  }

  async listAdminCases(organizationId: string, limit: number): Promise<AdminCase[]> {
    const rows = await this.database.prepare(`
      SELECT k.id, k.project_id, c.code AS certificate_code, o.recipient_name,
             k.type, k.status, k.title, k.summary, k.published_url, k.created_at
      FROM ny_site_cases k
      JOIN ny_site_projects p ON p.id = k.project_id
      JOIN ny_site_certificates c ON c.id = p.certificate_id
      JOIN ny_site_orders o ON o.id = c.order_id
      WHERE p.organization_id = ?
      ORDER BY k.created_at DESC, k.id DESC
      LIMIT ?
    `).bind(organizationId, Math.min(Math.max(Math.trunc(limit), 1), 200)).all<AdminCaseRow>();
    return (rows.results ?? []).map(mapAdminCase);
  }

  async createCase(input: {
    projectId: string;
    organizationId: string;
    actorId: string;
    type: "open" | "anonymous";
    title: string;
    summary: string;
    publishedUrl?: string;
    createdAt: string;
  }): Promise<AdminCase> {
    const project = await this.database.prepare(`
      SELECT p.id, p.status AS project_status, p.certificate_id,
             c.case_consent, c.code AS certificate_code, o.recipient_name
      FROM ny_site_projects p
      JOIN ny_site_certificates c ON c.id = p.certificate_id
      JOIN ny_site_orders o ON o.id = c.order_id
      WHERE p.id = ? AND p.organization_id = ?
      LIMIT 1
    `).bind(input.projectId, input.organizationId).first<{
      id: string;
      project_status: string;
      certificate_id: string;
      case_consent: string;
      certificate_code: string;
      recipient_name: string;
    }>();
    if (!project) throw new Error("PROJECT_NOT_FOUND");
    if (project.project_status !== "delivered") throw new Error("PROJECT_NOT_DELIVERED");
    if (project.case_consent !== input.type) throw new Error("CASE_CONSENT_REQUIRED");

    const consent = await this.database.prepare(`
      SELECT id FROM ny_site_consents
      WHERE certificate_id = ? AND document_code = ?
      ORDER BY accepted_at DESC LIMIT 1
    `).bind(project.certificate_id, input.type === "open" ? "case_open" : "case_anonymous").first<{ id: string }>();
    if (!consent) throw new Error("CASE_CONSENT_REQUIRED");

    const caseId = crypto.randomUUID();
    const insert = this.database.prepare(`
      INSERT INTO ny_site_cases (
        id, project_id, consent_id, type, status, title, summary, published_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?)
    `).bind(
      caseId,
      input.projectId,
      consent.id,
      input.type,
      input.title,
      input.summary,
      input.publishedUrl ?? null,
      input.createdAt,
      input.createdAt,
    );
    const audit = this.auditStatement(
      input.organizationId,
      input.actorId,
      "case_create",
      "case",
      caseId,
      null,
      "draft",
      JSON.stringify({ projectId: input.projectId, type: input.type }),
      input.createdAt,
    );
    await this.runTogether([insert, audit]);
    const created = await this.findAdminCaseById(caseId, input.organizationId);
    if (!created) throw new Error("CASE_NOT_FOUND");
    return created;
  }

  async updateCase(input: {
    caseId: string;
    organizationId: string;
    actorId: string;
    status: CaseStatus;
    title?: string;
    summary?: string;
    publishedUrl?: string;
    updatedAt: string;
  }): Promise<AdminCase> {
    const current = await this.findAdminCaseById(input.caseId, input.organizationId);
    if (!current) throw new Error("CASE_NOT_FOUND");
    assertCaseTransition(current.status, input.status);
    if (input.status === "published" && !(input.publishedUrl ?? current.publishedUrl)) {
      throw new Error("CASE_URL_REQUIRED");
    }

    const approvedAt = input.status === "approved" ? input.updatedAt : null;
    const publishedAt = input.status === "published" ? input.updatedAt : null;
    const update = this.database.prepare(`
      UPDATE ny_site_cases
      SET status = ?, title = COALESCE(?, title), summary = COALESCE(?, summary),
          published_url = COALESCE(?, published_url),
          approved_at = COALESCE(?, approved_at),
          published_at = COALESCE(?, published_at),
          updated_at = ?
      WHERE id = ?
    `).bind(
      input.status,
      input.title ?? null,
      input.summary ?? null,
      input.publishedUrl ?? null,
      approvedAt,
      publishedAt,
      input.updatedAt,
      input.caseId,
    );
    const audit = this.auditStatement(
      input.organizationId,
      input.actorId,
      "case_status",
      "case",
      input.caseId,
      current.status,
      input.status,
      JSON.stringify({ title: input.title ?? current.title ?? null }),
      input.updatedAt,
    );
    await this.runTogether([update, audit]);
    const updated = await this.findAdminCaseById(input.caseId, input.organizationId);
    if (!updated) throw new Error("CASE_NOT_FOUND");
    return updated;
  }

  private async findAdminCaseById(caseId: string, organizationId: string): Promise<AdminCase | null> {
    const row = await this.database.prepare(`
      SELECT k.id, k.project_id, c.code AS certificate_code, o.recipient_name,
             k.type, k.status, k.title, k.summary, k.published_url, k.created_at
      FROM ny_site_cases k
      JOIN ny_site_projects p ON p.id = k.project_id
      JOIN ny_site_certificates c ON c.id = p.certificate_id
      JOIN ny_site_orders o ON o.id = c.order_id
      WHERE k.id = ? AND p.organization_id = ?
      LIMIT 1
    `).bind(caseId, organizationId).first<AdminCaseRow>();
    return row ? mapAdminCase(row) : null;
  }

  private reminderStatement(orderId: string, kind: "buyer_day_3" | "buyer_day_10" | "buyer_day_30", scheduledAt: string): D1Statement {
    return this.database.prepare(`
      INSERT INTO ny_site_reminders (id, order_id, kind, scheduled_at, status, channel)
      VALUES (?, ?, ?, ?, 'pending', 'email')
    `).bind(crypto.randomUUID(), orderId, kind, scheduledAt);
  }

  private auditStatement(
    organizationId: string,
    actorId: string,
    action: string,
    subjectType: "order" | "certificate" | "project" | "case",
    subjectId: string,
    fromStatus: string | null,
    toStatus: string | null,
    metaJson: string | null,
    createdAt: string,
  ): D1Statement {
    return this.database.prepare(`
      INSERT INTO ny_site_audit_log (
        id, organization_id, actor_id, action, subject_type, subject_id,
        from_status, to_status, meta_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      crypto.randomUUID(),
      organizationId,
      actorId,
      action,
      subjectType,
      subjectId,
      fromStatus,
      toStatus,
      metaJson,
      createdAt,
    );
  }

  private consentStatement(certificateId: string, documentCode: "offer" | "case_open" | "case_anonymous", version: string, acceptedAt: string): D1Statement {
    return this.database.prepare(`
      INSERT INTO ny_site_consents (
        id, certificate_id, actor_role, document_code, document_version, accepted_at, source
      ) VALUES (?, ?, 'recipient', ?, ?, ?, 'activation')
    `).bind(crypto.randomUUID(), certificateId, documentCode, version, acceptedAt);
  }

  private eventStatement(certificateId: string, orderId: string, type: "viewed" | "channel_clicked" | "activated", channel: Channel | null, createdAt: string): D1Statement {
    return this.database.prepare(`
      INSERT INTO ny_site_events (id, certificate_id, order_id, type, channel, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(crypto.randomUUID(), certificateId, orderId, type, channel, createdAt);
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
    isSelfGift: row.is_self_gift === 1,
    ...(row.self_note === null ? {} : { selfNote: row.self_note }),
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

function mapAdminCase(row: AdminCaseRow): AdminCase {
  return {
    id: row.id,
    projectId: row.project_id,
    certificateCode: row.certificate_code,
    recipientName: row.recipient_name,
    type: row.type as AdminCase["type"],
    status: row.status as CaseStatus,
    ...(row.title === null ? {} : { title: row.title }),
    ...(row.summary === null ? {} : { summary: row.summary }),
    ...(row.published_url === null ? {} : { publishedUrl: row.published_url }),
    createdAt: row.created_at,
  };
}

function assertCaseTransition(from: CaseStatus, to: CaseStatus): void {
  if (from === "published") throw new Error("CASE_ALREADY_PUBLISHED");
  if (from === "declined") throw new Error("CASE_DECLINED");
  if (to === "published" && from !== "approved") throw new Error("CASE_NOT_APPROVED");
  if (to === "approved" && from !== "draft" && from !== "pending_approval") throw new Error("CASE_TRANSITION_NOT_ALLOWED");
  if (to === "pending_approval" && from !== "draft") throw new Error("CASE_TRANSITION_NOT_ALLOWED");
  if (to === "declined" && from !== "draft" && from !== "pending_approval") throw new Error("CASE_TRANSITION_NOT_ALLOWED");
}

function addDays(iso: string, days: number): string {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

function mapAdminProject(row: AdminProjectRow): AdminProject {
  return {
    id: row.id,
    certificateCode: row.certificate_code,
    recipientName: row.recipient_name,
    packageCode: row.package_code as PackageCode,
    ...(row.project_type === null ? {} : { projectType: row.project_type as ProjectType }),
    ...(row.materials_status === null ? {} : { materialsStatus: row.materials_status as MaterialsStatus }),
    ...(row.task_description === null ? {} : { taskDescription: row.task_description }),
    status: row.status as ProjectStatus,
    queuePosition: row.queue_position,
    ...(row.start_window_start === null ? {} : { startWindowStart: row.start_window_start }),
    ...(row.start_window_end === null ? {} : { startWindowEnd: row.start_window_end }),
    createdAt: row.created_at,
  };
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    certificateId: row.certificate_id,
    organizationId: row.organization_id,
    status: row.status as ProjectStatus,
    effectivePackageCode: row.effective_package_code as PackageCode,
    ...(row.project_type === null ? {} : { projectType: row.project_type as ProjectType }),
    ...(row.materials_status === null ? {} : { materialsStatus: row.materials_status as MaterialsStatus }),
    queuePosition: row.queue_position,
    ...(row.start_window_start === null ? {} : { startWindowStart: row.start_window_start }),
    ...(row.start_window_end === null ? {} : { startWindowEnd: row.start_window_end }),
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
