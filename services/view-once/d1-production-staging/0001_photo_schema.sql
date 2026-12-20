CREATE TABLE IF NOT EXISTS view_once (
  pair TEXT NOT NULL, message TEXT NOT NULL, sender TEXT NOT NULL, recipient TEXT NOT NULL,
  born INTEGER NOT NULL, expires INTEGER NOT NULL, jpeg TEXT,
  PRIMARY KEY (pair, message)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS view_once_expiry ON view_once(expires);
