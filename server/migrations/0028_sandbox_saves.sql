-- Sandbox builds a player keeps to come back to, a few slots each
CREATE TABLE sandbox_saves (
  user_id INTEGER NOT NULL,
  slot INTEGER NOT NULL,
  data TEXT NOT NULL,
  modules INTEGER NOT NULL,
  saved INTEGER NOT NULL,
  PRIMARY KEY (user_id, slot)
);
