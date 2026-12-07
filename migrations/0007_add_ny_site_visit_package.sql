-- Add the "visit" package code.
-- D1 keeps foreign keys enabled during migrations, so the constrained tables are
-- rebuilt in dependency order: create *_new, copy data, drop old children,
-- drop old parents, rename new tables.

PRAGMA defer_foreign_keys = ON;

-- ============================================================================
-- 1. New tables
-- ============================================================================

CREATE TABLE ny_site_orders_new (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL,
  base_order_id TEXT REFERENCES ny_site_orders_new(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK (kind IN ('base', 'level_upgrade', 'addon')),
  payer_type TEXT NOT NULL CHECK (payer_type IN ('buyer', 'recipient')),
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  recipient_name TEXT,
  greeting TEXT,
  is_self_gift INTEGER NOT NULL DEFAULT 0 CHECK (is_self_gift IN (0, 1)),
  self_note TEXT,
  package_code TEXT CHECK (package_code IS NULL OR package_code IN ('visit', 'landing', 'site', 'catalog')),
  package_value_minor INTEGER NOT NULL DEFAULT 0 CHECK (package_value_minor >= 0),
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  currency TEXT NOT NULL DEFAULT 'RUB' CHECK (currency = 'RUB'),
  status TEXT NOT NULL CHECK (status IN ('draft', 'awaiting_payment', 'paid', 'issued', 'cancelled', 'refunded')),
  source TEXT,
  terms_version TEXT NOT NULL,
  remind_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (kind = 'base'
      AND base_order_id IS NULL
      AND payer_type = 'buyer'
      AND recipient_name IS NOT NULL
      AND package_code IS NOT NULL)
    OR
    (kind IN ('level_upgrade', 'addon')
      AND base_order_id IS NOT NULL
      AND payer_type = 'recipient')
  )
);

CREATE TABLE ny_site_certificates_new (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL UNIQUE REFERENCES ny_site_orders_new(id) ON DELETE RESTRICT,
  public_token TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  package_code TEXT NOT NULL CHECK (package_code IN ('visit', 'landing', 'site', 'catalog')),
  package_value_minor INTEGER NOT NULL CHECK (package_value_minor >= 0),
  recipient_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('issued', 'viewed', 'channel_clicked', 'activated', 'expired', 'cancelled', 'replaced')),
  case_consent TEXT NOT NULL DEFAULT 'unknown' CHECK (case_consent IN ('unknown', 'open', 'anonymous', 'refused')),
  channel TEXT CHECK (channel IS NULL OR channel IN ('vk', 'telegram', 'max', 'email')),
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  activation_deadline TEXT NOT NULL,
  viewed_at TEXT,
  channel_clicked_at TEXT,
  activated_at TEXT,
  case_consent_at TEXT,
  terms_accepted_at TEXT,
  offer_version TEXT,
  pdf_key TEXT,
  pdf_template_version TEXT,
  pdf_status TEXT NOT NULL DEFAULT 'pending' CHECK (pdf_status IN ('pending', 'ready', 'failed')),
  pdf_generated_at TEXT,
  replaced_by_id TEXT REFERENCES ny_site_certificates_new(id) ON DELETE SET NULL,
  replaced_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (public_token <> ''),
  CHECK (code <> ''),
  CHECK (expires_at > issued_at),
  CHECK (activation_deadline >= issued_at),
  CHECK (status <> 'activated' OR activated_at IS NOT NULL),
  CHECK (status <> 'activated' OR case_consent <> 'unknown'),
  CHECK (status <> 'replaced' OR replaced_by_id IS NOT NULL)
);

CREATE TABLE ny_site_projects_new (
  id TEXT PRIMARY KEY NOT NULL,
  certificate_id TEXT NOT NULL UNIQUE REFERENCES ny_site_certificates_new(id) ON DELETE RESTRICT,
  organization_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'brief', 'in_progress', 'delivered', 'case_pending', 'case_published', 'cancelled')),
  effective_package_code TEXT NOT NULL CHECK (effective_package_code IN ('visit', 'landing', 'site', 'catalog')),
  project_type TEXT CHECK (project_type IS NULL OR project_type IN ('visit', 'landing', 'site', 'catalog', 'other')),
  materials_status TEXT CHECK (materials_status IS NULL OR materials_status IN ('yes', 'no', 'progress')),
  task_description TEXT,
  queue_position INTEGER NOT NULL DEFAULT 0 CHECK (queue_position >= 0),
  start_window_start TEXT,
  start_window_end TEXT,
  brief_at TEXT,
  started_at TEXT,
  delivered_at TEXT,
  domain_name TEXT,
  hosting_provider TEXT,
  hosting_owner TEXT,
  manager_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (start_window_start IS NULL OR start_window_end IS NULL OR start_window_end >= start_window_start)
);

CREATE TABLE ny_site_consents_new (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT REFERENCES ny_site_orders_new(id) ON DELETE RESTRICT,
  certificate_id TEXT REFERENCES ny_site_certificates_new(id) ON DELETE RESTRICT,
  project_id TEXT REFERENCES ny_site_projects_new(id) ON DELETE RESTRICT,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('buyer', 'recipient')),
  document_code TEXT NOT NULL CHECK (document_code IN ('offer', 'privacy', 'case_open', 'case_anonymous')),
  document_version TEXT NOT NULL,
  document_hash TEXT,
  accepted_at TEXT NOT NULL,
  source TEXT,
  CHECK ((order_id IS NOT NULL) + (certificate_id IS NOT NULL) + (project_id IS NOT NULL) = 1),
  CHECK (document_version <> '')
);

CREATE TABLE ny_site_cases_new (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL UNIQUE REFERENCES ny_site_projects_new(id) ON DELETE RESTRICT,
  consent_id TEXT NOT NULL REFERENCES ny_site_consents_new(id) ON DELETE RESTRICT,
  type TEXT NOT NULL CHECK (type IN ('open', 'anonymous')),
  status TEXT NOT NULL CHECK (status IN ('draft', 'pending_approval', 'approved', 'published', 'declined')),
  title TEXT,
  summary TEXT,
  published_url TEXT,
  approved_at TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE ny_site_reminders_new (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES ny_site_orders_new(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('buyer_day_3', 'buyer_day_10', 'buyer_day_30')),
  scheduled_at TEXT NOT NULL,
  sent_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'skipped', 'failed')),
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel = 'email'),
  UNIQUE (order_id, kind)
);

CREATE TABLE ny_site_events_new (
  id TEXT PRIMARY KEY NOT NULL,
  certificate_id TEXT REFERENCES ny_site_certificates_new(id) ON DELETE CASCADE,
  order_id TEXT REFERENCES ny_site_orders_new(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('viewed', 'channel_clicked', 'activated', 'case_consent', 'upgrade_requested')),
  channel TEXT CHECK (channel IS NULL OR channel IN ('vk', 'telegram', 'max', 'email')),
  meta_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE ny_site_audit_log_new (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('order', 'certificate', 'project', 'case')),
  subject_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  meta_json TEXT,
  created_at TEXT NOT NULL,
  CHECK (action <> '')
);

CREATE TABLE ny_site_order_items_new (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES ny_site_orders_new(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('package', 'extension', 'addon')),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  amount_minor INTEGER NOT NULL DEFAULT 0 CHECK (amount_minor >= 0),
  meta_json TEXT,
  CHECK (code <> '')
);

CREATE TABLE ny_site_payments_new (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES ny_site_orders_new(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL,
  provider_payment_id TEXT NOT NULL,
  provider_event_id TEXT,
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  currency TEXT NOT NULL DEFAULT 'RUB' CHECK (currency = 'RUB'),
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  paid_at TEXT,
  refunded_at TEXT,
  created_at TEXT NOT NULL,
  CHECK (provider <> ''),
  CHECK (provider_payment_id <> '')
);

-- ============================================================================
-- 2. Copy data
-- ============================================================================

INSERT INTO ny_site_orders_new (
  id, organization_id, base_order_id, kind, payer_type, buyer_name, buyer_email,
  recipient_name, greeting, is_self_gift, self_note, package_code,
  package_value_minor, amount_minor, currency, status, source, terms_version,
  remind_at, created_at, updated_at
)
SELECT
  id, organization_id, base_order_id, kind, payer_type, buyer_name, buyer_email,
  recipient_name, greeting, is_self_gift, self_note, package_code,
  package_value_minor, amount_minor, currency, status, source, terms_version,
  remind_at, created_at, updated_at
FROM ny_site_orders;

INSERT INTO ny_site_certificates_new (
  id, order_id, public_token, code, package_code, package_value_minor,
  recipient_name, status, case_consent, channel, issued_at, expires_at,
  activation_deadline, viewed_at, channel_clicked_at, activated_at,
  case_consent_at, terms_accepted_at, offer_version, pdf_key,
  pdf_template_version, pdf_status, pdf_generated_at, replaced_by_id,
  replaced_at, created_at, updated_at
)
SELECT
  id, order_id, public_token, code, package_code, package_value_minor,
  recipient_name, status, case_consent, channel, issued_at, expires_at,
  activation_deadline, viewed_at, channel_clicked_at, activated_at,
  case_consent_at, terms_accepted_at, offer_version, pdf_key,
  pdf_template_version, pdf_status, pdf_generated_at, replaced_by_id,
  replaced_at, created_at, updated_at
FROM ny_site_certificates;

INSERT INTO ny_site_projects_new (
  id, certificate_id, organization_id, status, effective_package_code,
  project_type, materials_status, task_description, queue_position,
  start_window_start, start_window_end, brief_at, started_at, delivered_at,
  domain_name, hosting_provider, hosting_owner, manager_id, notes,
  created_at, updated_at
)
SELECT
  id, certificate_id, organization_id, status, effective_package_code,
  project_type, materials_status, task_description, queue_position,
  start_window_start, start_window_end, brief_at, started_at, delivered_at,
  domain_name, hosting_provider, hosting_owner, manager_id, notes,
  created_at, updated_at
FROM ny_site_projects;

INSERT INTO ny_site_order_items_new (
  id, order_id, code, title, kind, quantity, amount_minor, meta_json
)
SELECT id, order_id, code, title, kind, quantity, amount_minor, meta_json
FROM ny_site_order_items;

INSERT INTO ny_site_payments_new (
  id, order_id, provider, provider_payment_id, provider_event_id,
  amount_minor, currency, status, paid_at, refunded_at, created_at
)
SELECT id, order_id, provider, provider_payment_id, provider_event_id,
  amount_minor, currency, status, paid_at, refunded_at, created_at
FROM ny_site_payments;

INSERT INTO ny_site_consents_new (
  id, order_id, certificate_id, project_id, actor_role, document_code,
  document_version, document_hash, accepted_at, source
)
SELECT id, order_id, certificate_id, project_id, actor_role, document_code,
  document_version, document_hash, accepted_at, source
FROM ny_site_consents;

INSERT INTO ny_site_cases_new (
  id, project_id, consent_id, type, status, title, summary, published_url,
  approved_at, published_at, created_at, updated_at
)
SELECT id, project_id, consent_id, type, status, title, summary, published_url,
  approved_at, published_at, created_at, updated_at
FROM ny_site_cases;

INSERT INTO ny_site_reminders_new (
  id, order_id, kind, scheduled_at, sent_at, status, channel
)
SELECT id, order_id, kind, scheduled_at, sent_at, status, channel
FROM ny_site_reminders;

INSERT INTO ny_site_events_new (
  id, certificate_id, order_id, type, channel, meta_json, created_at
)
SELECT id, certificate_id, order_id, type, channel, meta_json, created_at
FROM ny_site_events;

INSERT INTO ny_site_audit_log_new (
  id, organization_id, actor_id, action, subject_type, subject_id,
  from_status, to_status, meta_json, created_at
)
SELECT id, organization_id, actor_id, action, subject_type, subject_id,
  from_status, to_status, meta_json, created_at
FROM ny_site_audit_log;

-- ============================================================================
-- 3. Drop old tables in child-first order
-- ============================================================================

DROP TABLE ny_site_cases;
DROP TABLE ny_site_consents;
DROP TABLE ny_site_reminders;
DROP TABLE ny_site_events;
DROP TABLE ny_site_audit_log;
DROP TABLE ny_site_order_items;
DROP TABLE ny_site_payments;
DROP TABLE ny_site_projects;
DROP TABLE ny_site_certificates;
DROP TABLE ny_site_orders;

-- ============================================================================
-- 4. Rename new tables in parent-first order
-- ============================================================================

ALTER TABLE ny_site_orders_new RENAME TO ny_site_orders;
ALTER TABLE ny_site_certificates_new RENAME TO ny_site_certificates;
ALTER TABLE ny_site_projects_new RENAME TO ny_site_projects;
ALTER TABLE ny_site_consents_new RENAME TO ny_site_consents;
ALTER TABLE ny_site_cases_new RENAME TO ny_site_cases;
ALTER TABLE ny_site_reminders_new RENAME TO ny_site_reminders;
ALTER TABLE ny_site_events_new RENAME TO ny_site_events;
ALTER TABLE ny_site_audit_log_new RENAME TO ny_site_audit_log;
ALTER TABLE ny_site_order_items_new RENAME TO ny_site_order_items;
ALTER TABLE ny_site_payments_new RENAME TO ny_site_payments;

-- ============================================================================
-- 5. Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_ny_site_orders_org_created
  ON ny_site_orders (organization_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_ny_site_orders_buyer_email
  ON ny_site_orders (buyer_email);
CREATE INDEX IF NOT EXISTS idx_ny_site_orders_base
  ON ny_site_orders (base_order_id);
CREATE INDEX IF NOT EXISTS idx_ny_site_orders_status
  ON ny_site_orders (status);

CREATE INDEX IF NOT EXISTS idx_ny_site_order_items_order
  ON ny_site_order_items (order_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ny_site_payments_provider_payment
  ON ny_site_payments (provider_payment_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ny_site_payments_provider_event
  ON ny_site_payments (provider_event_id)
  WHERE provider_event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ny_site_payments_order
  ON ny_site_payments (order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ny_site_certificates_status_expiry
  ON ny_site_certificates (status, expires_at);
CREATE INDEX IF NOT EXISTS idx_ny_site_certificates_activation
  ON ny_site_certificates (activation_deadline);

CREATE INDEX IF NOT EXISTS idx_ny_site_projects_status_window
  ON ny_site_projects (status, start_window_start);

CREATE INDEX IF NOT EXISTS idx_ny_site_consents_certificate
  ON ny_site_consents (certificate_id, document_code, document_version);
CREATE INDEX IF NOT EXISTS idx_ny_site_consents_order
  ON ny_site_consents (order_id);

CREATE INDEX IF NOT EXISTS idx_ny_site_cases_status
  ON ny_site_cases (status);

CREATE INDEX IF NOT EXISTS idx_ny_site_reminders_due
  ON ny_site_reminders (status, scheduled_at);

CREATE INDEX IF NOT EXISTS idx_ny_site_events_certificate
  ON ny_site_events (certificate_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ny_site_events_order
  ON ny_site_events (order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ny_site_audit_subject
  ON ny_site_audit_log (subject_type, subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ny_site_audit_org
  ON ny_site_audit_log (organization_id, created_at DESC);
