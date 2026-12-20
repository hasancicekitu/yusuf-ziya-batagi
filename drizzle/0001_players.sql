-- Stable internal IDs. Room nicknames and seat keys are never login identities.
CREATE TABLE accounts (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(id)) > 0),
  created_at_ms INTEGER NOT NULL
) STRICT;
--> statement-breakpoint
-- Only verified provider/subject pairs belong here. No tokens or passwords.
CREATE TABLE account_identities (
  issuer TEXT NOT NULL CHECK(length(trim(issuer)) > 0),
  subject TEXT NOT NULL CHECK(length(trim(subject)) > 0),
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  PRIMARY KEY (issuer, subject)
) STRICT;
--> statement-breakpoint
CREATE INDEX account_identities_owner ON account_identities(account_id);
--> statement-breakpoint
CREATE TABLE player_profiles (
  account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK(display_name = trim(display_name) AND length(display_name) BETWEEN 1 AND 14),
  avatar_key TEXT,
  updated_at_ms INTEGER NOT NULL
) STRICT;
--> statement-breakpoint
-- Personal achievements are independent of team rating.
CREATE TABLE player_stats (
  account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  wins INTEGER NOT NULL DEFAULT 0 CHECK(wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK(losses >= 0),
  draws INTEGER NOT NULL DEFAULT 0 CHECK(draws >= 0),
  win_streak INTEGER NOT NULL DEFAULT 0 CHECK(win_streak >= 0),
  best_win_streak INTEGER NOT NULL DEFAULT 0 CHECK(best_win_streak BETWEEN win_streak AND wins),
  bids INTEGER NOT NULL DEFAULT 0 CHECK(bids >= 0),
  bids_won INTEGER NOT NULL DEFAULT 0 CHECK(bids_won BETWEEN 0 AND bids),
  cuts INTEGER NOT NULL DEFAULT 0 CHECK(cuts >= 0),
  cuts_won INTEGER NOT NULL DEFAULT 0 CHECK(cuts_won BETWEEN 0 AND cuts),
  nil_calls INTEGER NOT NULL DEFAULT 0 CHECK(nil_calls >= 0),
  nil_won INTEGER NOT NULL DEFAULT 0 CHECK(nil_won BETWEEN 0 AND nil_calls)
) STRICT;
--> statement-breakpoint
CREATE TABLE player_ratings (
  account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  elo INTEGER NOT NULL DEFAULT 1000,
  peak_elo INTEGER NOT NULL DEFAULT 1000 CHECK(peak_elo >= elo),
  rated_matches INTEGER NOT NULL DEFAULT 0 CHECK(rated_matches >= 0)
) STRICT;
--> statement-breakpoint
CREATE INDEX player_ranking ON player_ratings(elo DESC, account_id) WHERE rated_matches > 0;
