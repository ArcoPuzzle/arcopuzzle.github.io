-- Frost Line (Winter 26): the festive module id an owned piece was built as
ALTER TABLE owned_pieces ADD COLUMN festive TEXT;

-- The Frost Line badge: a frozen bottle cap pin, granted only while the event runs
INSERT INTO badges (id, name, description, art, colour, created, style)
VALUES ('frost-line', 'The Frost Line', 'Played the Frost Line, Winter 26.', 'frost-line', '#3d6f99', CAST(strftime('%s', 'now') AS INTEGER) * 1000, 'pin');
