import type {
  ActivationInput,
  ActivationResult,
  AdminOrder,
  AdminProject,
  BaseOrder,
  Certificate,
  CertificateView,
  Channel,
  NewBaseOrderRecord,
  NewCertificateRecord,
  Project,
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
}

export interface NySiteRuntimePorts {
  newId(): string;
  newPublicToken(): string;
  newCertificateCode(): string;
  now(): Date;
}
