-- Promotional codes, one claim per account and code, and Core skins kept for good
-- starts and ends are Eastern dates, both included; event ties a code to a live event instead
CREATE TABLE promo_codes (
  code TEXT PRIMARY KEY,
  reward TEXT NOT NULL,
  event TEXT,
  starts TEXT,
  ends TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created INTEGER NOT NULL
);
CREATE TABLE promo_claims (
  user_id INTEGER NOT NULL,
  code TEXT NOT NULL,
  claimed INTEGER NOT NULL,
  result TEXT,
  PRIMARY KEY (user_id, code)
) WITHOUT ROWID;
CREATE TABLE owned_core_skins (
  user_id INTEGER NOT NULL,
  skin TEXT NOT NULL,
  origin TEXT NOT NULL,
  acquired INTEGER NOT NULL,
  PRIMARY KEY (user_id, skin)
) WITHOUT ROWID;
-- Where a piece came from, when it was not a Delivery or an order
ALTER TABLE owned_pieces ADD COLUMN origin TEXT;

INSERT INTO promo_codes (code, reward, event, created) VALUES ('FROSTLINE26', '["festive-module","festive-resident","skin:frostline"]', 'frostline', unixepoch() * 1000);
