import { WEATHER_RULES, WATER_SOURCE_FAMILIES, CELL_MM, STORY_MM } from '../config.js';
import { weatherUnits } from './fx.js';
import { warmthPlan, isWarm } from './warmth.js';

// Weather cards (Frost Line Ladder, Run E2): one rule per card, shared by the browser, the par search and the Worker

// The card a puzzle plays under, or null
export const weatherOf = (puzzle) => (puzzle && typeof puzzle.weather === 'string' && Object.hasOwn(WEATHER_RULES, puzzle.weather) ? puzzle.weather : null);

const NO_SCALE = Object.freeze({ power: 1, water: 1 });

// Supply factors of one piece under a card: water sources, solar and turbines
export function weatherScale(card, instance, warm) {
  const rule = WEATHER_RULES[card];
  if (!rule) return NO_SCALE;
  const family = instance.family;
  if (card === 'lightsnow' && WATER_SOURCE_FAMILIES.includes(family) && !warm) return { power: 1, water: rule.coldWater };
  if (card === 'snowstorm' && family === 'solar' && !warm) return { power: rule.coldSolar, water: 1 };
  if (card === 'snowstorm' && family === 'turbine') return { power: rule.wind, water: 1 };
  if (card === 'longnight' && family === 'solar') return { power: rule.solar, water: 1 };
  if (card === 'thaw' && family === 'raincatcher') return { power: 1, water: rule.rain };
  return NO_SCALE;
}

export { weatherUnits };

// Factors for every piece a card changes, keyed by module id; warmth only when the card reads it
export function weatherFx(card, modules, warmHomes = []) {
  if (!WEATHER_RULES[card]) return {};
  let plan = null;
  const warmOf = (instance) => isWarm(plan || (plan = warmthPlan(modules, warmHomes)), instance);
  const out = {};
  for (const instance of modules) {
    const needsWarmth = (card === 'lightsnow' && WATER_SOURCE_FAMILIES.includes(instance.family)) || (card === 'snowstorm' && instance.family === 'solar');
    const scale = weatherScale(card, instance, needsWarmth ? warmOf(instance) : false);
    if (scale.power !== 1 || scale.water !== 1) out[instance.id] = { scale: { ...scale } };
  }
  return out;
}

// Cell of a point in mm
const cellKey = ([x, y, z]) => `${Math.floor(x / CELL_MM)},${Math.floor(y / CELL_MM)},${Math.floor(z / STORY_MM)}`;

// Cold snap: drawn water lines with no warm end piece and no warm bend point; their indexes in the wiring
export function frozenLines(card, modules, wiring, warmHomes = []) {
  if (!WEATHER_RULES[card] || !WEATHER_RULES[card].freeze || !wiring || !Array.isArray(wiring.connections)) return [];
  const water = wiring.connections.map((connection, index) => ({ connection, index })).filter(({ connection }) => connection.type === 'water');
  if (water.length === 0) return [];
  const plan = warmthPlan(modules, warmHomes);
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const warmEnd = (end) => byId.has(end.module) && isWarm(plan, byId.get(end.module));
  const warmBend = (connection) => Array.isArray(connection.pivots) && connection.pivots.some((point) => plan.keys.has(cellKey(point)));
  return water.filter(({ connection }) => !warmEnd(connection.a) && !warmEnd(connection.b) && !warmBend(connection)).map(({ index }) => index);
}

// Wiring with the frozen lines taken out, and their indexes
export function thawedWiring(card, modules, wiring, warmHomes = []) {
  const frozen = frozenLines(card, modules, wiring, warmHomes);
  if (frozen.length === 0) return { wiring, frozen };
  const drop = new Set(frozen);
  return { wiring: { ...wiring, connections: wiring.connections.filter((connection, index) => !drop.has(index)) }, frozen };
}

// Weather traits a card gives residents: the trait itself, with its numbers
export function weatherTrait(card) {
  const rule = WEATHER_RULES[card];
  if (!rule || !rule.all) return null;
  if (rule.all.id === 'sheltered') return { kind: 'want', trait: { id: 'sheltered', floor: rule.above, cells: rule.shelter } };
  if (rule.all.id === 'flood') return { kind: 'hate', trait: { id: 'flood', floor: rule.floor } };
  return null;
}

// Frozen lines in the scene (Run E3): the drawn pipes of frozen connections, marked by their two ends
const endKey = (end) => `${end.module}:${end.index}`;
const endsKey = (first, second) => [endKey(first), endKey(second)].sort().join('|');
export function markFrozen(pipes, connections, frozen) {
  if (!Array.isArray(frozen) || frozen.length === 0 || !Array.isArray(connections)) return pipes;
  const ends = new Set(frozen.map((index) => connections[index]).filter((connection) => connection && connection.type === 'water').map((connection) => endsKey(connection.a, connection.b)));
  return pipes.map((pipe) => (pipe.from && pipe.to && ends.has(endsKey(pipe.from, pipe.to)) ? { ...pipe, frozen: true } : pipe));
}
