ALTER TABLE contact_messages ADD COLUMN name TEXT;
ALTER TABLE contact_messages ADD COLUMN topic TEXT;
ALTER TABLE contact_messages ADD COLUMN website TEXT;
ALTER TABLE contact_messages ADD COLUMN user_id TEXT;
ALTER TABLE contact_messages ADD COLUMN ip_hash TEXT;
CREATE INDEX IF NOT EXISTS idx_contact_messages_ip_created
  ON contact_messages(ip_hash, created_at);
