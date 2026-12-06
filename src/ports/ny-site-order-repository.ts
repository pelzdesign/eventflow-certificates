import type {
  ActivationInput,
  ActivationResult,
  AdminCase,
  AdminOrder,
  AdminProject,
  AdminReminder,
  CaseStatus,
  BaseOrder,
  Certificate,
  CertificateView,
  Channel,
  NewBaseOrderRecord,
  NewCertificateRecord,
  Project,
  ProjectStatus,
} from "../ny-site/domain.js";

export interface NySiteOrderRepositoryPort {
  createBaseOrder(input: NewBaseOrderRecord): Promise<BaseOrder>;
  findOrderById(id: string): Promise<BaseOrder | null>;
  markOrderPaid(id: string, paidAt: string): Promise<BaseOrder>;
  findCertificateByOrderId(orderId: string): Promise<Certificate | null>;
  createCertificateForPaidOrder(input: NewCertificateRecord): Promise<Certificate>;
  findCertificateViewByToken(token: string): Promise<CertificateView | null>;
  findProjectByCertificateId(certificateId: string): Promise<Project | null>;
  recordCertificateView(token: string, viewedAt: string): Promise<Certificate | null>;
  recordChannelClick(token: string, channel: Channel, clickedAt: string): Promise<Certificate | null>;
  activateCertificate(input: {
    certificate: Certificate;
    organizationId: string;
    activation: ActivationInput;
    termsVersion: string;
    activatedAt: string;
  }): Promise<ActivationResult>;
  listAdminOrders(organizationId: string, limit: number): Promise<AdminOrder[]>;
  listAdminProjects(organizationId: string, limit: number): Promise<AdminProject[]>;
  refundOrder(input: {
    orderId: string;
    organizationId: string;
    actorId: string;
    reason: string;
    refundedAt: string;
  }): Promise<void>;
  updateProjectSchedule(input: {
    projectId: string;
    organizationId: string;
    actorId: string;
    status?: ProjectStatus;
    queuePosition?: number;
    startWindowStart?: string | null;
    startWindowEnd?: string | null;
    updatedAt: string;
  }): Promise<AdminProject>;
  listAdminReminders(organizationId: string, limit: number): Promise<AdminReminder[]>;
  markReminderSent(input: {
    reminderId: string;
    organizationId: string;
    status: "sent" | "failed";
    sentAt: string;
  }): Promise<void>;
  listAdminCases(organizationId: string, limit: number): Promise<AdminCase[]>;
  createCase(input: {
    projectId: string;
    organizationId: string;
    actorId: string;
    type: "open" | "anonymous";
    title: string;
    summary: string;
    publishedUrl?: string;
    createdAt: string;
  }): Promise<AdminCase>;
  updateCase(input: {
    caseId: string;
    organizationId: string;
    actorId: string;
    status: CaseStatus;
    title?: string;
    summary?: string;
    publishedUrl?: string;
    updatedAt: string;
  }): Promise<AdminCase>;
}

export interface NySiteRuntimePorts {
  newId(): string;
  newPublicToken(): string;
  newCertificateCode(): string;
  now(): Date;
}
