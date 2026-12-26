import { ladderOrder, rungStates, RUNG_ID_TEXT, indexPath, rungPath, playable } from '../../js/core/ladder.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { weatherOf } from '../../js/core/weather.js';
import { isSpecial } from '../../js/core/festive.js';

// Frost Line Ladder on the Worker (Run E2): SQL, the pool, an account's rungs and the rung score
export const LADDER_DONE_SQL = 'SELECT rung, points, percent, flakes FROM ladder_results WHERE user_id = ?1 AND event = ?2';
export const LADDER_ROW_SQL = 'SELECT * FROM ladder_results WHERE user_id = ?1 AND event = ?2 AND rung = ?3';
export const LADDER_FIRST_SQL = 'INSERT INTO ladder_results (user_id, event, rung, puzzle_id, first_points, first_percent, points, percent, flakes, layout, finished, updated) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?5, ?6, ?7, ?8, ?9, ?9)';
// A replay keeps the best score and layout; snowflakes never change
export const LADDER_BEST_SQL = 'UPDATE ladder_results SET points = ?4, percent = ?5, layout = ?6, updated = ?7 WHERE user_id = ?1 AND event = ?2 AND rung = ?3 AND points < ?4';
export const SNOWFLAKES_ADD_SQL = 'INSERT INTO snowflakes (user_id, event, earned) VALUES (?1, ?2, ?3) ON CONFLICT(user_id, event) DO UPDATE SET earned = earned + excluded.earned';
export const SNOWFLAKES_SQL = 'SELECT earned, spent FROM snowflakes WHERE user_id = ?1 AND event = ?2';

// The pool's rung ids from its index file, or null
export function poolIds(text) {
  try {
    const index = JSON.parse(text);
    const ids = Array.isArray(index.rungs) ? index.rungs.map((rung) => rung.id).filter((id) => RUNG_ID_TEXT.test(id)) : [];
    return ids.length > 0 ? { ids, weather: Object.fromEntries(index.rungs.map((rung) => [rung.id, rung.weather])) } : null;
  } catch {
    return null;
  }
}

// A rung file checked as a puzzle under a weather card, or null
export function parseRung(text, rung) {
  const puzzle = parsePuzzle(text);
  return puzzle && puzzle.ladder && puzzle.ladder.rung === rung && weatherOf(puzzle) ? puzzle : null;
}

// An account's ladder: its order and each rung's state; done rows as stored
export function accountLadder(account, pool, rows, today, event) {
  const done = Object.fromEntries(rows.map((row) => [row.rung, { points: row.points, percent: row.percent, flakes: row.flakes }]));
  const order = ladderOrder(account, pool.ids, event);
  return { order, states: rungStates(order, done, today, { event }).map((entry) => ({ ...entry, weather: pool.weather[entry.id] || null })) };
}

export const rungOpen = (ladder, rung) => playable(ladder.states, rung);
export { indexPath, rungPath, RUNG_ID_TEXT };

// The rung's own score of a layout, as the browser and the par search score it
export function rescoreRung(puzzle, layout, claimed, score = scorePuzzleLayout) {
  let result;
  try {
    result = score(puzzle, layout);
  } catch {
    return { valid: false, reason: 'bad-layout' };
  }
  if (!result.valid) return { valid: false, reason: result.problems[0] || 'bad-layout' };
  return { valid: true, points: result.score.points, percent: result.score.percent, differs: result.score.points !== claimed.points || result.score.percent !== claimed.percent };
}

// Special modules a finished rung placed, with their levels from the rung's own scoring (Run E3); none on a rung without one in its tray
export function rungSpecials(puzzle, layout, score = scorePuzzleLayout) {
  if (!puzzle.tray.some((entry) => entry.variant && isSpecial(entry.variant.fv))) return [];
  try {
    const result = score(puzzle, layout);
    return result.valid ? (result.specials || []).map(({ id, fv, level }) => ({ id, fv, level })) : [];
  } catch {
    return [];
  }
}
