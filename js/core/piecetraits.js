import { BARBECUE_CHANCE, FESTIVE_TRAIT_CLASHES, MORE_TRAITS_FROM, PIECE_TRAITS, PIECE_TRAIT_COUNTS, LIGHT_RADIUS_CELLS, MODULE_UTILITY_FAMILIES, SERVICE_CATEGORIES, SERVICE_NEEDS, DEFAULT_RESIDENT_RARITY } from '../config.js';
import { HOUSING_FAMILIES } from './catalog.js';
import { makeRng, mixSeed } from './rng.js';
import { festiveModule } from './festive.js';

// Traits an owned piece carries beside its function or special (Run P1), worked out from its server id
const TRAIT_VERSION = 1; // a new version rerolls every trait, so never change it
const TIER_SALTS = { top: 0x7a01, strong: 0x7a02, common: 0x7a03, festive: 0x7a04 }; // one stream per tier, so a new pool moves no other
const LOOK_SALT = 0x7a06; // the barbecue roll, apart from every other
const COUNT_SALT = 0x7a05; // keeps the count roll apart
const AMENITY_FAMILIES = Object.values(SERVICE_CATEGORIES).flat();

// What a trait asks of its family
const FITS = {
  // Draws water or power of its own
  draws: (family) => HOUSING_FAMILIES.includes(family) || (SERVICE_NEEDS[family] || []).some((need) => need === 'water' || need === 'power'),
  // Has lines of its own
  lines: (family) => FITS.draws(family) || MODULE_UTILITY_FAMILIES.includes(family),
  // Not a light already
  dark: (family) => LIGHT_RADIUS_CELLS[family] === undefined,
  // Comes only with a barbecue
  grill: (family) => family === 'balcony',
  // Costs enough to be cheaper
  priced: (family) => !AMENITY_FAMILIES.includes(family),
};

// Traits of a tier a family may roll, catalogue order; id leaves out traits newer than that piece
export const traitPool = (tier, family, id = Infinity) => Object.keys(PIECE_TRAITS).filter((trait) => {
  const entry = PIECE_TRAITS[trait];
  return entry.tier === tier && !(entry.fromId && id < entry.fromId) && (!entry.fits || FITS[entry.fits](family));
});

const WIDENER = 'servicecore'; // widens what else its piece does by touch
const TOUCH_FUNCTIONS = ['prefab', 'repairshop']; // functions that work on pieces touching theirs

// True when a Service core on the same piece widens this trait or function
export const isBuffed = (id, traits = []) => traits.includes(WIDENER) && (!!(PIECE_TRAITS[id] || {}).touch || TOUCH_FUNCTIONS.includes(id));
// Cells all round a touch trait covers, corners and edges too; 0 for shared faces only
export const aroundOf = (id, traits = []) => (PIECE_TRAITS[id] || {}).around || (isBuffed(id, traits) ? PIECE_TRAITS[WIDENER].around : 0);

// Bricks after a trait that makes the piece cheaper, at least 1
export const traitBricks = (traits, price) => traits.reduce((left, trait) => (PIECE_TRAITS[trait].cut && left > 0 ? Math.max(1, left - PIECE_TRAITS[trait].cut) : left), price);

const streamOf = (id, salt) => makeRng(mixSeed(mixSeed(id >>> 0, salt), TRAIT_VERSION));

// True for the few owned balconies with a barbecue, from the piece's own id
export const hasBarbecue = ({ family, id, fv = null, festive = null }) => family === 'balcony' && !fv && !festive && Number.isInteger(id) && id >= PIECE_TRAITS.cookout.fromId && streamOf(id, LOOK_SALT).chance(BARBECUE_CHANCE);

// Traits by tier a piece carries in all; the function or special it already has counts as one
export function traitCounts(rarity, id, has = false) {
  const rule = PIECE_TRAIT_COUNTS[rarity] || PIECE_TRAIT_COUNTS[DEFAULT_RESIDENT_RARITY];
  const rng = streamOf(id, COUNT_SALT);
  const counts = { top: rng.next() < rule.top ? 1 : 0, strong: rule.strong, common: rng.int(...rule.common) };
  if (has) counts[counts.strong > 0 ? 'strong' : 'common'] -= 1;
  return counts;
}

// A trait that goes against what a festive piece is, or adds nothing to it
export const clashes = (fv, trait) => (FESTIVE_TRAIT_CLASHES[fv] || []).includes(trait);

// A trait another on the same piece already covers: a second lamp, or a place served as far or further
export function idleTrait(trait, others) {
  const own = PIECE_TRAITS[trait];
  if (own.lamp) return others.some((other) => PIECE_TRAITS[other].lamp >= own.lamp);
  return !!own.serves && !own.happy && others.some((other) => own.serves.every((group) => (PIECE_TRAITS[other].serves || []).includes(group)) && !PIECE_TRAITS[other].festive && PIECE_TRAITS[other].cells >= own.cells);
}

// An owned piece's extra traits, best first; has: it already carries a function or a special
export function rollTraits({ family, rarity = DEFAULT_RESIDENT_RARITY, id, has = false, fv = null }) {
  if (!Number.isInteger(id)) return [];
  const counts = { ...traitCounts(rarity || DEFAULT_RESIDENT_RARITY, id, has), festive: festiveModule(fv) ? 1 : 0 };
  // The barbecue's trait comes on top of the rolls, never from them
  const own = hasBarbecue({ family, id, fv }) ? ['cookout'] : [];
  const all = [...own];
  for (const tier of Object.keys(TIER_SALTS)) {
    const rng = streamOf(id, TIER_SALTS[tier]);
    const left = traitPool(tier, family, id).filter((trait) => PIECE_TRAITS[trait].fits !== 'grill');
    const picked = [];
    // A clashing pick is passed over for the next, so every other pick stays as it was
    while (picked.length < counts[tier] && left.length > 0) {
      const [trait] = left.splice(rng.int(0, left.length - 1), 1);
      // Older pieces keep a covered trait they already show
      if (!clashes(fv, trait) && !(id >= MORE_TRAITS_FROM && idleTrait(trait, all))) {
        picked.push(trait);
        all.push(trait);
      }
    }
  }
  return all;
}
