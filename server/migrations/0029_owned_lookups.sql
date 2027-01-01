-- Gift Wrapper holders and kinds of one, found without reading every resident
CREATE INDEX IF NOT EXISTS owned_residents_wrappers ON owned_residents (user_id, instr(perks, '"giftwrapper"') > 0);
CREATE INDEX IF NOT EXISTS owned_residents_festive ON owned_residents (user_id, json_extract(data, '$.festive'));
