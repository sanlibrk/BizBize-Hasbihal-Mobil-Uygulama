CREATE TABLE IF NOT EXISTS photo_revocations (
  kind TEXT NOT NULL CHECK(kind IN ('pair','account')), id TEXT NOT NULL,
  requested_at INTEGER NOT NULL, last_attempt INTEGER, finished_at INTEGER,
  PRIMARY KEY(kind,id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS photo_revocations_pending ON photo_revocations(COALESCE(last_attempt,0),requested_at,kind,id) WHERE finished_at IS NULL;
CREATE INDEX IF NOT EXISTS view_once_live_sender ON view_once(sender,pair,message) WHERE jpeg IS NOT NULL;
CREATE INDEX IF NOT EXISTS view_once_live_recipient ON view_once(recipient,pair,message) WHERE jpeg IS NOT NULL;
CREATE INDEX IF NOT EXISTS view_once_live_expiry ON view_once(expires,pair,message) WHERE jpeg IS NOT NULL;
