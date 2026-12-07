import test from "node:test";
import assert from "node:assert/strict";
import { activateCertificate, recordChannelClick } from "../dist/ny-site/activation-service.js";

const runtime = {
  newId: () => "id",
  newPublicToken: () => "token",
  newCertificateCode: () => "EF-2027-000001",
  now: () => new Date("2027-01-10T12:00:00.000Z"),
};

function certificate(overrides = {}) {
  return {
    id: "cert-1",
    orderId: "order-1",
    publicToken: "token-1",
    code: "EF-2027-000001",
    packageCode: "landing",
    packageValueMinor: 5_000_000,
    recipientName: "Анна",
    status: "issued",
    caseConsent: "unknown",
    issuedAt: "2026-12-10T12:00:00.000Z",
    expiresAt: "2027-12-10T12:00:00.000Z",
    activationDeadline: "2027-03-10T12:00:00.000Z",
    pdfStatus: "pending",
    createdAt: "2026-12-10T12:00:00.000Z",
    updatedAt: "2026-12-10T12:00:00.000Z",
    ...overrides,
  };
}

class FakeActivationRepository {
  constructor(value) {
    this.value = value;
    this.project = null;
  }
  async findCertificateViewByToken() { return this.value; }
  async findProjectByCertificateId() { return this.project; }
  async recordCertificateView() { return this.value.certificate; }
  async recordChannelClick(token, channel) {
    this.value = {
      ...this.value,
      certificate: { ...this.value.certificate, status: "channel_clicked", channel },
    };
    return this.value.certificate;
  }
  async activateCertificate(input) {
    this.project = {
      id: "project-1",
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
    this.value = {
      ...this.value,
      certificate: {
        ...input.certificate,
        status: "activated",
        caseConsent: input.activation.caseConsent,
        channel: input.activation.channel,
        activatedAt: input.activatedAt,
        caseConsentAt: input.activatedAt,
        termsAcceptedAt: input.activatedAt,
      },
      project: this.project,
    };
    return { certificate: this.value.certificate, project: this.project };
  }
}

test("activation creates a queued project with brief answers", async () => {
  const repository = new FakeActivationRepository({
    certificate: certificate(),
    organizationId: "org-1",
    buyerName: "Михаил",
    greeting: "С праздником!",
  });
  const result = await activateCertificate("token-1", {
    projectType: "landing",
    materialsStatus: "progress",
    taskDescription: "Сайт для студии йоги: расписание и запись",
    caseConsent: "open",
    channel: "telegram",
  }, { repository, runtime });

  assert.equal(result.certificate.status, "activated");
  assert.equal(result.certificate.caseConsent, "open");
  assert.equal(result.certificate.channel, "telegram");
  assert.equal(result.project.status, "queued");
  assert.equal(result.project.organizationId, "org-1");
  assert.equal(result.project.projectType, "landing");
  assert.equal(result.project.materialsStatus, "progress");
  assert.equal(result.project.taskDescription, "Сайт для студии йоги: расписание и запись");
});

test("task description is required", async () => {
  const repository = new FakeActivationRepository({
    certificate: certificate(),
    organizationId: "org-1",
    buyerName: "Михаил",
  });
  await assert.rejects(
    activateCertificate("token-1", {
      projectType: "landing",
      materialsStatus: "no",
      taskDescription: "   ",
      caseConsent: "anonymous",
      channel: "email",
    }, { repository, runtime }),
    /TASK_DESCRIPTION_REQUIRED/,
  );
});

test("expired certificate cannot be activated", async () => {
  const repository = new FakeActivationRepository({
    certificate: certificate({ expiresAt: "2027-01-01T00:00:00.000Z" }),
    organizationId: "org-1",
    buyerName: "Михаил",
  });
  await assert.rejects(
    activateCertificate("token-1", {
      projectType: "landing", materialsStatus: "no", taskDescription: "Тестовая задача", caseConsent: "anonymous", channel: "email",
    }, { repository, runtime }),
    /CERTIFICATE_EXPIRED/,
  );
});

test("channel click is recorded before activation", async () => {
  const repository = new FakeActivationRepository({
    certificate: certificate(),
    organizationId: "org-1",
    buyerName: "Михаил",
  });
  const updated = await recordChannelClick("token-1", "max", { repository, runtime });
  assert.equal(updated.status, "channel_clicked");
  assert.equal(updated.channel, "max");
});
