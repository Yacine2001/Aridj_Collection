-- Aridj Collection — courier geography synced from Packers DZ (Ecotrack)
-- Communes + stop desks are persisted by the rate-sync route so the public
-- checkout can load them from D1 (GET /api/communes, GET /api/desks).
-- Idempotent: CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS communes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wilaya_code INTEGER NOT NULL,
  name TEXT NOT NULL,
  code_postal TEXT NOT NULL DEFAULT '',
  has_stopdesk INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (wilaya_code, name)
);

CREATE INDEX IF NOT EXISTS idx_communes_wilaya ON communes (wilaya_code, is_active, name);

CREATE TABLE IF NOT EXISTS stop_desks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wilaya_code INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  commune TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  map_url TEXT NOT NULL DEFAULT '',
  code_postal TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_desks_wilaya ON stop_desks (wilaya_code, is_active);
