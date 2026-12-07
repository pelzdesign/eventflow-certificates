ALTER TABLE ny_site_orders ADD COLUMN is_self_gift INTEGER NOT NULL DEFAULT 0
  CHECK (is_self_gift IN (0, 1));

ALTER TABLE ny_site_orders ADD COLUMN self_note TEXT;
