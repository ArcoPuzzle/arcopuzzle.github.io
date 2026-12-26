import { LADDER, FROST_LINE, SNOWFLAKE_STEPS } from '../config.js';
import { makeRng, hashString } from './rng.js';

// The Ladder (Frost Line, Run E2): rung ids, per-account order, unlocks by date and snowflakes; shared with the Worker
export const RUNG_FORMAT = 1; // rung file format
const DAY_MS = 86400000; // one day in milliseconds
const RUNG_DIGITS = 2; // rung ids r01 to r99
const ORDER_SALT = 'ladder-order'; // keeps the order apart from other account rolls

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

// The pool in an account's own order, fixed by its id; the ladder is the first ladderLength of it
export function ladderOrder(account, ids, event = FROST_LINE) {
  const rng = makeRng(hashString(`${ORDER_SALT}:${event.id}:${account}`));
  return rng.shuffle([...ids].sort()).slice(0, ladderLength(event));
}

// Each rung's state: done, open (the next one to climb), waiting (open by date, after an unfinished one), locked (a later date)
// done: rung id to {points, percent, flakes}; all: the test page opens every rung
export function rungStates(order, done, today, { event = FROST_LINE, all = false } = {}) {
  const unlocked = all ? order.length : unlockedCount(today, event);
  let climbing = true;
  return order.map((id, position) => {
    const result = done[id] || null;
    const base = { id, position, opens: opensOn(position, event), result };
    if (result) return { ...base, state: 'done' };
    if (position >= unlocked) return { ...base, state: 'locked' };
    if (all) return { ...base, state: 'open' };
    if (climbing) {
      climbing = false;
      return { ...base, state: 'open' };
    }
    return { ...base, state: 'waiting' };
  });
}

// True when a rung may be played now: done ones replay, the open one climbs
export const playable = (states, id) => states.some((entry) => entry.id === id && (entry.state === 'done' || entry.state === 'open'));

// Snowflakes a par percent pays: 1 at par, 2 at 125%, 3 at 150%
export function snowflakesFor(percent) {
  const step = SNOWFLAKE_STEPS.find(([least]) => percent >= least);
  return step ? step[1] : 0;
}

// Weather traits stay on the rung: a signed resident leaves them behind
export const withoutWeather = (resident) => ({ ...resident, wants: resident.wants.filter((trait) => !trait.wx), hates: resident.hates.filter((trait) => !trait.wx) });
