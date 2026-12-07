import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("../migrations/0003_create_ny_site_product.sql", import.meta.url), "utf8");
const briefMigration = readFileSync(new URL("../migrations/0004_add_ny_site_project_brief.sql", import.meta.url), "utf8");
const taskMigration = readFileSync(new URL("../migrations/0005_add_ny_site_task_description.sql", import.meta.url), "utf8");
const selfGiftMigration = readFileSync(new URL("../migrations/0006_add_ny_site_self_gift.sql", import.meta.url), "utf8");
const visitMigration = readFileSync(new URL("../migrations/0007_add_ny_site_visit_package.sql", import.meta.url), "utf8");

function database() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(migration);
  db.exec(briefMigration);
  db.exec(taskMigration);
  db.exec(selfGiftMigration);
  db.exec(visitMigration);
  return db;
}

test("NY site product migration creates the product tables", () => {
  const db = database();
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'ny_site_%' ORDER BY name").all().map((row) => row.name);
  assert.deepEqual(tables, [
    "ny_site_audit_log",
    "ny_site_cases",
    "ny_site_certificates",
    "ny_site_consents",
    "ny_site_events",
    "ny_site_order_items",
    "ny_site_orders",
    "ny_site_payments",
    "ny_site_projects",
    "ny_site_reminders",
  ]);
  const projectColumns = db.prepare("PRAGMA table_info(ny_site_projects)").all().map((row) => row.name);
  assert.ok(projectColumns.includes("project_type"));
  assert.ok(projectColumns.includes("materials_status"));
  assert.ok(projectColumns.includes("task_description"));
  const orderColumns = db.prepare("PRAGMA table_info(ny_site_orders)").all().map((row) => row.name);
  assert.ok(orderColumns.includes("is_self_gift"));
  assert.ok(orderColumns.includes("self_note"));
  db.prepare(`
    INSERT INTO ny_site_orders (
      id, organization_id, kind, payer_type, buyer_name, buyer_email,
      recipient_name, package_code, package_value_minor, amount_minor,
      status, terms_version, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "visit-order", "org-1", "base", "buyer", "Buyer", "buyer@example.com",
    "Recipient", "visit", 3000000, 1500000,
    "awaiting_payment", "offer-v1", "2026-12-10T00:00:00Z", "2026-12-10T00:00:00Z",
  );
  assert.equal(db.prepare("SELECT package_code FROM ny_site_orders WHERE id = 'visit-order'").get().package_code, "visit");
});

test("base order and certificate can be stored, addon must be paid by recipient", () => {
  const db = database();
  db.prepare(`
    INSERT INTO ny_site_orders (
      id, organization_id, kind, payer_type, buyer_name, buyer_email,
      recipient_name, package_code, package_value_minor, amount_minor,
      status, terms_version, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "order-1", "org-1", "base", "buyer", "Buyer", "buyer@example.com",
    "Recipient", "landing", 5000000, 2500000,
    "paid", "offer-v1", "2026-12-10T00:00:00Z", "2026-12-10T00:00:00Z",
  );

  db.prepare(`
    INSERT INTO ny_site_certificates (
      id, order_id, public_token, code, package_code, package_value_minor,
      recipient_name, status, issued_at, expires_at, activation_deadline,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "cert-1", "order-1", "token-1", "EF-2027-0001", "landing", 5000000,
    "Recipient", "issued", "2026-12-10T00:00:00Z", "2027-12-10T00:00:00Z",
    "2027-03-10T00:00:00Z", "2026-12-10T00:00:00Z", "2026-12-10T00:00:00Z",
  );

  assert.throws(() => {
    db.prepare(`
      INSERT INTO ny_site_orders (
        id, organization_id, base_order_id, kind, payer_type, buyer_name,
        buyer_email, package_code, amount_minor, status, terms_version,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "order-2", "org-1", "order-1", "addon", "buyer", "Buyer",
      "buyer@example.com", null, 100000, "paid", "offer-v1",
      "2026-12-10T00:00:00Z", "2026-12-10T00:00:00Z",
    );
  }, /CHECK constraint failed/);
});
