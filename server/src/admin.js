import { ADMIN_PLAYER_ID, ADMIN_PAGE_SIZE, ADMIN_DAYS, ADMIN_PLAYER_DAILIES, LAST_SEEN_STEP_MS, RETURN_WINDOW_DAYS, DAY_MS } from './config.js';
import { residentKey, filedScores, capacityOf } from '../../js/core/arcology.js';
import { formatPlayerId, parsePlayerId } from '../../js/core/playerid.js';
import { livePlan, parsed } from './arcology.js';

// Only #000-002 may read the admin routes
export const isAdmin = (user) => !!user && user.id === ADMIN_PLAYER_ID;

// Last seen and today's activity row, written at most once per step
export const SEEN_SQL = 'UPDATE users SET last_seen = ?2 WHERE id = ?1';
export const ACTIVE_DAY_SQL = 'INSERT OR IGNORE INTO activity_days (user_id, day) VALUES (?1, ?2)';
export const seenDue = (row, now) => !row.last_seen || now - row.last_seen >= LAST_SEEN_STEP_MS;

// A date string some days away
export const dayShift = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') + days * DAY_MS).toISOString().slice(0, 10);

const FIRSTS = 'SELECT user_id, MIN(day) AS first FROM activity_days GROUP BY user_id';
const OVERVIEW_SQL = {
  accounts: 'SELECT COUNT(*) AS n FROM users',
  signups: `SELECT first AS day, COUNT(*) AS n FROM (${FIRSTS}) WHERE first >= ?1 GROUP BY first`,
  active: 'SELECT day, COUNT(*) AS n FROM activity_days WHERE day >= ?1 GROUP BY day',
  activeWeek: 'SELECT COUNT(DISTINCT user_id) AS n FROM activity_days WHERE day >= ?1',
  dailies: 'SELECT puzzle_date AS day, COUNT(*) AS n, AVG(percent) AS average FROM results WHERE ranked = 1 AND verified >= 0 AND puzzle_date >= ?1 GROUP BY puzzle_date',
  dailyTotals: 'SELECT COUNT(*) AS n, AVG(percent) AS average FROM results WHERE ranked = 1 AND verified >= 0',
  returning: `SELECT
      COALESCE(SUM(f.first < ?1), 0) AS nextAsked,
      COALESCE(SUM(f.first < ?1 AND EXISTS (SELECT 1 FROM activity_days a WHERE a.user_id = f.user_id AND a.day = date(f.first, '+1 day'))), 0) AS nextBack,
      COALESCE(SUM(f.first <= ?2), 0) AS weekAsked,
      COALESCE(SUM(f.first <= ?2 AND EXISTS (SELECT 1 FROM activity_days a WHERE a.user_id = f.user_id AND a.day > f.first AND a.day <= date(f.first, '+${RETURN_WINDOW_DAYS} day'))), 0) AS weekBack
    FROM (${FIRSTS}) f`,
  filed: 'SELECT COUNT(*) AS n FROM arcologies WHERE filed IS NOT NULL',
  residents: 'SELECT rarity, COUNT(*) AS n FROM owned_residents GROUP BY rarity',
};
const FROST_SQL = {
  rungs: 'SELECT COUNT(*) AS n, COUNT(DISTINCT user_id) AS players FROM ladder_results WHERE event = ?1',
  flakes: 'SELECT COALESCE(SUM(earned), 0) AS earned, COALESCE(SUM(spent), 0) AS spent FROM snowflakes WHERE event = ?1',
  orders: 'SELECT COUNT(*) AS n FROM exchange_orders WHERE event = ?1',
  gifts: 'SELECT COUNT(*) AS n FROM gifts WHERE event = ?1',
};

const countsBy = (rows, key) => Object.fromEntries(rows.map((row) => [row[key], row.n]));
const rounded = (value) => (value === null || value === undefined ? null : Math.round(value));

// Whole-game numbers; frost is the event id while it runs, else null
export async function overview(db, today, frost) {
  const since = dayShift(today, 1 - ADMIN_DAYS);
  const week = dayShift(today, 1 - RETURN_WINDOW_DAYS);
  const statements = [
    db.prepare(OVERVIEW_SQL.accounts),
    db.prepare(OVERVIEW_SQL.signups).bind(since),
    db.prepare(OVERVIEW_SQL.active).bind(since),
    db.prepare(OVERVIEW_SQL.activeWeek).bind(week),
    db.prepare(OVERVIEW_SQL.dailies).bind(since),
    db.prepare(OVERVIEW_SQL.dailyTotals),
    db.prepare(OVERVIEW_SQL.returning).bind(today, dayShift(today, -RETURN_WINDOW_DAYS)),
    db.prepare(OVERVIEW_SQL.filed),
    db.prepare(OVERVIEW_SQL.residents),
    ...(frost ? Object.values(FROST_SQL).map((sql) => db.prepare(sql).bind(frost)) : []),
  ];
  const [accounts, signups, active, activeWeek, dailies, dailyTotals, returning, filed, residents, ...frostRows] = (await db.batch(statements)).map((answer) => answer.results);
  const signed = countsBy(signups, 'day');
  const seen = countsBy(active, 'day');
  const played = Object.fromEntries(dailies.map((row) => [row.day, row]));
  // Newest day first, every day listed even when empty
  const days = Array.from({ length: ADMIN_DAYS }, (_, back) => {
    const day = dayShift(today, -back);
    return { day, signups: signed[day] || 0, active: seen[day] || 0, dailies: played[day] ? played[day].n : 0, average: played[day] ? rounded(played[day].average) : null };
  });
  const [rungs, flakes, orders, gifts] = frostRows.map((rows) => rows[0]);
  return {
    today,
    accounts: accounts[0].n,
    activeToday: seen[today] || 0,
    activeWeek: activeWeek[0].n,
    dailiesPlayed: dailyTotals[0].n,
    averagePercent: rounded(dailyTotals[0].average),
    returning: returning[0],
    arcologiesFiled: filed[0].n,
    residents: countsBy(residents, 'rarity'),
    days,
    frost: frost ? { event: frost, rungs: rungs.n, climbers: rungs.players, snowflakesEarned: flakes.earned, snowflakesSpent: flakes.spent, orders: orders.n, gifts: gifts.n } : null,
  };
}

// Search by name part or player id, a page at a time
const PLAYERS_SQL = `SELECT users.id, users.username, users.created, users.last_seen, COALESCE(user_stats.played, 0) AS played
  FROM users LEFT JOIN user_stats ON user_stats.user_id = users.id
  WHERE (?1 = '' OR instr(users.username_key, ?1) > 0 OR users.id = ?2) ORDER BY users.id LIMIT ?3 OFFSET ?4`;
const PLAYERS_COUNT_SQL = "SELECT COUNT(*) AS n FROM users WHERE (?1 = '' OR instr(username_key, ?1) > 0 OR id = ?2)";
const listRow = (row) => ({ id: row.id, playerId: formatPlayerId(row.id), username: row.username, created: row.created, lastSeen: row.last_seen ?? null, played: row.played });

export async function players(db, query, offset) {
  const text = String(query || '').trim().toLowerCase().slice(0, 40);
  const id = parsePlayerId(text) ?? (/^\d{1,6}$/.test(text) ? Number(text) : -1);
  const start = Math.max(0, Math.floor(Number(offset) || 0));
  const [rows, total] = (await db.batch([db.prepare(PLAYERS_SQL).bind(text, id, ADMIN_PAGE_SIZE, start), db.prepare(PLAYERS_COUNT_SQL).bind(text, id)])).map((answer) => answer.results);
  const next = start + rows.length < total[0].n ? start + rows.length : null;
  return { players: rows.map(listRow), total: total[0].n, offset: start, next };
}

// One account; columns named one by one, so nothing private is read
const PLAYER_SQL = {
  user: 'SELECT id, username, created, last_seen, username_changed FROM users WHERE id = ?1',
  stats: 'SELECT played, wins, average, best, streak, best_streak, last_date FROM user_stats WHERE user_id = ?1',
  dailies: 'SELECT puzzle_date, points, percent, verified FROM results WHERE user_id = ?1 AND ranked = 1 ORDER BY puzzle_date DESC LIMIT ?2',
  residents: "SELECT rarity, status = 'former' AS gone, COUNT(*) AS n FROM owned_residents WHERE user_id = ?1 GROUP BY rarity, gone",
  pieces: 'SELECT rarity, COUNT(*) AS n FROM owned_pieces WHERE user_id = ?1 GROUP BY rarity',
  arcology: 'SELECT filed, facts, filed_at, draft_saved FROM arcologies WHERE user_id = ?1',
  live: "SELECT id, rarity, perk FROM owned_residents WHERE user_id = ?1 AND status NOT IN ('former', 'held')",
  badges: 'SELECT badges.id, badges.name, user_badges.granted FROM user_badges JOIN badges ON badges.id = user_badges.badge_id WHERE user_badges.user_id = ?1 ORDER BY user_badges.granted',
  ladder: 'SELECT rung, percent, points, flakes, finished FROM ladder_results WHERE user_id = ?1 AND event = ?2 ORDER BY finished',
  flakes: 'SELECT earned, spent FROM snowflakes WHERE user_id = ?1 AND event = ?2',
  days: 'SELECT COUNT(*) AS n FROM activity_days WHERE user_id = ?1',
};

// Filed plan's pieces, housed residents, and resident rent before perk effects and service rent
export function arcologySummary(row, liveRows) {
  if (!row) return null;
  const live = new Set(liveRows.map((entry) => residentKey(entry.id)));
  const plan = livePlan(row.filed, live);
  if (!plan) return { filed: false, pieces: 0, housed: 0, rent: 0, capacity: capacityOf([]).total, filedAt: null, draftSaved: row.draft_saved ?? null };
  const facts = parsed(row.facts) || {};
  const scores = filedScores(facts);
  const byKey = Object.fromEntries(liveRows.map((entry) => [residentKey(entry.id), entry]));
  const housed = Object.keys(plan.residents);
  const payers = housed.filter((key) => !facts[key] || facts[key].needs !== false).map((key) => ({ rarity: byKey[key].rarity, score: scores[key] ?? null, perk: parsed(byKey[key].perk), dream: !!facts[key] && facts[key].dream === true, tidy: !!facts[key] && facts[key].tidy === true }));
  const capacity = capacityOf(payers);
  return { filed: true, pieces: plan.pieces.length, housed: housed.length, rent: capacity.rent, capacity: capacity.total, filedAt: row.filed_at ?? null, draftSaved: row.draft_saved ?? null };
}

export async function player(db, id, event) {
  const statements = [
    db.prepare(PLAYER_SQL.user).bind(id),
    db.prepare(PLAYER_SQL.stats).bind(id),
    db.prepare(PLAYER_SQL.dailies).bind(id, ADMIN_PLAYER_DAILIES),
    db.prepare(PLAYER_SQL.residents).bind(id),
    db.prepare(PLAYER_SQL.pieces).bind(id),
    db.prepare(PLAYER_SQL.arcology).bind(id),
    db.prepare(PLAYER_SQL.live).bind(id),
    db.prepare(PLAYER_SQL.badges).bind(id),
    db.prepare(PLAYER_SQL.ladder).bind(id, event),
    db.prepare(PLAYER_SQL.flakes).bind(id, event),
    db.prepare(PLAYER_SQL.days).bind(id),
  ];
  const [user, stats, dailies, residents, pieces, arcology, live, badges, ladder, flakes, days] = (await db.batch(statements)).map((answer) => answer.results);
  if (!user[0]) return null;
  const owned = { now: {}, gone: {} };
  for (const row of residents) owned[row.gone ? 'gone' : 'now'][row.rarity] = row.n;
  const stat = stats[0] || null;
  return {
    id: user[0].id,
    playerId: formatPlayerId(user[0].id),
    username: user[0].username,
    created: user[0].created,
    lastSeen: user[0].last_seen ?? null,
    renamed: user[0].username_changed ?? null,
    daysActive: days[0].n,
    stats: stat ? { played: stat.played, wins: stat.wins, average: rounded(stat.average), best: stat.best, streak: stat.streak, bestStreak: stat.best_streak, lastDate: stat.last_date } : null,
    dailies: dailies.map((row) => ({ date: row.puzzle_date, points: row.points, percent: row.percent, verified: row.verified })),
    residents: owned.now,
    residentsGone: owned.gone,
    pieces: countsBy(pieces, 'rarity'),
    arcology: arcologySummary(arcology[0], live),
    badges: badges.map((row) => ({ id: row.id, name: row.name, granted: row.granted })),
    ladder: { event, rungs: ladder.map((row) => ({ rung: row.rung, percent: row.percent, points: row.points, flakes: row.flakes, finished: row.finished })), snowflakes: flakes[0] ? { earned: flakes[0].earned, spent: flakes[0].spent } : null },
  };
}
