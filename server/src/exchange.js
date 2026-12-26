// Frost Line Exchange and gifts on the Worker (Run E4): SQL only; rules live in js/core/exchange.js and js/core/gifts.js
// An order goes in only while the balance covers it; the spend and the grant follow only when it did
export const ORDER_SQL = `INSERT INTO exchange_orders (token, user_id, event, item, price, ordered)
  SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT earned - spent FROM snowflakes WHERE user_id = ?2 AND event = ?3) >= ?5`;
export const SPEND_SQL = 'UPDATE snowflakes SET spent = spent + ?3 WHERE user_id = ?1 AND event = ?2 AND EXISTS (SELECT 1 FROM exchange_orders WHERE token = ?4)';
export const ORDER_PIECE_SQL = `INSERT INTO owned_pieces (user_id, family, fp, rarity, seed, quirk, acquired, delivery_id, festive)
  SELECT ?1, ?2, ?3, ?4, ?5, NULL, ?6, NULL, ?7 WHERE EXISTS (SELECT 1 FROM exchange_orders WHERE token = ?8) RETURNING *`;
export const ORDER_SEED_SQL = `INSERT INTO crop_discoveries (user_id, crop, found_at, tries, last_try)
  SELECT ?1, ?2, ?3, 0, NULL WHERE EXISTS (SELECT 1 FROM exchange_orders WHERE token = ?4)
  ON CONFLICT(user_id, crop) DO UPDATE SET found_at = COALESCE(found_at, excluded.found_at)`;
export const ORDER_OF_SQL = 'SELECT item, price FROM exchange_orders WHERE token = ?1';
export const TAGS_BOUGHT_SQL = "SELECT COUNT(*) AS bought FROM exchange_orders WHERE user_id = ?1 AND event = ?2 AND item = 'tag'";
export const SNOW_MACHINE_OWNED_SQL = 'SELECT COUNT(*) AS owned FROM owned_pieces WHERE user_id = ?1 AND festive = ?2';
export const SEEDS_KNOWN_SQL = 'SELECT crop FROM crop_discoveries WHERE user_id = ?1 AND found_at IS NOT NULL';

// Gifts: a send goes in only while the sender has a tag left; once per pair by the table's key
export const GIFT_SEND_SQL = `INSERT INTO gifts (event, sender_id, receiver_id, kind, seed, sent)
  SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT COUNT(*) FROM gifts WHERE event = ?1 AND sender_id = ?2) < ?7 RETURNING id`;
export const GIFTS_SENT_SQL = 'SELECT gifts.receiver_id, gifts.kind, gifts.sent, users.username FROM gifts LEFT JOIN users ON users.id = gifts.receiver_id WHERE gifts.event = ?1 AND gifts.sender_id = ?2 ORDER BY gifts.id';
export const GIFTS_RECEIVED_SQL = 'SELECT gifts.*, users.username AS sender FROM gifts LEFT JOIN users ON users.id = gifts.sender_id WHERE gifts.event = ?1 AND gifts.receiver_id = ?2 ORDER BY gifts.id';
export const GIFT_ROW_SQL = 'SELECT gifts.*, users.username AS sender FROM gifts LEFT JOIN users ON users.id = gifts.sender_id WHERE gifts.id = ?1 AND gifts.receiver_id = ?2';
export const GIFT_OPENED_SQL = 'UPDATE gifts SET opened = ?3, result = ?4, noted = COALESCE(noted, ?3) WHERE id = ?1 AND receiver_id = ?2 AND opened IS NULL';
export const GIFTS_NOTED_SQL = 'UPDATE gifts SET noted = ?3 WHERE event = ?1 AND receiver_id = ?2 AND noted IS NULL';
export const USER_BY_ID_SQL = 'SELECT id, username FROM users WHERE id = ?1';
export const USER_BY_NAME_SQL = 'SELECT id, username FROM users WHERE username_key = ?1';

// A received gift as the desk sees it: the roll stays hidden until opened
export const receivedView = (row, playerId) => ({ id: row.id, from: row.sender || null, fromId: playerId(row.sender_id), kind: row.kind, sent: row.sent, fresh: row.noted === null || row.noted === undefined, opened: row.opened ?? null, result: row.result ? JSON.parse(row.result) : null });
export const sentView = (row, playerId) => ({ to: row.username || null, toId: playerId(row.receiver_id), kind: row.kind, sent: row.sent });
