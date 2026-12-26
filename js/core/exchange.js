import { EXCHANGE_PRICES, FESTIVE_MODULES, FROST_SPECIALS, SNOW_MACHINE } from '../config.js';
import { FESTIVE_MODULE_IDS, SPECIAL_IDS, festiveModule } from './festive.js';
import { WINTER_SEED_IDS } from './crops.js';
import { makeRng } from './rng.js';

// The Frost Line Exchange (Run E4): what snowflakes buy, shared by the desk and the Worker; prices from EXCHANGE_PRICES only
export const EXCHANGE_GROUPS = ['headline', 'special', 'companion', 'festive', 'seeds', 'tag']; // order on the form
export const TAG_LINE = 'tag'; // the extra gift tag's line id
const SEED_PREFIX = 'seed:'; // seed packet line ids
const ORDER_SALT = 0x3c6ef3; // keeps an order's look seed apart from other rolls

// Festive pieces and seeds the specials need or bring with them
const companionPieces = () => [...new Set(SPECIAL_IDS.flatMap((fv) => [...FROST_SPECIALS[fv].running, ...FROST_SPECIALS[fv].full].map((need) => need.fv).concat(FROST_SPECIALS[fv].kit.fv)).filter((fv) => festiveModule(fv) && !festiveModule(fv).special))];
const companionSeeds = () => [...new Set(SPECIAL_IDS.flatMap((fv) => [...FROST_SPECIALS[fv].full.map((need) => need.crop), FROST_SPECIALS[fv].kit.seed]).filter(Boolean))];
// Specials each companion serves, for the line's note
const servesOf = (match) => SPECIAL_IDS.filter((fv) => [...FROST_SPECIALS[fv].running, ...FROST_SPECIALS[fv].full].some(match) || match(FROST_SPECIALS[fv].kit));

const pieceLine = (fv, group, price, serves = []) => ({ id: fv, group, kind: 'piece', fv, rarity: FESTIVE_MODULES[fv].rarity, price, ...(serves.length > 0 ? { serves } : {}) });
const seedLine = (crop, group, price, serves = []) => ({ id: `${SEED_PREFIX}${crop}`, group, kind: 'seed', crop, price, ...(serves.length > 0 ? { serves } : {}) });

// Every line, in form order: the Snow machine, specials, companions, other festive modules, common seed packets, a gift tag
export function exchangeLines(prices = EXCHANGE_PRICES) {
  const companions = companionPieces();
  const seeds = companionSeeds();
  const lines = [pieceLine(SNOW_MACHINE.fv, 'headline', prices.snowmachine)];
  for (const fv of SPECIAL_IDS) lines.push(pieceLine(fv, 'special', FESTIVE_MODULES[fv].rarity === 'exotic' ? prices.workshop : prices.special[FESTIVE_MODULES[fv].rarity]));
  for (const fv of companions) lines.push(pieceLine(fv, 'companion', prices.companion[FESTIVE_MODULES[fv].rarity], servesOf((need) => need.fv === fv)));
  for (const crop of seeds) lines.push(seedLine(crop, 'companion', prices.companionSeed, servesOf((need) => need.crop === crop || need.seed === crop)));
  // Milk and cookies stay Daily pieces; nothing else festive is left out
  for (const fv of FESTIVE_MODULE_IDS) if (!FESTIVE_MODULES[fv].daily && !FESTIVE_MODULES[fv].special && !FESTIVE_MODULES[fv].exchange && !companions.includes(fv)) lines.push(pieceLine(fv, 'festive', prices.festive[FESTIVE_MODULES[fv].rarity]));
  for (const crop of WINTER_SEED_IDS) lines.push(seedLine(crop, 'seeds', prices.seed));
  lines.push({ id: TAG_LINE, group: 'tag', kind: 'tag', price: prices.tag });
  return lines;
}

export const lineOf = (id, lines = exchangeLines()) => lines.find((line) => line.id === id) || null;

// Why an order is refused, or null: closed after the grace end, an unknown line, a second Snow machine or a known seed, too few snowflakes, a full Collection
// state: {open, balance (Infinity on the test page), snowMachine owned, seeds known, pieces owned, piecesCap}
export function orderProblem(line, { open, balance, snowMachine = false, seeds = [], pieces = 0, piecesCap = Infinity }) {
  if (!open) return 'closed';
  if (!line) return 'bad-item';
  if (line.kind === 'piece' && line.fv === SNOW_MACHINE.fv && snowMachine) return 'owned';
  if (line.kind === 'seed' && seeds.includes(line.crop)) return 'known';
  if (!Number.isInteger(balance) && balance !== Infinity) return 'short';
  if (balance < line.price) return 'short';
  if (line.kind === 'piece' && pieces >= piecesCap) return 'collection-full';
  return null;
}

// What an order brings: a piece with its own look seed, a known seed, or one more gift tag
export function orderContents(line, seed) {
  if (line.kind === 'seed') return { seed: line.crop };
  if (line.kind === 'tag') return { tag: 1 };
  const own = FESTIVE_MODULES[line.fv];
  return { piece: { family: own.family, fp: own.fp, rarity: own.rarity, seed: makeRng((seed ^ ORDER_SALT) >>> 0).int(1, 0x7fffffff), fv: line.fv } };
}

// Snowflakes left after spending; nothing else is ever taken
export const balanceOf = (row) => (row ? Math.max(0, row.earned - row.spent) : 0);
