import { FESTIVE_RESIDENTS, FESTIVE_RARITY_WEIGHTS, FESTIVE_AMENITY_POOL, FESTIVE_PERK_POOL, FESTIVE_PERKS, FROST_LINE, AMENITY_NEAR_CELLS } from '../config.js';
import { makeRng, mixSeed } from './rng.js';
import { rollResident } from './residents.js';
import { givenOf } from './names.js';
import { rollValue } from './perks.js';
import { FESTIVE_IDS } from './festive.js';

const CATEGORY_SALT = 0xf057; // keeps the category roll apart from the resident's own rolls
const RARITY_SALT = 0xf1a7; // keeps the rarity roll apart
const PERK_SALT = 0xf0e1; // keeps the festive perk roll apart
const ONE_OF_A_KIND = 'Santa'; // the one name never followed by a given name (copy)

// A category by weight; Santa only for an account without one
export function rollCategory(seed, { santaOwned = false } = {}) {
  const rng = makeRng(mixSeed(seed >>> 0, CATEGORY_SALT));
  const open = FESTIVE_IDS.filter((id) => !(FESTIVE_RESIDENTS[id].unique && santaOwned));
  return rng.weighted(open.map((id) => [id, FESTIVE_RESIDENTS[id].weight]));
}

// A rarity inside the category's range
export function rollFestiveRarity(seed, festive) {
  const rng = makeRng(mixSeed(seed >>> 0, RARITY_SALT));
  return rng.weighted(FESTIVE_RESIDENTS[festive].rarities.map((rarity) => [rarity, FESTIVE_RARITY_WEIGHTS[rarity] || 0]));
}

// Category traits from the design: Mall Santa and the Grinch by hand, a warmth trait for snowmen and gingerbread
export function festiveTraits(festive, base) {
  if (festive === 'mallsanta') return { wants: [{ id: 'cocoa' }, ...base.wants.slice(1)], hates: [{ id: 'amenity', type: 'workshop', cells: AMENITY_NEAR_CELLS }, ...base.hates.filter((hate) => hate.id !== 'amenity')] };
  if (festive === 'grinch') return { wants: base.wants, hates: [{ id: 'carolers' }, { id: 'stringlights' }, { id: 'plaza' }] };
  if (festive === 'snowman') return { wants: base.wants, hates: [{ id: 'warm' }, ...base.hates.filter((hate) => hate.id !== 'warm')] };
  if (festive === 'gingerbread') return { wants: [{ id: 'warm' }, ...base.wants.filter((want) => want.id !== 'warm').slice(1)], hates: base.hates };
  return { wants: base.wants, hates: base.hates };
}

// One festive resident, rolled like any resident: name, looks, wants, hates, plus category, edition and event
export function rollFestiveResident(seed, id, { santaOwned = false } = {}) {
  const festive = rollCategory(seed, { santaOwned });
  const rarity = rollFestiveRarity(seed, festive);
  const base = rollResident(seed, id, { rarity, amenities: FESTIVE_AMENITY_POOL, others: [] });
  const label = FESTIVE_RESIDENTS[festive].label;
  const name = FESTIVE_RESIDENTS[festive].unique ? ONE_OF_A_KIND : `${label} ${givenOf(base.name)}`;
  return { ...base, rarity, name, ...festiveTraits(festive, base), festive, event: FROST_LINE.id, edition: FROST_LINE.edition };
}

// A puzzle resident made festive (Ladder rungs): category name, traits, event and edition; rolled traits kept otherwise
export function festiveFrom(resident, festive) {
  const label = FESTIVE_RESIDENTS[festive].label;
  return { ...resident, name: `${label} ${givenOf(resident.name)}`, ...festiveTraits(festive, resident), festive, event: FROST_LINE.id, edition: FROST_LINE.edition };
}

// The festive perk a festive resident brings: fixed for Mall Santa and the Grinch, else one from the pool
export function festivePerk(seed, festive, rarity) {
  const rng = makeRng(mixSeed(seed >>> 0, PERK_SALT));
  const id = festive === 'mallsanta' ? 'eggnog' : festive === 'grinch' ? 'heartgrew' : rng.pick(FESTIVE_PERK_POOL);
  const values = {};
  for (const stat of Object.keys(FESTIVE_PERKS[id].up)) values[stat] = rollValue(rng, id, stat, rarity);
  return { id, values };
}

// Rolled perks with the festive one added; a normal perk stays beside it
export function withFestivePerk(rolled, record, seed) {
  if (!record || !FESTIVE_RESIDENTS[record.festive]) return rolled;
  const extra = festivePerk(seed, record.festive, record.rarity);
  return { ...rolled, perks: [...rolled.perks.filter((perk) => perk.id !== extra.id), extra] };
}
