import { BRIDGE_REST, BRIDGE_REST_TRIAL_DAY } from '../config.js';
import { normalizeVariant } from './catalog.js';
import { variantKey } from './grid.js';
import { hashString } from './rng.js';

// Bridge rests (Run FL1): a bridge dream brings a free pier a bridge end can rest on
const REST_SALT = 'bridge-rest'; // the pier's look per puzzle
const REST_TRIES = 8; // look seeds tried for a key no other piece has
export const BRIDGE_DREAMS = ['bridge']; // dreams only a bridge can meet

// True when a resident dreams of a bridge
export const needsBridge = (puzzle) => Array.isArray(puzzle.residents) && puzzle.residents.some((resident) => resident.dream && BRIDGE_DREAMS.includes(resident.dream.id));

// The pier's tray entry: one copy, optional like a festive piece, its key unlike any other
export function bridgeRestEntry(puzzle) {
  const taken = new Set([...puzzle.tray.map((entry) => entry.key), ...(puzzle.site || []).map((instance) => variantKey(instance))]);
  for (let attempt = 0; attempt < REST_TRIES; attempt++) {
    const variant = normalizeVariant({ ...BRIDGE_REST, seed: hashString(`${REST_SALT}:${puzzle.seed}:${attempt}`), mask: 15, roof: false });
    const key = variantKey(variant);
    if (!taken.has(key)) return { key, variant, count: 1, rest: true };
  }
  return null;
}

// A puzzle with its pier when a resident dreams of a bridge; never twice
export function withBridgeRest(puzzle) {
  if (!puzzle || !Array.isArray(puzzle.tray) || puzzle.tray.some((entry) => entry.rest) || !needsBridge(puzzle)) return puzzle;
  const entry = bridgeRestEntry(puzzle);
  return entry ? { ...puzzle, tray: [...puzzle.tray, entry] } : puzzle;
}

// The trial Daily's tray for an account: the pier off the old-floor list, the stored file on it
export function bridgeTrialTray(puzzle, oldFloor) {
  if (!puzzle || puzzle.date !== BRIDGE_REST_TRIAL_DAY || puzzle.effects || !Array.isArray(puzzle.tray)) return puzzle;
  if (!oldFloor) return withBridgeRest(puzzle);
  return puzzle.tray.some((entry) => entry.rest) ? { ...puzzle, tray: puzzle.tray.filter((entry) => !entry.rest) } : puzzle;
}

// True when a puzzle's tray already matches the account's trial tray
export const bridgeTrialFits = (puzzle, oldFloor) => bridgeTrialTray(puzzle, oldFloor) === puzzle;
