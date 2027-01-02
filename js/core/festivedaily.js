import { FESTIVE_SUPPLY_FROM, FROST_LINE, FESTIVE_DAILY_SHARE, FESTIVE_SEED_CHANCE } from '../config.js';
import { WINTER_SEED_IDS } from './crops.js';
import { hashString, makeRng } from './rng.js';
import { DAILY_FESTIVE_IDS, festiveVariant, festiveDemand, rollFestiveModule } from './festive.js';
import { normalizeVariant } from './catalog.js';
import { variantKey } from './grid.js';
import { rollFestiveResident } from './festiveresidents.js';

// Milk and cookies in the Daily (Frost Line, Run E1): derived from the date, so no Daily file ever changes
const DAILY_SALT = 'frost-daily'; // hash salt for which Dailies offer a piece
const FROST_ROLL_SALT = 0x5f2c9e1; // mixed into the reward seed for the festive rolls
export const FROST_RESIDENT_ID = 'frost'; // offer key of the cookies' festive resident

// The festive piece a Daily offers on its date, or null; only dates inside the event
export function frostDailyPiece(date, event = FROST_LINE) {
  if (typeof date !== 'string' || date < event.start || date > event.end) return null;
  const hash = hashString(`${DAILY_SALT}:${date}`);
  if (hash % FESTIVE_DAILY_SHARE !== 0) return null;
  return DAILY_FESTIVE_IDS[Math.floor(hash / FESTIVE_DAILY_SHARE) % DAILY_FESTIVE_IDS.length];
}

// The tray entry for a festive piece: one copy, marked festive
export function festiveDailyEntry(fv, date) {
  const variant = normalizeVariant(festiveVariant(fv, hashString(`${DAILY_SALT}:${date}:look`)));
  return { key: variantKey(variant), variant, count: 1, festive: fv };
}

// A Daily with its festive piece on the tray when the switch is on; Arcology and Infinite never
export function withFestivePiece(puzzle, on) {
  if (!puzzle || !on || puzzle.effects || !Array.isArray(puzzle.tray) || puzzle.tray.some((entry) => entry.festive)) return puzzle;
  const fv = frostDailyPiece(puzzle.date);
  return fv ? { ...puzzle, tray: [...puzzle.tray, festiveDailyEntry(fv, puzzle.date)] } : puzzle;
}

// The festive piece a layout places, or null
export function festivePlaced(puzzle, layout) {
  const entry = puzzle && Array.isArray(puzzle.tray) ? puzzle.tray.find((item) => item.festive) : null;
  if (!entry || !layout || !Array.isArray(layout.pieces)) return null;
  return layout.pieces.some((piece) => piece.key === entry.key) ? entry.festive : null;
}

// True when a Daily of this date asks its milk or cookies to be fully supplied (Run P1); earlier ones never do
export const treatNeedsSupply = (date) => typeof date === 'string' && date >= FESTIVE_SUPPLY_FROM;
// The placed piece that brings its roll, or null when it stands dry; supplied: its full water or power came in
export const rollingTreat = (fv, date, supplied) => (fv && (supplied || !treatNeedsSupply(date)) ? fv : null);

// Every unit a placed milk or cookies piece asks for came in through its ports
export const treatSupplied = (instance, services) => !!instance && !!services && ['water', 'power'].filter((need) => festiveDemand(instance, need) > 0).every((need) => ((services[need] && services[need].consumers && services[need].consumers[instance.id]) || {}).status === 'full');

// Festive pieces placed: they score on their own and never count as unused
export const festiveCount = (puzzle, layout) => {
  const keys = new Set(puzzle.tray.filter((entry) => entry.festive).map((entry) => entry.key));
  return keys.size === 0 ? 0 : layout.pieces.filter((piece) => keys.has(piece.key)).length;
};

// A festive Delivery: one festive module, and sometimes a packet of a common winter seed
export function festiveDelivery(rng) {
  const contents = rollFestiveModule(rng);
  return rng.next() < FESTIVE_SEED_CHANCE ? { ...contents, winterSeed: rng.pick(WINTER_SEED_IDS) } : contents;
}

// The extra rolls a placed piece brings, from the stored reward seed: cookies a festive resident, milk a festive Delivery
export function frostRolls(fv, seed, { santaOwned = false, owned = [] } = {}) {
  if (fv === 'cookies') return { piece: fv, resident: rollFestiveResident((seed ^ FROST_ROLL_SALT) >>> 0, FROST_RESIDENT_ID, { santaOwned, owned }) };
  if (fv === 'milk') return { piece: fv, delivery: festiveDelivery(makeRng((seed ^ FROST_ROLL_SALT) >>> 0)) };
  return null;
}

// Share of event Dailies that offer a piece, for the report
export function frostDailyShare(event = FROST_LINE) {
  let days = 0;
  let offered = 0;
  for (let time = Date.parse(`${event.start}T12:00:00Z`); time <= Date.parse(`${event.end}T12:00:00Z`); time += 86400000) {
    days += 1;
    if (frostDailyPiece(new Date(time).toISOString().slice(0, 10), event)) offered += 1;
  }
  return { days, offered };
}
