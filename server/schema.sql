-- Runs on every server startup, so statements must be idempotent
-- (e.g. CREATE TABLE IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY,
  filename TEXT NOT NULL,
  size INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
  reason TEXT,
  content TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS analyses (
  id INTEGER PRIMARY KEY,
  instruction TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
  reason TEXT,
  documents TEXT NOT NULL, -- JSON: per-document results
  combined TEXT,           -- JSON: combined result
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
