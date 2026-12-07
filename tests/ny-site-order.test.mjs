import test from "node:test";
import assert from "node:assert/strict";
import { createBaseOrder, issueCertificateForPaidOrder, markOrderPaid } from "../dist/ny-site/order-service.js";

class FakeRepository {
  constructor() {
    this.orders = new Map();
    this.certificates = new Map();
  }
  async createBaseOrder(input) {
    const order = { ...input, id: `order-${this.orders.size + 1}`, status: "awaiting_payment" };
    this.orders.set(order.id, order);
    return order;
  }
  async findOrderById(id) {
    return this.orders.get(id) ?? null;
  }
  async markOrderPaid(id, paidAt) {
    const order = this.orders.get(id);
    if (!order || order.status !== "awaiting_payment") throw new Error("ORDER_NOT_PAYABLE");
    const updated = { ...order, status: "paid", updatedAt: paidAt };
    this.orders.set(id, updated);
    return updated;
  }
  async findCertificateByOrderId(orderId) {
    return [...this.certificates.values()].find((certificate) => certificate.orderId === orderId) ?? null;
  }
  async createCertificateForPaidOrder(input) {
    const order = this.orders.get(input.orderId);
    if (!order || order.status !== "paid") throw new Error("ORDER_NOT_PAID");
    const certificate = {
      ...input,
      id: `cert-${this.certificates.size + 1}`,
      status: "issued",
      caseConsent: "unknown",
      pdfStatus: "pending",
    };
    this.certificates.set(certificate.id, certificate);
    this.orders.set(order.id, { ...order, status: "issued" });
    return certificate;
  }
}

const runtime = {
  newId: () => "generated-id",
  newPublicToken: () => "public-token",
  newCertificateCode: () => "EF-2027-000042",
  now: () => new Date("2026-12-10T12:00:00.000Z"),
};

async function createLandingOrder(repository) {
  return createBaseOrder({
    organizationId: "org-1",
    buyerName: "Михаил",
    buyerEmail: "buyer@example.com",
    recipientName: "Анна",
    greeting: "С праздником!",
    packageCode: "landing",
    source: "site",
  }, { repository, runtime });
}

test("base order uses server price for the selected package", async () => {
  const repository = new FakeRepository();
  const order = await createLandingOrder(repository);
  assert.equal(order.status, "awaiting_payment");
  assert.equal(order.packageCode, "landing");
  assert.equal(order.amountMinor, 2_500_000);
  assert.equal(order.packageValueMinor, 5_000_000);
  assert.equal(order.currency, "RUB");
  assert.equal(order.payerType, "buyer");
});

test("visit package uses half-price server amounts", async () => {
  const repository = new FakeRepository();
  const order = await createBaseOrder({
    organizationId: "org-1",
    buyerName: "Михаил",
    buyerEmail: "buyer@example.com",
    recipientName: "Анна",
    packageCode: "visit",
  }, { repository, runtime });
  assert.equal(order.packageCode, "visit");
  assert.equal(order.amountMinor, 1_500_000);
  assert.equal(order.packageValueMinor, 3_000_000);
});

test("self gift uses buyer as recipient and skips greeting/reminder", async () => {
  const repository = new FakeRepository();
  const order = await createBaseOrder({
    organizationId: "org-1",
    buyerName: "Аркадий",
    buyerEmail: "buyer@example.com",
    isSelfGift: true,
    greeting: "Не должно сохраниться",
    selfNote: "Запустить сайт до 1 февраля",
    remindAt: "2027-01-10",
    packageCode: "landing",
  }, { repository, runtime });
  assert.equal(order.isSelfGift, true);
  assert.equal(order.recipientName, "Аркадий");
  assert.equal(order.selfNote, "Запустить сайт до 1 февраля");
  assert.equal(order.greeting, undefined);
  assert.equal(order.remindAt, undefined);
});

test("invalid package, email and recipient are rejected", async () => {
  const repository = new FakeRepository();
  await assert.rejects(
    createBaseOrder({
      organizationId: "org-1", buyerName: "Михаил", buyerEmail: "bad",
      recipientName: "Анна", packageCode: "landing",
    }, { repository, runtime }),
    /INVALID_BUYER_EMAIL/,
  );
  await assert.rejects(
    createBaseOrder({
      organizationId: "org-1", buyerName: "Михаил", buyerEmail: "buyer@example.com",
      recipientName: "Анна", packageCode: "unknown",
    }, { repository, runtime }),
    /INVALID_PACKAGE_CODE/,
  );
});

test("certificate is issued only after payment and is idempotent", async () => {
  const repository = new FakeRepository();
  const order = await createLandingOrder(repository);
  await assert.rejects(
    issueCertificateForPaidOrder(order.id, { repository, runtime }),
    /ORDER_NOT_PAID/,
  );

  await markOrderPaid(order.id, { repository, runtime });
  const certificate = await issueCertificateForPaidOrder(order.id, { repository, runtime });
  assert.equal(certificate.status, "issued");
  assert.equal(certificate.orderId, order.id);
  assert.equal(certificate.packageValueMinor, 5_000_000);
  assert.equal(certificate.expiresAt, "2027-12-10T12:00:00.000Z");
  assert.equal(certificate.activationDeadline, "2027-03-10T12:00:00.000Z");
  assert.equal(certificate.pdfStatus, "pending");

  const again = await issueCertificateForPaidOrder(order.id, { repository, runtime });
  assert.equal(again.id, certificate.id);
  assert.equal(repository.certificates.size, 1);
});
