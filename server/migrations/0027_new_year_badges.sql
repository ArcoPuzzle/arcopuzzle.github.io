-- New Year 2027 ticket, given only by its code, and the two First Landmark plaques
INSERT INTO badges (id, name, description, art, colour, created, style) VALUES
  ('new-year-27', 'New Year 2027', 'Was here for the first days of 2027.', 'new-year-27', '#7a2f86', unixepoch() * 1000, 'ticket'),
  ('first-landmark-module', 'First Landmark, Module', 'The first player ever to receive a Landmark module.', 'first-landmark-module', '#c08a1e', unixepoch() * 1000, 'plaque'),
  ('first-landmark-resident', 'First Landmark, Resident', 'The first player ever to receive a Landmark resident.' || char(10) || 'May you find it in your heart to one day stop hating carolers.', 'first-landmark-resident', '#c08a1e', unixepoch() * 1000, 'plaque');

-- An owned piece's event look, such as the New Year market stall; drawn only
ALTER TABLE owned_pieces ADD COLUMN look TEXT;

-- Plaques belong to one player each: the module to #000-003, the resident to #000-006
CREATE TRIGGER first_landmark_insert BEFORE INSERT ON user_badges
WHEN (NEW.badge_id = 'first-landmark-module' AND NEW.user_id != 3) OR (NEW.badge_id = 'first-landmark-resident' AND NEW.user_id != 6)
BEGIN
  SELECT RAISE(ABORT, 'exclusive-badge');
END;
CREATE TRIGGER first_landmark_update BEFORE UPDATE OF user_id, badge_id ON user_badges
WHEN (NEW.badge_id = 'first-landmark-module' AND NEW.user_id != 3) OR (NEW.badge_id = 'first-landmark-resident' AND NEW.user_id != 6)
BEGIN
  SELECT RAISE(ABORT, 'exclusive-badge');
END;

-- The ticket needs a claimed code that gives it
CREATE TRIGGER new_year_badge_insert BEFORE INSERT ON user_badges
WHEN NEW.badge_id = 'new-year-27' AND NOT EXISTS (SELECT 1 FROM promo_claims JOIN promo_codes ON promo_codes.code = promo_claims.code WHERE promo_claims.user_id = NEW.user_id AND promo_codes.reward LIKE '%badge:new-year-27%')
BEGIN
  SELECT RAISE(ABORT, 'exclusive-badge');
END;
