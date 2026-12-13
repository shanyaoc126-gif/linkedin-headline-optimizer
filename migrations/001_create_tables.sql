-- LinkedIn Headline Optimizer: the tables the Worker's own routes store in
-- (backend contract, data_stores). Applied with
--   npx wrangler d1 migrations apply DB --env preview --remote
-- and again with --env production.

-- Google sign-in: one row per Google account, one per live session.
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

-- Metering: one row per account per period. A subscription's period is
-- "YYYY-MM" (the month's cloud generations); a credit pack's is "pack".
CREATE TABLE IF NOT EXISTS usage_counters (
  visitor_or_account_id TEXT NOT NULL,
  period TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (visitor_or_account_id, period)
);

-- One row per purchase (a checkout session); tier 'pro'/'pro-annual' are
-- subscriptions with a renews_at, 'pack' is a one-time credit pack.
CREATE TABLE IF NOT EXISTS subscriptions (
  account_id TEXT NOT NULL,
  purchase_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  billing_period TEXT NOT NULL,
  status TEXT NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  renews_at INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_account ON subscriptions(account_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_sub ON subscriptions(stripe_subscription_id);

-- Paid cloud generations: the input and the answer, deleted on the
-- write-sweep once delete_after has passed (7 days).
CREATE TABLE IF NOT EXISTS generations (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  input_text TEXT,
  output_json TEXT,
  created_at INTEGER NOT NULL,
  delete_after INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_generations_delete_after ON generations(delete_after);

-- The contact form's inbox (platform schema).
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT,
  message TEXT,
  path TEXT,
  created_at TEXT NOT NULL
);

-- The page's own event record (POST /api/_site/events). In aggregate mode
-- sid arrives empty and stays empty.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred ON shipsite_events(occurred_at);
