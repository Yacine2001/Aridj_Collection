-- Aridj Collection — Packers DZ (Ecotrack) courier tracking migration
-- Idempotent: rebuilds `orders` with the courier columns added, preserving all
-- existing rows/data, so re-running this file is always safe.
-- (SQLite/D1 has no ADD COLUMN IF NOT EXISTS; wrangler also tracks applied
--  migrations, and this rebuild pattern makes manual replays harmless too.)

CREATE TABLE IF NOT EXISTS orders_packers_new (
  id TEXT PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  wilaya_code INTEGER NOT NULL,
  wilaya_name TEXT NOT NULL DEFAULT '',
  commune TEXT NOT NULL DEFAULT '',
  address TEXT DEFAULT '',
  delivery_type TEXT NOT NULL DEFAULT 'home',
  delivery_fee_dzd INTEGER NOT NULL DEFAULT 0,
  total_dzd INTEGER NOT NULL DEFAULT 0,
  items_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  tracking_code TEXT,
  courier_provider TEXT,
  courier_status TEXT,
  dispatched_at TEXT,
  label_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO orders_packers_new
  (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address,
   delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at)
SELECT
  id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address,
  delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at
FROM orders;

DROP TABLE orders;
ALTER TABLE orders_packers_new RENAME TO orders;

CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_tracking ON orders(tracking_code);
