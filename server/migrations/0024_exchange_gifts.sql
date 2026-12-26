-- Frost Line Exchange (Winter 26): one row per order; snowflakes.spent holds the total
CREATE TABLE exchange_orders (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  event TEXT NOT NULL,
  item TEXT NOT NULL,
  price INTEGER NOT NULL,
  ordered INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX exchange_orders_user ON exchange_orders (user_id, event);

-- Frost Line gifts: one festive roll from one account to another, once per pair; opened by the receiver
CREATE TABLE gifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event TEXT NOT NULL,
  sender_id INTEGER NOT NULL,
  receiver_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  seed INTEGER NOT NULL,
  sent INTEGER NOT NULL,
  noted INTEGER,
  opened INTEGER,
  result TEXT,
  UNIQUE (event, sender_id, receiver_id)
);
CREATE INDEX gifts_receiver ON gifts (receiver_id, event);
