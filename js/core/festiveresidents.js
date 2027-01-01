import { FESTIVE_RESIDENTS, FESTIVE_RARITY_WEIGHTS, FESTIVE_AMENITY_POOL, FESTIVE_PERK_POOL, FESTIVE_PERKS, FESTIVE_NEVER, FROST_LINE, NEW_YEAR, NEW_YEAR_RESIDENTS, PERKS, AMENITY_NEAR_CELLS } from '../config.js';
import { makeRng, mixSeed } from './rng.js';
import { rollResident, fitTraits, barred } from './residents.js';
import { givenOf } from './names.js';
import { rollValue, withSignaturePerk } from './perks.js';
import { FESTIVE_IDS } from './festive.js';

const CATEGORY_SALT = 0xf057; // keeps the category roll apart from the resident's own rolls
const RARITY_SALT = 0xf1a7; // keeps the rarity roll apart
const PERK_SALT = 0xf0e1; // keeps the festive perk roll apart
const FIT_SALT = 0xf17e; // keeps swapped traits apart

// Traits and perks that do not fit a kind; an empty list for anyone else
export const neverOf = (festive) => FESTIVE_NEVER[festive] || [];
export const neverPerks = (festive) => neverOf(festive).filter((tag) => tag.startsWith('perk:')).map((tag) => tag.slice(5));

// Kinds of one: Santa and the Humbug, each once per account; their label is their whole name
export const UNIQUE_KINDS = FESTIVE_IDS.filter((id) => FESTIVE_RESIDENTS[id].unique);
const nameOf = (festive, given) => (FESTIVE_RESIDENTS[festive].unique ? FESTIVE_RESIDENTS[festive].label : `${FESTIVE_RESIDENTS[festive].label} ${given}`);

// A category by weight; a kind of one only for an account without one (owned: kinds of one owned; santaOwned kept for older callers)
export function rollCategory(seed, { santaOwned = false, owned = [] } = {}) {
  const rng = makeRng(mixSeed(seed >>> 0, CATEGORY_SALT));
  const taken = new Set([...owned, ...(santaOwned ? ['santa'] : [])]);
  const open = FESTIVE_IDS.filter((id) => !(FESTIVE_RESIDENTS[id].unique && taken.has(id)));
  return rng.weighted(open.map((id) => [id, FESTIVE_RESIDENTS[id].weight]));
}

// A rarity inside the category's range
export function rollFestiveRarity(seed, festive) {
  const rng = makeRng(mixSeed(seed >>> 0, RARITY_SALT));
  return rng.weighted(FESTIVE_RESIDENTS[festive].rarities.map((rarity) => [rarity, FESTIVE_RARITY_WEIGHTS[rarity] || 0]));
}

// Category traits from the design: Mall Santa and the Humbug by hand, a warmth trait for snowmen and gingerbread
export function festiveTraits(festive, base) {
  if (festive === 'mallsanta') return { wants: [{ id: 'cocoa' }, ...base.wants.slice(1)], hates: [{ id: 'amenity', type: 'workshop', cells: AMENITY_NEAR_CELLS }, ...base.hates.filter((hate) => hate.id !== 'amenity')] };
  if (festive === 'humbug') return { wants: base.wants, hates: [{ id: 'carolers' }, { id: 'stringlights' }, { id: 'plaza' }] };
  if (festive === 'snowman') return { wants: base.wants, hates: [{ id: 'warm' }, ...base.hates.filter((hate) => hate.id !== 'warm')] };
  if (festive === 'gingerbread') return { wants: [{ id: 'warm' }, ...base.wants.filter((want) => want.id !== 'warm').slice(1)], hates: base.hates };
  return { wants: base.wants, hates: base.hates };
}

// One festive resident, rolled like any resident: name, looks, wants, hates, plus category, edition and event
// kind: this kind, whatever the category roll
export function rollFestiveResident(seed, id, { santaOwned = false, owned = [], kind = null } = {}) {
  const festive = kind || rollCategory(seed, { santaOwned, owned });
  const rarity = rollFestiveRarity(seed, festive);
  const base = rollResident(seed, id, { rarity, amenities: FESTIVE_AMENITY_POOL, others: [], never: neverOf(festive) });
  const name = nameOf(festive, givenOf(base.name));
  return { ...base, rarity, name, ...festiveTraits(festive, base), festive, event: FROST_LINE.id, edition: FROST_LINE.edition };
}

// A New Year resident from the code: rolled like any resident, with a fixed look and its own name form
export function rollReveller(seed, id, kind = 'reveller') {
  const spec = NEW_YEAR_RESIDENTS[kind];
  const rarity = makeRng(mixSeed(seed >>> 0, RARITY_SALT)).weighted(spec.rarities.map((tier) => [tier, FESTIVE_RARITY_WEIGHTS[tier]]));
  const base = rollResident(seed, id, { rarity, amenities: FESTIVE_AMENITY_POOL, others: [] });
  return { ...base, rarity, name: `${spec.label} ${givenOf(base.name)}`, festive: kind, event: NEW_YEAR.id, edition: NEW_YEAR.edition };
}

// A rung's resident as it signs: anything out of character is swapped, the rung itself stays as it was made
export function fitFestive(record) {
  const never = neverOf(record.festive);
  const misfit = [...record.wants.map((trait) => ({ kind: 'want', ...trait })), ...record.hates.map((trait) => ({ kind: 'hate', ...trait }))].some((trait) => barred(never, trait));
  return misfit ? fitTraits(record, { amenities: FESTIVE_AMENITY_POOL, others: [], never }, mixSeed(record.looks >>> 0, FIT_SALT)) : record;
}

// A puzzle resident made festive (Ladder rungs): category name, traits, event and edition; rolled traits kept otherwise
export function festiveFrom(resident, festive) {
  return { ...resident, name: nameOf(festive, givenOf(resident.name)), ...festiveTraits(festive, resident), festive, event: FROST_LINE.id, edition: FROST_LINE.edition };
}

// The festive perk a festive resident brings: fixed for Mall Santa and the Humbug, else one from the pool
export function festivePerk(seed, festive, rarity) {
  const rng = makeRng(mixSeed(seed >>> 0, PERK_SALT));
  const id = festive === 'mallsanta' ? 'eggnog' : festive === 'humbug' ? 'heist' : rng.pick(FESTIVE_PERK_POOL);
  const values = {};
  for (const stat of Object.keys(FESTIVE_PERKS[id].up)) values[stat] = rollValue(rng, id, stat, rarity);
  return { id, values };
}

// Rolled perks with the festive one added, and Santa's own; a normal perk stays beside them
export function withFestivePerk(rolled, record, seed) {
  const newYear = record ? NEW_YEAR_RESIDENTS[record.festive] : null;
  if (!record || !(newYear || FESTIVE_RESIDENTS[record.festive])) return rolled;
  const extra = newYear ? { id: newYear.perk, values: Object.fromEntries(Object.entries(PERKS[newYear.perk].up).map(([stat, [low]]) => [stat, low])) } : festivePerk(seed, record.festive, record.rarity);
  return withSignaturePerk({ ...rolled, perks: [...rolled.perks.filter((perk) => perk.id !== extra.id), extra] }, record.festive);
}
