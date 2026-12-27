-- Last seen per account and one row per Eastern day an account was active, for the admin page
ALTER TABLE users ADD COLUMN last_seen INTEGER;
CREATE TABLE activity_days (
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (user_id, day)
) WITHOUT ROWID;
CREATE INDEX activity_days_day ON activity_days (day);

-- Earlier activity from sign-ups and ranked Dailies, Eastern dates read as UTC minus 5 hours
INSERT OR IGNORE INTO activity_days (user_id, day) SELECT id, date(created / 1000 - 18000, 'unixepoch') FROM users;
INSERT OR IGNORE INTO activity_days (user_id, day) SELECT user_id, puzzle_date FROM results WHERE ranked = 1;
UPDATE users SET last_seen = MAX(created, COALESCE((SELECT MAX(submitted) FROM results WHERE results.user_id = users.id), 0));
