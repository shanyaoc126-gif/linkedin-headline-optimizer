-- Align the applied starter tables with the approved Worker contract.
ALTER TABLE usage_counters RENAME TO legacy_usage_counters;
CREATE TABLE usage_counters (
  visitor_or_account_id TEXT NOT NULL,
  period TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (visitor_or_account_id, period)
);

ALTER TABLE subscriptions RENAME TO legacy_subscriptions;
CREATE TABLE subscriptions (
  account_id TEXT PRIMARY KEY,
  tier TEXT NOT NULL DEFAULT 'free',
  billing_period TEXT NOT NULL DEFAULT 'none',
  status TEXT NOT NULL DEFAULT 'active',
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  stripe_session_id TEXT,
  current_period_start INTEGER,
  current_period_end INTEGER,
  renews_at INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_subscriptions_stripe_subscription ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_stripe_customer ON subscriptions(stripe_customer_id);
CREATE INDEX idx_subscriptions_session ON subscriptions(stripe_session_id);

ALTER TABLE generations ADD COLUMN input_text TEXT;
ALTER TABLE generations ADD COLUMN output_json TEXT;
ALTER TABLE generations ADD COLUMN delete_after INTEGER;
CREATE INDEX idx_generations_delete_after ON generations(delete_after);

CREATE TABLE shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_contact_messages_created_at ON shipsite_contact_messages(created_at);

CREATE TABLE contact_rate_limits (
  visitor_id TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE shipsite_events ADD COLUMN path TEXT;
ALTER TABLE shipsite_events ADD COLUMN props TEXT;
ALTER TABLE shipsite_events ADD COLUMN sid TEXT;
CREATE INDEX idx_shipsite_events_created_at ON shipsite_events(created_at);
