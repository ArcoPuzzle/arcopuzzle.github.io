import { OWNED_SOURCE_DAILY, TEMPERAMENTS, DEFAULT_RESIDENT_RARITY } from './config.js';
import { rollPerks, perksOfRow, perksFrom } from '../../js/core/perks.js';
import { withFestivePerk, neverPerks, fitFestive, UNIQUE_KINDS } from '../../js/core/festiveresidents.js';
import { freshRng, makeRng, mixSeed } from '../../js/core/rng.js';
import { rollPerk, rollTemperament } from '../../js/core/rewards.js';
import { residentRecord } from '../../js/core/roster.js';
import { rollLike, likeOf } from '../../js/core/likes.js';
import { layoutHomeFamily, puzzleHomeOf } from '../../js/core/puzzlehome.js';
import { aimNextTo } from '../../js/core/nextto.js';
import { isLadderKey } from '../../js/core/ladderrewards.js';
import { isPromoOrigin, SOURCE_PROMO } from '../../js/core/promo.js';
import { OWNED_CAPS, OWNED_PAGE } from '../../js/config.js';

export const HELD = 'held'; // owned status of a resident waiting for room
// Unopened Deliveries ahead of this one; past the cap it waits for room
const DELIVERY_HELD = `(SELECT COUNT(*) FROM deliveries AS ahead WHERE ahead.user_id = deliveries.user_id AND ahead.opened IS NULL
  AND (ahead.granted < deliveries.granted OR (ahead.granted = deliveries.granted AND ahead.id < deliveries.id))) >= ${OWNED_CAPS.deliveries}`;
const LIVING_STATUS = "status IN ('collection', 'arcology')"; // named, so the index skips former residents
const LIVING = `SELECT COUNT(*) FROM owned_residents WHERE user_id = ?1 AND ${LIVING_STATUS}`; // residents who count against the cap
// Waiting residents join the Collection, oldest first, as far as there is room
export const MOVE_IN_SQL = `UPDATE owned_residents SET status = 'collection' WHERE id IN (
  SELECT id FROM owned_residents WHERE user_id = ?1 AND status = '${HELD}' ORDER BY acquired, id
  LIMIT CASE WHEN EXISTS (SELECT 1 FROM owned_residents WHERE user_id = ?1 AND status = '${HELD}') THEN MAX(0, ${OWNED_CAPS.residents} - (${LIVING})) ELSE 0 END)`;

export const OWNED_RESIDENTS_SQL = 'SELECT * FROM owned_residents WHERE user_id = ?1 ORDER BY acquired, id';
// What a card, the filters and the counts need of a resident, without its traits; sorted after, since a sort reads every row again
const SHORT_COLUMNS = `id, seed, rarity, source, status, acquired, likes, perks, notice_at, json_extract(data, '$.name') AS name, json_extract(data, '$.looks') AS looks,
  json_extract(data, '$.exotic') AS exotic, json_extract(data, '$.event') AS event, json_extract(data, '$.festive') AS festive`;
export const SHORT_RESIDENTS_SQL = `SELECT ${SHORT_COLUMNS} FROM owned_residents WHERE user_id = ?1 AND status IN ('collection', 'arcology', '${HELD}')`;
// The Arcology screen: everyone outside the filed plan in short, the filed ones in full
export const SHORT_UNHOUSED_SQL = `SELECT ${SHORT_COLUMNS} FROM owned_residents WHERE user_id = ?1 AND status = 'collection'`;
export const HOUSED_RESIDENTS_SQL = "SELECT * FROM owned_residents WHERE user_id = ?1 AND status = 'arcology' ORDER BY acquired, id";
export const FORMER_COUNT_SQL = "SELECT COUNT(*) AS former FROM owned_residents WHERE user_id = ?1 AND status = 'former'";
// Former residents oldest first, a page after the last id shown
export const FORMER_PAGE_SQL = `SELECT * FROM owned_residents WHERE user_id = ?1 AND status = 'former' AND id > ?2 ORDER BY id LIMIT ${OWNED_PAGE + 1}`;
// Full rows by id; only the account's own come back
export const residentsByIdSql = (count) => `SELECT * FROM owned_residents WHERE +user_id = ?1 AND id IN (${Array.from({ length: count }, (_, index) => `?${index + 2}`).join(', ')}) ORDER BY acquired, id`;
export const NEIGHBOUR_POOL_SQL = 'SELECT id, status FROM owned_residents WHERE user_id = ?1 ORDER BY id'; // residents a next-to want may name
export const OWNED_PIECES_SQL = 'SELECT * FROM owned_pieces WHERE user_id = ?1 ORDER BY acquired, id';
export const OPEN_DELIVERIES_SQL = `SELECT id, granted, origin, ${DELIVERY_HELD} AS held FROM deliveries WHERE user_id = ?1 AND opened IS NULL ORDER BY granted, id`;
// Live counts against the caps: residents living here, unopened Deliveries, pieces
export const OWNED_COUNTS_SQL = `SELECT
  (${LIVING}) AS residents,
  (SELECT COUNT(*) FROM deliveries WHERE user_id = ?1 AND opened IS NULL) AS deliveries,
  (SELECT COUNT(*) FROM owned_pieces WHERE user_id = ?1) AS pieces`;
// A resident won at a full Collection waits for room
export const INSERT_RESIDENT_SQL = `INSERT INTO owned_residents (user_id, data, seed, rarity, source, perk, temperament, status, acquired, origin, perks, home_family, likes)
  VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, CASE WHEN (${LIVING}) < ${OWNED_CAPS.residents} THEN 'collection' ELSE '${HELD}' END, ?8, ?9, ?10, ?11, ?12) RETURNING *`;
// A won Delivery is stored once per origin, always; past the cap it waits for room
export const GRANT_DELIVERY_SQL = 'INSERT OR IGNORE INTO deliveries (user_id, contents, granted, origin) VALUES (?1, ?2, ?3, ?4)';
export const DELIVERY_OF_SQL = `SELECT id, opened, opened IS NULL AND ${DELIVERY_HELD} AS held FROM deliveries WHERE user_id = ?1 AND origin = ?2`;
export const DELIVERY_ROW_SQL = `SELECT *, opened IS NULL AND ${DELIVERY_HELD} AS held FROM deliveries WHERE id = ?1 AND user_id = ?2`;
export const INSERT_DELIVERY_SQL = 'INSERT INTO deliveries (user_id, contents, granted, origin) VALUES (?1, ?2, ?3, ?4) RETURNING id, granted';
export const INSERT_PIECE_SQL = `INSERT INTO owned_pieces (user_id, family, fp, rarity, seed, quirk, acquired, delivery_id, festive)
  VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9) RETURNING *`;

// A Ladder rung's reward key is its own origin (Frost Line)
export const rewardOrigin = (date) => (isLadderKey(date) ? date : `daily:${date}`);
// Milk and cookies rewards (Frost Line): their own origin, once per Daily
export const frostOrigin = (date) => `frost:${date}`;
// Kinds of one an account already has (Santa, the Humbug): never rolled again (Run FL1)
export const UNIQUE_OWNED_SQL = `SELECT DISTINCT json_extract(data, '$.festive') AS festive FROM owned_residents WHERE user_id = ?1 AND json_extract(data, '$.festive') IN (${UNIQUE_KINDS.map((kind) => `'${kind}'`).join(', ')})`;
// Perks of the living Gift Wrappers only; the words match the index in 0029
export const WRAPPERS_SQL = `SELECT perks FROM owned_residents WHERE user_id = ?1 AND (instr(perks, '"giftwrapper"') > 0) = 1 AND +${LIVING_STATUS}`;
export const uniqueOwned = (result) => result.results.map((row) => row.festive);
// A winter seed packet makes its crop known; an earlier find keeps its date
export const SEED_PACKET_SQL = 'INSERT INTO crop_discoveries (user_id, crop, found_at, tries, last_try) VALUES (?1, ?2, ?3, 0, NULL) ON CONFLICT(user_id, crop) DO UPDATE SET found_at = COALESCE(found_at, excluded.found_at)';
export const SEED_KNOWN_SQL = 'SELECT 1 AS known FROM crop_discoveries WHERE user_id = ?1 AND crop = ?2 AND found_at IS NOT NULL';
export const FROST_RESIDENT_OF_SQL = 'SELECT id, status FROM owned_residents WHERE user_id = ?1 AND origin = ?2';
const FROST_TRAIT_SALT = 0x2b7d41; // perk placeholder and temperament of the cookies resident

// Bind values for INSERT_RESIDENT_SQL from the cookies' festive resident, granted on its own like the Permit Delivery
export function frostResidentRow(userId, resident, now, origin, pool = [], source = OWNED_SOURCE_DAILY) {
  const record = aimNextTo({ ...residentRecord(resident, null), start: null, home: null, rarity: resident.rarity, source, collected: now }, pool);
  const rng = makeRng(mixSeed(resident.looks >>> 0, FROST_TRAIT_SALT));
  const perk = rollPerk(rng, resident.rarity);
  const temperament = rollTemperament(rng, resident.rarity);
  const perks = withFestivePerk(rollPerks(record.looks, resident.rarity, null, { values: freshRng(), never: neverPerks(record.festive) }), { ...record, rarity: resident.rarity }, record.looks);
  return [userId, JSON.stringify(record), record.looks, resident.rarity, source, JSON.stringify(perk), temperament, now, origin, JSON.stringify(perks), puzzleHomeOf(null, record.looks), rollLike(record.looks)];
}

// Owned resident as the browser sees it: a Common's rule stays hidden; a rarer one's temperament word shows, its rule once revealed
export function ownedResidentView(row) {
  const word = row.rarity !== DEFAULT_RESIDENT_RARITY && TEMPERAMENTS.includes(row.temperament);
  return {
    id: row.id, record: { ...JSON.parse(row.data), rarity: row.rarity, source: row.source, collected: row.acquired, homeFamily: puzzleHomeOf(row.home_family, row.seed) }, rarity: row.rarity, source: row.source,
    perk: row.perk ? JSON.parse(row.perk) : null, perks: perksOfRow(row), status: row.status, acquired: row.acquired, left: row.left_at ?? null, legacy: !!row.legacy,
    notice: row.notice_at ?? null, leaves: row.leaves_at ?? null, grace: !!row.grace_used, warned: !!row.warned, likes: likeOf(row.likes),
    ...(word ? { temperament: row.temperament, revealed: !!row.revealed } : {}),
  };
}

// Oldest first, the order the full lists come in
export const byAge = (first, second) => first.acquired - second.acquired || first.id - second.id;

// The same resident in short: no traits, rule or temperament; the browser asks for the rest as cards come into view
export const shortResidentView = (row) => ({
  id: row.id, name: row.name, looks: row.looks, rarity: row.rarity, source: row.source, status: row.status, acquired: row.acquired, perks: perksFrom(row.perks, row.festive), likes: likeOf(row.likes), notice: row.notice_at ?? null,
  ...Object.fromEntries(['exotic', 'event', 'festive'].filter((field) => row[field] !== null && row[field] !== undefined).map((field) => [field, row[field]])),
});

export const pieceView = (row) => ({ id: row.id, family: row.family, fp: row.fp, rarity: row.rarity, seed: row.seed, quirk: row.quirk ?? null, skin: row.skin_id ?? null, acquired: row.acquired, ...(row.festive ? { fv: row.festive } : {}), ...(row.look ? { es: row.look } : {}), ...(isPromoOrigin(row.origin) ? { from: SOURCE_PROMO } : {}) });

// Unopened Delivery: its id, date and where it came from, never its contents
export const deliveryView = (row) => ({ id: row.id, granted: row.granted, ...(row.origin ? { origin: row.origin } : {}), ...(row.held ? { held: true } : {}) });

// Records of the residents a reward offers, kept with it for the pick, with the kind of home each lived in
export function offerRecords(puzzle, rolls, layout = null) {
  const offered = new Set(rolls.residents.filter((row) => row.offered).map((row) => row.id));
  return Object.fromEntries(puzzle.residents.filter((resident) => offered.has(resident.id)).map((resident) => [resident.id, { ...fitFestive(residentRecord(resident, null)), homeFamily: layoutHomeFamily(puzzle, layout, resident.id) }]));
}

// Bind values for INSERT_RESIDENT_SQL from a picked offer; lived: the puzzle home looked up for offers older than it
// pool: the player's residents a next-to want may name (neighbourPool)
export function offerRow(userId, rolls, offers, choice, now, origin, lived = null, pool = []) {
  const row = rolls.residents.find((entry) => entry.id === choice);
  const { homeFamily, ...offer } = offers[choice];
  const record = aimNextTo({ ...offer, start: null, home: null, rarity: row.rarity, source: OWNED_SOURCE_DAILY, collected: now }, pool);
  return [userId, JSON.stringify(record), record.looks, row.rarity, OWNED_SOURCE_DAILY, JSON.stringify(row.perk), row.temperament, now, origin, JSON.stringify(withFestivePerk(rollPerks(record.looks, row.rarity, record.exotic || null, { values: freshRng(), never: neverPerks(record.festive) }), { ...record, rarity: row.rarity }, record.looks)), puzzleHomeOf(homeFamily ?? lived, record.looks), rollLike(record.looks)];
}
