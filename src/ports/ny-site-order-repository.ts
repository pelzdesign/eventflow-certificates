import type { BaseOrder, Certificate, NewBaseOrderRecord, NewCertificateRecord } from "../ny-site/domain.js";

export interface NySiteOrderRepositoryPort {
  createBaseOrder(input: NewBaseOrderRecord): Promise<BaseOrder>;
  findOrderById(id: string): Promise<BaseOrder | null>;
  markOrderPaid(id: string, paidAt: string): Promise<BaseOrder>;
  findCertificateByOrderId(orderId: string): Promise<Certificate | null>;
  createCertificateForPaidOrder(input: NewCertificateRecord): Promise<Certificate>;
}

export interface NySiteRuntimePorts {
  newId(): string;
  newPublicToken(): string;
  newCertificateCode(): string;
  now(): Date;
}
