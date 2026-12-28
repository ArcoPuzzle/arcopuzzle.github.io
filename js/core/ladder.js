import { LADDER, FROST_LINE, SNOWFLAKE_STEPS, SPECIAL_RUNG, RUNG_PAR_SHARE } from '../config.js';
import { percentOf } from './scoring.js';
import { makeRng, hashString } from './rng.js';

// The Ladder (Frost Line, Run E2): rung ids, per-account order, unlocks by date and snowflakes; shared with the Worker
export const RUNG_FORMAT = 1; // rung file format
const DAY_MS = 86400000; // one day in milliseconds
const RUNG_DIGITS = 2; // rung ids r01 to r99
const ORDER_SALT = 'ladder-order'; // keeps the order apart from other account rolls
const SPECIAL_SALT = 'special'; // the special rungs' places, apart from the first order

export const rungId = (index) => `r${String(index + 1).padStart(RUNG_DIGITS, '0')}`;
export const RUNG_ID_TEXT = /^r\d{2,3}$/; // a rung id as sent by the browser
// Path of a rung file and the pool's index, under puzzles/
export const rungPath = (id) => `${LADDER.folder}/${id}.json`;
export const indexPath = () => `${LADDER.folder}/${LADDER.index}.json`;

const dayOf = (date) => Math.floor(Date.parse(`${date}T12:00:00Z`) / DAY_MS);
const dateOf = (day) => new Date(day * DAY_MS).toISOString().slice(0, 10);

// Rungs a player climbs: one per live day
export const ladderLength = (event = FROST_LINE) => dayOf(event.end) - dayOf(event.start) + 1;

// The day a ladder position opens (position 0 on the first day)
export const opensOn = (position, event = FROST_LINE) => dateOf(dayOf(event.start) + position);

// Positions open by a date: none before the start, one more each day, never more after the last live day
export function unlockedCount(today, event = FROST_LINE) {
  if (typeof today !== 'string' || today < event.start) return 0;
  return Math.min(ladderLength(event), dayOf(today) - dayOf(event.start) + 1);
}

// Index of a rung id, r01 is 0
const rungIndex = (id) => Number(id.slice(1)) - 1;
// Weather rungs in the first pool (Run E2): one per live day plus the spares
const firstPool = (event) => ladderLength(event) + LADDER.spare;
// Special build rungs come after the first pool
export const isSpecialRung = (id, event = FROST_LINE) => rungIndex(id) >= firstPool(event);
// The account's ladder with every rung left off it added at the end, for the test page
export function wholePool(account, ids, event = FROST_LINE) {
  const order = ladderOrder(account, ids, event);
  return [...order, ...ids.filter((id) => !order.includes(id)).sort()];
}

// The pool in an account's own order, fixed by its id; the ladder is the first ladderLength of it
// Special build rungs (Run E3) join later: the first SPECIAL_RUNG.after places keep the first order, the specials take seeded later places
export function ladderOrder(account, ids, event = FROST_LINE) {
  const rng = makeRng(hashString(`${ORDER_SALT}:${event.id}:${account}`));
  const length = ladderLength(event);
  const first = rng.shuffle(ids.filter((id) => rungIndex(id) < firstPool(event)).sort());
  const later = ids.filter((id) => rungIndex(id) >= firstPool(event)).sort();
  if (later.length === 0) return first.slice(0, length);
  const kept = Math.min(length, SPECIAL_RUNG.after);
  const extra = makeRng(hashString(`${ORDER_SALT}:${event.id}:${account}:${SPECIAL_SALT}`));
  const places = new Set(extra.shuffle(Array.from({ length: length - kept }, (unused, step) => kept + step)).slice(0, later.length));
  const specials = extra.shuffle(later);
  const rest = first.slice(kept);
  const order = first.slice(0, kept);
  for (let position = kept; position < length; position++) order.push(places.has(position) && specials.length > 0 ? specials.shift() : rest.shift());
  return order.filter(Boolean);
}

// Each rung's state: done, open (the next one to climb), waiting (open by date, after an unfinished one), held (a Special build before SPECIAL_RUNG.needs ordinary rungs are done), locked (a later date; next: it opens tomorrow)
// done: rung id to {points, percent, flakes}; all: the test page opens every rung
export function rungStates(order, done, today, { event = FROST_LINE, all = false } = {}) {
  const unlocked = all ? order.length : unlockedCount(today, event);
  const ordinary = order.filter((id) => done[id] && !isSpecialRung(id, event)).length;
  const tomorrow = dateOf(dayOf(today) + 1);
  let climbing = true;
  return order.map((id, position) => {
    const result = done[id] || null;
    const base = { id, position, opens: opensOn(position, event), result };
    if (result) return { ...base, state: 'done' };
    if (position >= unlocked) return { ...base, state: 'locked', ...(base.opens === tomorrow ? { next: true } : {}) };
    if (all) return { ...base, state: 'open' };
    // A held rung never blocks the climb
    if (ordinary < SPECIAL_RUNG.needs && isSpecialRung(id, event)) return { ...base, state: 'held' };
    if (climbing) {
      climbing = false;
      return { ...base, state: 'open' };
    }
    return { ...base, state: 'waiting' };
  });
}

// States for a player: rungs of later days say nothing about what they are
export const coverLocked = (states) => states.map((entry) => (entry.state === 'locked' ? { ...entry, id: null, weather: null } : entry));

// True when a rung may be played now: done ones replay, the open one climbs
export const playable = (states, id) => states.some((entry) => entry.id === id && (entry.state === 'done' || entry.state === 'open'));

// A rung's par, a share of the solver's best; the best is kept for the snowflakes (Run FL2)
export const softPar = (par) => (Number.isFinite(par.best) ? par : { ...par, points: Math.round(par.points * RUNG_PAR_SHARE), best: par.points });
export const bestOf = (puzzle) => puzzle.par.best ?? puzzle.par.points;

// Snowflake marks as shown on the clipboard, in percent of the softer par
export const flakeMarks = () => SNOWFLAKE_STEPS.map(([least, flakes]) => [Math.round(least / RUNG_PAR_SHARE), flakes]).reverse();

// Snowflakes a score pays on a rung, against the solver's best
export const rungFlakes = (puzzle, points) => snowflakesFor(percentOf(points, bestOf(puzzle)));

// Snowflakes a percent of the solver's best pays: 1 at 100%, 2 at 125%, 3 at 150%
export function snowflakesFor(percent) {
  const step = SNOWFLAKE_STEPS.find(([least]) => percent >= least);
  return step ? step[1] : 0;
}

// Weather traits stay on the rung: a signed resident leaves them behind
export const withoutWeather = (resident) => ({ ...resident, wants: resident.wants.filter((trait) => !trait.wx), hates: resident.hates.filter((trait) => !trait.wx) });
