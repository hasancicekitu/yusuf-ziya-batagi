CREATE TABLE player_handles (
  normalized_name TEXT PRIMARY KEY NOT NULL CHECK(length(normalized_name) BETWEEN 1 AND 14),
  account_id TEXT NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE
) STRICT;
