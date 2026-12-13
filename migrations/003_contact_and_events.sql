-- The contact inbox and the measurement fields used by backend/site.mjs.
CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE shipsite_events ADD COLUMN created_at INTEGER;
ALTER TABLE shipsite_events ADD COLUMN consent_given INTEGER NOT NULL DEFAULT 0;
ALTER TABLE shipsite_events ADD COLUMN user_agent TEXT;
ALTER TABLE shipsite_events ADD COLUMN ip TEXT;
