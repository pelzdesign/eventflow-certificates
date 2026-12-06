-- Brief answers captured during certificate activation.
-- These are optional at the schema level so existing projects remain valid.

ALTER TABLE ny_site_projects ADD COLUMN project_type TEXT
  CHECK (project_type IS NULL OR project_type IN ('landing', 'site', 'catalog', 'other'));

ALTER TABLE ny_site_projects ADD COLUMN materials_status TEXT
  CHECK (materials_status IS NULL OR materials_status IN ('yes', 'no', 'progress'));
