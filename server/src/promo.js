import { isPromoOrigin, SOURCE_PROMO } from '../../js/core/promo.js';

// Promotional codes in D1 (Run FL3)
export const CODE_ROW_SQL = 'SELECT code, reward, event, starts, ends, active FROM promo_codes WHERE code = ?1';
export const CLAIMED_SQL = 'SELECT 1 AS claimed FROM promo_claims WHERE user_id = ?1 AND code = ?2';
// A second claim breaks the primary key, so its whole batch is dropped
export const CLAIM_SQL = 'INSERT INTO promo_claims (user_id, code, claimed) VALUES (?1, ?2, ?3)';
export const CLAIM_RESULT_SQL = 'UPDATE promo_claims SET result = ?3 WHERE user_id = ?1 AND code = ?2';
export const PROMO_PIECE_SQL = `INSERT INTO owned_pieces (user_id, family, fp, rarity, seed, quirk, acquired, delivery_id, festive, origin, look)
  VALUES (?1, ?2, ?3, ?4, ?5, NULL, ?6, NULL, ?7, ?8, ?9) RETURNING *`;
export const CORE_SKIN_SQL = 'INSERT OR IGNORE INTO owned_core_skins (user_id, skin, origin, acquired) VALUES (?1, ?2, ?3, ?4)';
export const CORE_SKINS_SQL = 'SELECT skin, origin, acquired FROM owned_core_skins WHERE user_id = ?1 ORDER BY acquired, skin';

export const coreSkinView = (row) => ({ skin: row.skin, acquired: row.acquired, ...(isPromoOrigin(row.origin) ? { from: SOURCE_PROMO } : {}) });
