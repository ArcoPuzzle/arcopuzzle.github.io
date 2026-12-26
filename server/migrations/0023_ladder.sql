-- Frost Line Ladder (Winter 26): one row per account and rung; snowflakes are fixed by the first finish
CREATE TABLE ladder_results (
  user_id INTEGER NOT NULL,
  event TEXT NOT NULL,
  rung TEXT NOT NULL,
  puzzle_id TEXT NOT NULL,
  first_points INTEGER NOT NULL,
  first_percent INTEGER NOT NULL,
  points INTEGER NOT NULL,
  percent INTEGER NOT NULL,
  flakes INTEGER NOT NULL,
  layout TEXT NOT NULL,
  finished INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  PRIMARY KEY (user_id, event, rung)
) WITHOUT ROWID;

-- Snowflakes per account and event: earned on the Ladder, spent at the Exchange
CREATE TABLE snowflakes (
  user_id INTEGER NOT NULL,
  event TEXT NOT NULL,
  earned INTEGER NOT NULL DEFAULT 0,
  spent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, event)
) WITHOUT ROWID;
