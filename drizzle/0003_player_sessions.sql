CREATE TABLE player_sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_ms INTEGER NOT NULL
) STRICT;
--> statement-breakpoint
CREATE INDEX session_expiry ON player_sessions(expires_ms);
--> statement-breakpoint
CREATE INDEX sessions_by_player ON player_sessions(account_id);
