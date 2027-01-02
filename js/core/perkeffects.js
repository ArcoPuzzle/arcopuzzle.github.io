import {
  PERKS, PUMP_KINDS, POWER_RELAYS, SOURCE_FAMILIES, ARCOLOGY_WIRE_BUDGET, ARCOLOGY_PUMP_HEAD, AMENITY_FUNCTIONS, PERK_AMENITY_GROUPS, PERK_NOISE_HATES,
  DOG_TERRACE_FAMILIES, STRUCTURE_FAMILIES, FARM_FAMILIES, PERK_SAVE_RARITIES, PREFERENCE_FAMILIES, PREFERENCE_HAPPY, PREFERENCE_BOOST, DEFAULT_RESIDENT_RARITY,
  PIECE_TRAITS, TRAIT_LEAST_DEMAND, FESTIVE_FAVOURITES, FESTIVE_FAVOURITE_HAPPY, SPECIAL_MODULES, ARCOLOGY_RENT, BENEFACTOR_LEAST, MASON_PIECES, MASON_STEPS, ARCOLOGY_SLOT_DEMAND, ARCOLOGY_WATER_SUPPLY, ARCOLOGY_POWER_SUPPLY, MODULE_FUNCTIONS, MODULE_PREMIUM_BRICKS, SIGNATURE_HUSHED, SIGNATURE_SOURCES, SERVICE_CATEGORIES,
} from '../config.js';
import { FAMILIES, hasPump, residentCapacity } from './catalog.js';
import { instanceCells } from './grid.js';
import { boostedValues, luckTotal, luckParts, wholeOf, perkExtras } from './perks.js';
import { specialOf, specialValue, amenityFunction } from './specials.js';
import { isBasicTank } from './fx.js';
import { utilityBoost, supplyNeeds, functionValue, serviceDemand, assignServices, serviceCategory, calmIds, lightReaches } from './modfunctions.js';
import { cellDistance, floorRule, coversFloor, FIRST_FLOOR, FLOOR_RULES } from './residents.js';
import { warmthPlan, isWarm } from './warmth.js';
import { isPlot, plotTypeOf, PLANTER_BOX } from './plots.js';
import { isSnowy, machinesOn, snowNear } from './snow.js';
import { aroundOf } from './piecetraits.js';
import { extraBunks } from './specialeffects.js';
import { amenityTypeOf, festiveOf, festiveModule, frostTagLuck, isCleanFestive, festiveKindOf } from './festive.js';

const PERCENT = 100; // perk shares are stored in percent
const CROWD_REACH = 2; // cells a crowd hate or company want counts residents in
const COMPANY_WANT = 2; // residents within reach a Chatterbox wants
export const FAVOURITE_HOME = 'favouritehome'; // boost source of a festive resident in the home its kind loves
export const PREFERENCE_PERK = 'preference'; // panel source for a housing preference
const ARCOLOGY_RULES = Object.freeze({ supply: { water: ARCOLOGY_WATER_SUPPLY, power: ARCOLOGY_POWER_SUPPLY }, slot: ARCOLOGY_SLOT_DEMAND }); // finite supply, units per slot

// Voxel and distance helpers on module instances
export function geometry(modules) {
  const cache = new Map();
  const voxels = (instance) => {
    if (!cache.has(instance.id)) {
      const out = [];
      for (const [x, y] of instanceCells(instance)) for (let level = instance.z; level < instance.z + instance.h; level++) out.push([x, y, level]);
      cache.set(instance.id, out);
    }
    return cache.get(instance.id);
  };
  // Cells between two modules, diagonals counted as one (Chebyshev)
  const gap = (first, second) => {
    let best = Infinity;
    for (const [ax, ay, az] of voxels(first)) for (const [bx, by, bz] of voxels(second)) best = Math.min(best, Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz)));
    return best;
  };
  // Sharing a face: some voxel pair one step apart on one axis
  const touching = (first, second) => first.id !== second.id && voxels(first).some(([ax, ay, az]) => voxels(second).some(([bx, by, bz]) => Math.abs(ax - bx) + Math.abs(ay - by) + Math.abs(az - bz) === 1));
  const filled = new Set(modules.flatMap((instance) => voxels(instance).map(([x, y, level]) => `${x},${y},${level}`)));
  const top = (instance) => instance.z + instance.h - 1;
  const nothingAbove = (instance) => !modules.some((other) => other.id !== instance.id && voxels(other).some(([x, y, level]) => level > top(instance) && instanceCells(instance).some(([cx, cy]) => cx === x && cy === y)));
  const restsOnSomething = (instance) => instance.z > 0 && instanceCells(instance).some(([x, y]) => filled.has(`${x},${y},${instance.z - 1}`));
  return { voxels, gap, touching, nothingAbove, penthouse: (instance) => nothingAbove(instance) && restsOnSomething(instance) };
}

const isPump = (instance) => !!PUMP_KINDS[instance.family] && hasPump(instance);
const isRelay = (instance) => !!POWER_RELAYS[instance.family];
const isWaterSource = (instance) => !!SOURCE_FAMILIES[instance.family] || !!instance.hub || isBasicTank(instance);
const isIndustry = (instance) => !!FAMILIES[instance.family] && FAMILIES[instance.family].categories.includes('industrial') && !isCleanFestive(instance);
// Structural: houses, serves and supplies nothing; the Core supplies, so never
export const isStructural = (instance) => !!instance && !instance.hub && STRUCTURE_FAMILIES.includes(instance.family);
const isCocoa = (instance) => festiveOf(instance) === 'cocoastand';
// Food amenities and Hot cocoa stands; one that serves nothing (the Pool of Milk) is none
const isFood = (instance) => !!FAMILIES[instance.family] && SERVICE_CATEGORIES.food.includes(amenityTypeOf(instance, FAMILIES[instance.family].amenity));
const isAmenity = (instance) => !!FAMILIES[instance.family] && !!amenityTypeOf(instance, FAMILIES[instance.family].amenity);
const isHomePiece = (instance) => residentCapacity(instance) > 0;
const isFarm = (instance) => FARM_FAMILIES.includes(instance.family);
const isGreen = (instance) => isFarm(instance) || isPlot(instance);
const isMetered = (instance) => isPump(instance) || isRelay(instance);
const isFestivePiece = (instance) => !!festiveOf(instance);
const isStable = (instance) => festiveOf(instance) === 'reindeerstable';
const amenityKind = (instance) => amenityTypeOf(instance, FAMILIES[instance.family].amenity);
const isFestiveHolder = (resident) => ((resident.perks && resident.perks.perks) || []).some((perk) => PERKS[perk.id] && PERKS[perk.id].tier === 'festive');
const isFestiveResident = (resident) => !!festiveKindOf(resident) || isFestiveHolder(resident);
// What a piece's trait or function reaches, shared with its hover
// Other pieces sharing a face, or within so many cells all round
export const besidePieces = (geo, modules, instance, cells = 0) => modules.filter((other) => other.id !== instance.id && (cells > 0 ? geo.gap(instance, other) <= cells : geo.touching(instance, other)));
// Residents in a trait's cells; a festive trait counts holders of a festive perk only
export const traitResidents = (instance, trait, residents) => (trait.cells ? residents.filter((resident) => cellDistance(instance, resident.at) <= trait.cells && (!trait.festive || isFestiveHolder(resident))) : []);
// The nearest residents a rent trait pays for
export const paidResidents = (instance, trait, reached) => [...reached].sort((first, second) => cellDistance(instance, first.at) - cellDistance(instance, second.at) || (first.key < second.key ? -1 : 1)).slice(0, trait.upTo);
// False for a snow trait with no snow near
export const traitWorks = (trait, instance, modules) => !trait.snow || isSnowy(instance) || snowNear(modules, instance, machinesOn(modules, null)).length > 0;
// Residents a Billboard bothers
export const hatesView = (resident) => (resident.wants || []).some((want) => want.id === 'outward') || (resident.hates || []).some((hate) => hate.id === 'view');
// Perks that make decor pieces in their reach count twice for a Mason
const SCULPTOR_PERKS = ['icesculptor', 'stonecarver'];

// What a perk with a range reaches, by the same tests and distances its effect uses (Run M13)
// pieces: modules counted within reach (nearest: only that many); touch: modules sharing a face; warmth: a heat radius
// residents: others (self: the resident too, commons: Commons only, festive or holders: by who they are)
const PERK_REACH = {
  plumber: { pieces: isPump }, mason: { pieces: isStructural }, gardener: { pieces: isFarm }, greenthumb: { pieces: isFarm }, siphon: { pieces: isIndustry }, alchemist: { pieces: isFarm, touch: isWaterSource },
  electrician: { pieces: isRelay }, eggnog: { pieces: isFood }, tinkerer: { touch: isRelay }, overclocker: { touch: isPump }, hydrologist: { touch: isWaterSource },
  neighbour: { residents: 'others' }, storyteller: { residents: 'commons' }, host: { residents: 'nearest' }, dogowner: { residents: 'others' }, mediator: { residents: 'self' }, freshstart: { residents: 'others' },
  landlord: { residents: 'others' }, patron: { residents: 'self' }, nightshift: { residents: 'others' }, recluse: { residents: 'others' }, chatterbox: { residents: 'others' },
  musician: { residents: 'others' }, ratking: { residents: 'others' }, nightmayor: { residents: 'others' }, mentor: { residents: 'others' }, sleighbells: { residents: 'others' }, celebrity: { residents: 'others', cells: CROWD_REACH },
  shopkeeper: { touch: isAmenity }, florist: { pieces: isPlot }, draughtproofer: { touch: isHomePiece }, leakfixer: { touch: isHomePiece }, bookkeeper: { residents: 'nearest', count: 'collects' }, bookclub: { residents: 'others' }, towncrier: { residents: 'others' },
  mistletoe: { residents: 'self' }, snowshoveller: { pieces: isSnowy },
  carols: { residents: 'others' }, warmhands: { warmth: true }, hotcocoa: { residents: 'nearest' }, toymaker: { residents: 'nearest' }, chimneysweep: { residents: 'self' }, bellringer: { residents: 'others' },
  icesculptor: { pieces: isStructural }, reindeerwhisperer: { pieces: isStable }, heist: { pieces: isFestivePiece, residents: 'holders' },
  busybody: { residents: 'others' }, birdwatcher: { pieces: isGreen }, meterreader: { pieces: isMetered }, junkdealer: { pieces: isIndustry, residents: 'others' }, stonecarver: { pieces: isStructural },
  caretaker: { pieces: isHomePiece, nearest: 'homes' }, townplanner: { pieces: isAmenity }, wreathmaker: { pieces: isFestivePiece }, partyhost: { residents: 'festive' },
};

// Pieces in reach of a home, nearest first, at most so many
const nearestPieces = (geo, home, modules, test, cells, most = Infinity) => modules.filter((other) => other.id !== home.id && test(other) && geo.gap(home, other) <= cells).sort((first, second) => geo.gap(home, first) - geo.gap(home, second) || first.id - second.id).slice(0, most);

// A perk's reach from its resident's home: cells (null for touch only), the modules and resident keys it reaches; null for a perk without one
// residents: [{key, at (home instance), rarity, perks, festive}]; warmth: a heat radius in cells round the home's centre
export function perkReach(id, values, resident, residents, modules) {
  const rule = PERK_REACH[id];
  if (!rule || !resident || !resident.at) return null;
  const geo = geometry(modules);
  const home = resident.at;
  const cells = rule.pieces || rule.residents ? (rule.cells === undefined ? PERKS[id].reach : rule.cells) : null;
  const reached = [];
  const warmth = rule.warmth ? PERKS[id].reach * wholeOf((values || {}).warmth || 1) : 0;
  if (rule.pieces) reached.push(...(rule.nearest ? nearestPieces(geo, home, modules, rule.pieces, cells, PERKS[id][rule.nearest]) : modules.filter((other) => other.id !== home.id && rule.pieces(other) && geo.gap(home, other) <= cells)));
  if (warmth) {
    const plan = warmthPlan([home], [{ home: home.id, radius: warmth }]);
    reached.push(...modules.filter((other) => other.id !== home.id && isWarm(plan, other)));
  }
  if (rule.touch) reached.push(...modules.filter((other) => rule.touch(other) && geo.touching(home, other)));
  let people = [];
  if (rule.residents) {
    people = residents.filter((other) => (rule.residents === 'self' || other.key !== resident.key) && geo.gap(home, other.at) <= cells);
    if (rule.residents === 'commons') people = people.filter((other) => (other.rarity || DEFAULT_RESIDENT_RARITY) === DEFAULT_RESIDENT_RARITY);
    if (rule.residents === 'festive') people = people.filter(isFestiveResident);
    if (rule.residents === 'holders') people = people.filter(isFestiveHolder);
    if (rule.residents === 'nearest') people = people.sort((first, second) => geo.gap(home, first.at) - geo.gap(home, second.at) || (first.key < second.key ? -1 : 1)).slice(0, wholeOf((values || {})[rule.count || 'serves'] || 0));
  }
  return { cells, touch: !!rule.touch, ...(warmth ? { warmth } : {}), modules: [...new Set(reached.map((other) => other.id))], residents: people.map((other) => other.key) };
}

// Perks that need a piece in their range, and why they are off without one
const NEEDS_NEAR = { birdwatcher: 'no-greens', meterreader: 'no-meters', junkdealer: 'no-industry', townplanner: 'no-amenities', wreathmaker: 'no-festive' };

// Why a perk is off, or null when its condition holds
function conditionOf(id, resident, ctx) {
  const home = resident.at;
  if (id === 'nightowl' && !ctx.geo.nothingAbove(home)) return 'something-above';
  if (id === 'snowangel' && !ctx.geo.nothingAbove(home)) return 'something-above';
  if (id === 'dogowner' && !coversFloor(home, FIRST_FLOOR, ctx.floorMode) && !ctx.modules.some((other) => DOG_TERRACE_FAMILIES.includes(other.family) && ctx.geo.gap(home, other) <= PERKS.dogowner.reach)) return 'no-ground-or-terrace';
  if (id === 'stargazer' && home.z + home.h - 1 + FIRST_FLOOR < PERKS.stargazer.floor) return 'too-low';
  if (id === 'doorkeeper' && !coversFloor(home, FIRST_FLOOR, ctx.floorMode)) return 'not-ground';
  if (id === 'shopkeeper' && !ctx.modules.some((other) => isAmenity(other) && ctx.geo.touching(home, other))) return 'no-amenity';
  if (id === 'florist' && !ctx.modules.some((other) => isPlot(other) && ctx.geo.gap(home, other) <= PERKS.florist.reach)) return 'no-plots';
  if (id === 'snowshoveller' && !ctx.modules.some((other) => isSnowy(other) && ctx.geo.gap(home, other) <= PERKS.snowshoveller.reach)) return 'no-snowy';
  if (NEEDS_NEAR[id] && !ctx.modules.some((other) => other.id !== home.id && PERK_REACH[id].pieces(other) && ctx.geo.gap(home, other) <= PERKS[id].reach)) return NEEDS_NEAR[id];
  if (id === 'busybody' && ctx.deployed.filter((other) => other.key !== resident.key && ctx.geo.gap(home, other.at) <= PERKS.busybody.reach).length < PERKS.busybody.per) return 'few-residents';
  if (id === 'landlord' && !(ctx.previous[resident.key] && ctx.previous[resident.key].wants === true)) return 'wants-unmet';
  if (id === 'celebrity' && !ctx.modules.some((other) => PERK_AMENITY_GROUPS.leisure.includes(other.family) && ctx.geo.touching(home, other))) return 'no-leisure';
  if (id === 'headliner' && !ctx.geo.penthouse(home)) return 'not-penthouse';
  if (id === 'hermit' && floorRule(home, (floor) => ctx.deployed.some((other) => other.key !== resident.key && coversFloor(other.at, floor, ctx.floorMode)), true, ctx.floorMode)) return 'floor-shared';
  return null;
}

// Housed in the preferred type
function preferred(resident, geo) {
  const type = resident.perks && resident.perks.prefers;
  if (!type || !(resident.perks.perks || []).length) return false;
  if (type === 'penthouse') return geo.penthouse(resident.at);
  return (PREFERENCE_FAMILIES[type] || []).includes(resident.at.family);
}

// Every perk, amenity function and special module in one Arcology or Infinite layout
// residents: [{key, home, rarity, perks, notice, wants}]; info(moduleId): {owned, rarity, seed, special}
// previous: facts by key from the last filing; arcology: use the Arcology base stats
// frost: the Frost Line is live, so Frost Line tags add their bonus
export function computeEffects({ modules, residents = [], info = () => ({}), previous = {}, arcology = false, unlimited = false, floorRule: floorMode = FLOOR_RULES.covered, frost = false, frostCrops = 0, calmed = [] }) {
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const geo = geometry(modules);
  const deployed = residents.filter((resident) => resident.home !== null && resident.home !== undefined && byId.has(resident.home)).map((resident) => ({ ...resident, at: byId.get(resident.home) }));
  const ctx = { modules, geo, deployed, previous: previous || {}, floorMode };
  const out = {
    rules: arcology ? { budget: ARCOLOGY_WIRE_BUDGET, heads: { ...ARCOLOGY_PUMP_HEAD }, arc: unlimited ? { ...ARCOLOGY_RULES, unlimited: true } : ARCOLOGY_RULES } : { budget: null, heads: {} },
    perks: [], residents: {}, homes: {}, fx: {}, extra: { water: {}, power: {} },
    bricks: { cut: {}, add: {}, set: {}, half: {}, share: 0 }, luck: { offer: 0, delivery: 0, odds: 0, school: 0 },
    clinic: [], saves: 0, lit: [], sunlit: [], farms: {}, specials: {}, rarities: {}, amenities: {}, functions: {}, traits: {}, moduleRent: 0, standIns: [], calm: [], hushed: [], capacity: 0,
    arcology, warm: [], giftTags: 0,
  };
  const entry = (key) => {
    if (!out.residents[key]) out.residents[key] = { boost: 0, boosts: [], ignore: 0, rent: { pct: 0, flat: 0, share: 1, least: 0 }, wants: [], hates: [], reach: 0, serves: [], shared: 0, own: 0, preferred: false };
    return out.residents[key];
  };
  // A happiness boost with its source and giver
  const lift = (key, source, by, value) => {
    entry(key).boost += value;
    entry(key).boosts.push({ source, by, value });
  };
  const fxOf = (id) => {
    if (!out.fx[id]) out.fx[id] = { head: 0, budget: 0, bends: { power: 0, water: 0 }, nolimit: false, lines: 0, lift: false, supply: 0, power: 0, rain: 0, boost: 0, lamp: 0, light: 0, glare: 0, warm: false, sunlamp: false, floors: 0, clean: 0, spring: 0 };
    return out.fx[id];
  };
  const homeOf = (id) => {
    if (!out.homes[id]) out.homes[id] = { wards: 0, rooms: 0 };
    return out.homes[id];
  };
  const add = (need, id, amount) => {
    out.extra[need][id] = (out.extra[need][id] || 0) + amount;
  };
  const cut = (id, amount) => {
    out.bricks.cut[id] = (out.bricks.cut[id] || 0) + amount;
  };
  const near = (resident, cells, self = false) => deployed.filter((other) => (self || other.key !== resident.key) && geo.gap(resident.at, other.at) <= cells);
  const within = (resident, cells, test) => modules.filter((other) => test(other) && geo.gap(resident.at, other) <= cells);
  const touchingOf = (resident, test) => modules.filter((other) => test(other) && geo.touching(resident.at, other));
  for (const resident of deployed) entry(resident.key);

  // Special modules: owned pieces only
  for (const instance of modules) {
    const piece = info(instance.id) || {};
    if (!piece.owned) continue;
    const rarity = piece.rarity || DEFAULT_RESIDENT_RARITY;
    // Amenities draw water and power for their services; Bath steam a little more water
    if (arcology && piece.fn !== undefined) for (const need of supplyNeeds(instance.family, piece.extra || [])) add(need, instance.id, serviceDemand(instance.family, piece.fn, need, instanceCells(instance).length, piece.extra || []) + (need === 'water' && piece.fn === 'bathsteam' ? functionValue('bathsteam', 'water', rarity) : 0));
    // Module function cost class: Free costs nothing, Premium a few more Bricks
    if (arcology && piece.fn && MODULE_FUNCTIONS[piece.fn]) {
      out.functions[instance.id] = piece.fn;
      if (MODULE_FUNCTIONS[piece.fn].cost === 'free') out.bricks.set[instance.id] = 0;
      if (MODULE_FUNCTIONS[piece.fn].cost === 'bargain') out.bricks.half[instance.id] = true;
      if (MODULE_FUNCTIONS[piece.fn].cost === 'premium') out.bricks.add[instance.id] = (out.bricks.add[instance.id] || 0) + MODULE_PREMIUM_BRICKS;
    }
    const special = piece.special !== undefined ? piece.special : specialOf({ family: instance.family, rarity, seed: piece.seed });
    // Utility pieces: rarity raises their main stat, Arcology only; a special piece keeps its special instead
    if (arcology && !special && utilityBoost(instance.family, rarity) > 0) fxOf(instance.id).boost = utilityBoost(instance.family, rarity);
    if (!special || !SPECIAL_MODULES[special]) continue;
    out.specials[instance.id] = special;
    out.rarities[instance.id] = rarity;
    if (special === 'highlift') fxOf(instance.id).head += specialValue(special, 'head', rarity);
    if (special === 'twinturbine') fxOf(instance.id).power += specialValue(special, 'supply', rarity);
    if (special === 'copperrelay') fxOf(instance.id).budget += specialValue(special, 'reach', rarity);
    if (special === 'rainroof') fxOf(instance.id).rain += specialValue(special, 'supply', rarity);
    if (special === 'sunterrace') out.sunlit.push(instance.id);
    if (special === 'plantedsupport') out.farms[instance.id] = specialValue(special, 'farms', rarity);
    if (special === 'leanshacks') for (const need of ['water', 'power']) add(need, instance.id, -specialValue(special, 'cut', rarity));
    if (special === 'packedshacks') {
      homeOf(instance.id).rooms += specialValue(special, 'rooms', rarity);
      for (const need of ['water', 'power']) add(need, instance.id, specialValue(special, 'more', rarity));
    }
  }

  // Amenity functions: Commons by a seeded chance, rarer ones always and stronger; Arcology pieces with module functions skip them
  const functions = [];
  for (const instance of modules) {
    const piece = info(instance.id) || {};
    if (arcology && piece.fn !== undefined) continue;
    const fn = amenityFunction({ family: instance.family, rarity: piece.owned ? piece.rarity : DEFAULT_RESIDENT_RARITY, seed: piece.seed !== undefined ? piece.seed : instance.seed || 0 });
    if (!fn) continue;
    const table = AMENITY_FUNCTIONS[fn.kind];
    const reach = Math.max(1, Math.round(table.reach * Math.min(1, fn.strength)));
    functions.push({ instance, fn, table, reach });
    out.amenities[instance.id] = { ...fn, reach };
  }
  const reachedBy = (instance, reach) => deployed.filter((resident) => geo.gap(resident.at, instance) <= reach);

  // Module functions on residents (Arcology): served by geometry here, before water and power are known
  const placed = modules.filter((instance) => out.functions[instance.id]);
  const homesNow = deployed.map((resident) => ({ key: resident.key, at: resident.at }));
  const amenityList = modules.filter((instance) => (info(instance.id) || {}).fn !== undefined && serviceCategory(instance.family)).map((instance) => ({ instance, rarity: (info(instance.id) || {}).rarity, fn: out.functions[instance.id] || null, extra: (info(instance.id) || {}).extra || [], mod: (info(instance.id) || {}).mod || null }));
  const calm = new Set(arcology ? [...calmIds(modules, (id) => out.functions[id]), ...calmed] : []);
  const servedNow = arcology && amenityList.length > 0 ? assignServices({ amenities: amenityList, homes: homesNow, modules, supplied: () => true, calm, lights: lightReaches(modules, (id) => out.functions[id], (id) => (info(id) || {}).traits || [], (id) => (info(id) || {}).rarity) }) : null;
  const servedOf = (instance) => (servedNow && servedNow.amenities[instance.id] ? servedNow.amenities[instance.id].served : []);
  // Arcology: amenities working on geometry, with their category, range and supply needs, for named amenity wants
  out.standIns = servedNow ? Object.entries(servedNow.amenities).filter(([, entry]) => !entry.reason).map(([id, entry]) => ({ id: Number(id), category: entry.category, range: entry.range, supply: supplyNeeds(entry.family, entry.extra) })) : [];
  const reachOf = (instance, cells) => deployed.filter((resident) => cellDistance(instance, resident.at) <= cells);
  // The own traits a Billboard turns into a hate, for the card
  const viewTraits = (resident) => [...((resident.wants || []).some((want) => want.id === 'outward') ? [{ kind: 'want', id: 'outward' }] : []), ...((resident.hates || []).some((hate) => hate.id === 'view') ? [{ kind: 'hate', id: 'view' }] : [])];
  for (const instance of placed) {
    const fn = out.functions[instance.id];
    const rarity = (info(instance.id) || {}).rarity || DEFAULT_RESIDENT_RARITY;
    const reach = functionValue(fn, 'reach', rarity);
    if (fn === 'readingroom') for (const key of servedOf(instance)) entry(key).shared += functionValue(fn, 'boost', rarity);
    if (fn === 'bathsteam') for (const key of servedOf(instance)) lift(key, fn, instance.id, functionValue(fn, 'happy', rarity));
    if (fn === 'shrineofcalm') for (const resident of reachOf(instance, reach)) entry(resident.key).ignore += functionValue(fn, 'ignore', rarity);
    if (fn === 'kitchengarden') for (const resident of reachOf(instance, reach)) entry(resident.key).serves.push('food');
    if (fn === 'landmarkview') for (const resident of reachOf(instance, reach)) entry(resident.key).serves.push('lookout');
    if (fn === 'nightmarket') for (const resident of reachOf(instance, functionValue(fn, 'noise', rarity))) entry(resident.key).hates.push({ id: 'perk', perk: 'nightmarket', triggered: true, modules: [instance.id] });
    if (fn === 'billboard') {
      out.moduleRent += functionValue(fn, 'rent', rarity);
      for (const resident of reachOf(instance, reach).filter(hatesView)) entry(resident.key).hates.push({ id: 'perk', perk: 'billboard', triggered: true, modules: [instance.id], on: viewTraits(resident) });
    }
    if (fn === 'prefab') for (const other of besideOf(instance, fn)) cut(other.id, functionValue(fn, 'cut', rarity));
    if (fn === 'lamp') fxOf(instance.id).lamp = functionValue(fn, 'radius', rarity);
    signatureEffect(instance, fn, rarity);
  }
  // Extra traits (Run P1), after the functions so amenity demand is known
  if (arcology) {
    for (const instance of modules) {
      const traits = (info(instance.id) || {}).traits || [];
      if (traits.length === 0) continue;
      out.traits[instance.id] = traits;
      for (const trait of traits) traitEffect(instance, trait, PIECE_TRAITS[trait]);
    }
    // Festive residents in the home their kind loves
    for (const resident of deployed) {
      if ((FESTIVE_FAVOURITES[resident.festive] || []).includes(festiveOf(resident.at))) lift(resident.key, FAVOURITE_HOME, resident.at.id, FESTIVE_FAVOURITE_HAPPY);
    }
  }
  out.calm = [...calm];
  out.hushed = placed.filter((instance) => SIGNATURE_HUSHED.includes(out.functions[instance.id])).map((instance) => instance.id);

  // Takes some water or power demand off a home or a drawing amenity, never all of it
  function ease(instance, need, amount) {
    if (residentCapacity(instance) > 0) return add(need, instance.id, -amount);
    const drawn = out.extra[need][instance.id] || 0;
    if (drawn > 0) out.extra[need][instance.id] = Math.max(Math.min(drawn, TRAIT_LEAST_DEMAND), drawn - amount);
  }

  // Pieces a touch trait or function covers, wider beside a Service core
  function besideOf(instance, id) {
    return besidePieces(geo, modules, instance, aroundOf(id, (info(instance.id) || {}).traits));
  }

  // One extra trait's effect (Run P1): on the piece, what touches it, or residents in its cells
  function traitEffect(instance, id, trait) {
    const local = !!(trait.touch || trait.around);
    const touched = local ? besideOf(instance, id) : [];
    const reached = traitResidents(instance, trait, deployed);
    if (trait.rent) out.moduleRent += trait.rent;
    if (trait.lamp) fxOf(instance.id).lamp = Math.max(fxOf(instance.id).lamp, trait.lamp);
    if (trait.cut) cut(instance.id, trait.cut);
    if (trait.less) for (const other of local ? touched : [instance]) for (const need of trait.needs || ['water', 'power']) ease(other, need, trait.less);
    if (trait.bends) for (const other of [instance, ...touched]) for (const need of ['water', 'power']) fxOf(other.id).bends[need] += trait.bends;
    if (trait.ignore) for (const resident of reached) entry(resident.key).ignore += trait.ignore;
    if (trait.serves) for (const resident of reached) entry(resident.key).serves.push(...trait.serves);
    // A food place meets a wanted canteen, food stall or teahouse too
    if (trait.serves && trait.serves.includes('food')) for (const resident of reached) entry(resident.key).feeds = true;
    if (trait.warmth) out.warm.push({ home: instance.id, radius: trait.warmth });
    if (trait.perResident) {
      for (const resident of paidResidents(instance, trait, reached)) entry(resident.key).rent.flat += trait.perResident;
    }
    if (trait.happy && traitWorks(trait, instance, modules)) for (const resident of reached) lift(resident.key, id, instance.id, trait.happy);
  }

  // One signature trait's effect (Run M2): local only, by range or on the piece itself
  function signatureEffect(instance, fn, rarity) {
    const value = (stat) => functionValue(fn, stat, rarity);
    const noise = (perk, cells) => {
      for (const resident of reachOf(instance, cells)) entry(resident.key).hates.push({ id: 'perk', perk, triggered: true, modules: [instance.id] });
    };
    if (fn === 'latenight' || fn === 'neon') {
      fxOf(instance.id).lamp = value('lit');
      noise(fn, value('noise'));
    }
    if (fn === 'nightclinic') fxOf(instance.id).lamp = value('lit');
    if (fn === 'hotspring') add('water', instance.id, value('water'));
    if (fn === 'afterschool') for (const key of servedOf(instance)) entry(key).shared += value('boost');
    if (fn === 'gossip') for (const key of servedOf(instance)) lift(key, fn, instance.id, value('happy'));
    if (fn === 'panorama') for (const resident of reachOf(instance, value('reach'))) entry(resident.key).serves.push('lookout');
    if (fn === 'repairshop') for (const other of besideOf(instance, fn)) cut(other.id, value('cut'));
    if (SIGNATURE_SOURCES.includes(fn)) fxOf(instance.id).spring += value('spring');
    if (fn === 'selfcleaning') {
      add('water', instance.id, value('water'));
      fxOf(instance.id).clean = value('clean');
    }
    if (fn === 'tracker' && !modules.some((other) => other.id !== instance.id && other.z + other.h > instance.z && geo.gap(instance, other) <= value('cells'))) fxOf(instance.id).boost += value('boost');
    if (fn === 'tallmast') fxOf(instance.id).floors += value('floors');
    if (fn === 'warmlight') fxOf(instance.id).warm = true;
    if (fn === 'searchlight') Object.assign(fxOf(instance.id), { light: value('light'), glare: value('glare') });
    if (fn === 'solarlamp') fxOf(instance.id).sunlamp = true;
    if (fn === 'booster') {
      fxOf(instance.id).head += value('head');
      add('power', instance.id, value('power'));
    }
    if (fn === 'longline') fxOf(instance.id).budget += value('reach');
    if (fn === 'splitter') fxOf(instance.id).lines += value('lines');
    if (fn === 'overdrive') {
      fxOf(instance.id).power += value('power');
      noise(fn, value('cells'));
    }
    if (fn === 'seedexchange') for (const other of modules.filter((item) => item.id !== instance.id && isPlot(item) && plotTypeOf(item) !== PLANTER_BOX && geo.gap(instance, item) <= value('cells'))) cut(other.id, value('cut'));
    if (fn === 'planterlip') fxOf(instance.id).supply -= value('less');
    if (fn === 'twinrotor') {
      fxOf(instance.id).boost += value('boost');
      noise(fn, value('noise'));
    }
  }

  // Boost shares before values: Library and Mentor shared, a preference on its own
  for (const resident of deployed) {
    if (!preferred(resident, geo)) continue;
    Object.assign(entry(resident.key), { preferred: true, own: PREFERENCE_BOOST });
    lift(resident.key, PREFERENCE_PERK, resident.key, PREFERENCE_HAPPY);
  }
  for (const { instance, fn, table, reach } of functions) {
    if (fn.kind === 'library') for (const resident of reachedBy(instance, reach)) entry(resident.key).shared += table.boost * fn.strength;
  }
  for (const resident of deployed) {
    for (const perk of (resident.perks && resident.perks.perks) || []) {
      if (perk.id !== 'mentor') continue;
      for (const other of near(resident, PERKS.mentor.reach)) entry(other.key).shared += perk.values.boost / PERCENT;
    }
  }

  // Frost Line helpers: sculptors and whispered stables for the perks below
  const sculptors = deployed.flatMap((resident) => ((resident.perks && resident.perks.perks) || []).filter((perk) => SCULPTOR_PERKS.includes(perk.id)).map((perk) => ({ at: resident.at, reach: PERKS[perk.id].reach })));
  const whispered = new Set();
  const offers = [];
  const deliveries = [];
  const odds = [];
  const doublers = [];
  for (const resident of deployed) {
    const own = entry(resident.key);
    for (const perk of (resident.perks && resident.perks.perks) || []) {
      const reason = conditionOf(perk.id, resident, ctx);
      const values = boostedValues(perk, { shared: own.shared, own: own.own });
      const shown = { key: resident.key, id: perk.id, kind: PERKS[perk.id].kind, tier: PERKS[perk.id].tier, values, base: perk.values, active: !reason, reason, notice: !!resident.notice };
      out.perks.push(shown);
      if (reason) continue;
      applyPerk(perk.id, values, resident);
    }
    if (own.preferred) out.perks.push({ key: resident.key, id: PREFERENCE_PERK, kind: 'social', tier: 'general', values: { happy: PREFERENCE_HAPPY, boost: PREFERENCE_BOOST * PERCENT }, base: {}, active: true, reason: null, notice: !!resident.notice });
  }

  // One perk's effect on the layout
  function applyPerk(id, values, resident) {
    const own = entry(resident.key);
    const home = resident.at;
    const down = PERKS[id].down || {};
    const reach = PERKS[id].reach;
    switch (id) {
      case 'plumber': for (const pump of within(resident, reach, isPump)) fxOf(pump.id).head += values.head; break;
      case 'electrician': for (const relay of within(resident, reach, isRelay)) fxOf(relay.id).budget += wholeOf(values.reach); break;
      case 'pipefitter': fxOf(home.id).bends.water += wholeOf(values.bends); break;
      case 'lineworker': fxOf(home.id).bends.power += wholeOf(values.bends); break;
      case 'frugal': add('power', home.id, -values.power); break;
      case 'watersaver': add('water', home.id, -values.water); break;
      case 'tinkerer': for (const relay of touchingOf(resident, isRelay)) fxOf(relay.id).lines += wholeOf(values.lines); break;
      case 'steady':
        own.rent.pct += values.rent;
        own.rent.least += perkExtras(id, values, resident.rarity).least;
        break;
      case 'nightshift': case 'recluse': case 'earlyriser': case 'nightowl': case 'hermit': own.rent.pct += values.rent; break;
      case 'mason': {
        const structural = within(resident, reach, (other) => other.id !== home.id && isStructural(other));
        // An Ice sculptor or Stone Carver nearby makes the structural pieces in its reach count twice
        const pieces = structural.length + structural.filter((other) => sculptors.some((sculptor) => geo.gap(sculptor.at, other) <= sculptor.reach)).length;
        out.capacity += wholeOf(Math.min(MASON_STEPS, Math.floor(pieces / MASON_PIECES)) * values.bricks);
        break;
      }
      case 'gardener': for (const farm of within(resident, reach, isFarm)) cut(farm.id, wholeOf(values.bricks)); break;
      case 'scavenger': for (const piece of modules.filter((other) => (info(other.id) || {}).owned && ((info(other.id) || {}).rarity || DEFAULT_RESIDENT_RARITY) === DEFAULT_RESIDENT_RARITY)) cut(piece.id, wholeOf(values.bricks)); break;
      case 'neighbour': for (const other of near(resident, reach)) lift(other.key, id, resident.key, values.happy); break;
      case 'storyteller': for (const other of near(resident, reach).filter((item) => (item.rarity || DEFAULT_RESIDENT_RARITY) === DEFAULT_RESIDENT_RARITY)) lift(other.key, id, resident.key, values.happy); break;
      case 'host': {
        const nearest = near(resident, reach).sort((first, second) => geo.gap(home, first.at) - geo.gap(home, second.at) || (first.key < second.key ? -1 : 1)).slice(0, wholeOf(values.serves));
        for (const other of nearest) entry(other.key).serves.push('social');
        break;
      }
      case 'lucky': offers.push({ id, value: values.offer }); break;
      case 'courier': deliveries.push({ id, value: values.delivery }); break;
      case 'appraiser': case 'collector': odds.push({ id, value: values.odds }); break;
      case 'celebrity': case 'headliner': offers.push({ id, value: values.offerAll }); break;
      case 'chiefengineer': for (const relay of modules.filter(isRelay)) fxOf(relay.id).budget += wholeOf(values.reach); break;
      case 'engineer': for (const pump of modules.filter(isPump)) fxOf(pump.id).head += values.head; break;
      case 'overclocker': for (const pump of touchingOf(resident, isPump)) {
        fxOf(pump.id).head += values.head;
        add('power', pump.id, down.power);
      } break;
      case 'guardian': case 'elder':
        homeOf(home.id).wards += wholeOf(values.wards);
        add('power', home.id, down.power);
        add('water', home.id, down.water);
        break;
      case 'dogowner': for (const other of near(resident, reach)) entry(other.key).serves.push('park'); break;
      case 'foreman': out.bricks.share += values.share; break;
      case 'mediator': for (const other of near(resident, reach, true)) entry(other.key).ignore += wholeOf(values.ignore); break;
      case 'freshstart': for (const other of near(resident, reach)) entry(other.key).ignore += wholeOf(values.ignore); break;
      case 'landlord': own.rent.flat += wholeOf(values.perResident) * near(resident, reach).length; break;
      case 'hydrologist': for (const source of touchingOf(resident, isWaterSource)) fxOf(source.id).lift = true; break;
      case 'retired': fxOf(home.id).nolimit = true; break;
      case 'patron': for (const other of near(resident, reach, true)) entry(other.key).reach += wholeOf(values.amenity); break;
      case 'benefactor': {
        let left = perkExtras(id, values, resident.rarity).limit;
        for (const other of [...deployed].sort((first, second) => (first.key < second.key ? -1 : 1))) {
          const rent = ARCOLOGY_RENT[other.rarity] ?? ARCOLOGY_RENT[DEFAULT_RESIDENT_RARITY];
          const gift = Math.min(left, Math.max(BENEFACTOR_LEAST, Math.round(rent * values.rentAll / PERCENT)));
          entry(other.key).rent.flat += gift;
          left -= gift;
        }
        break;
      }
      case 'superintendent': out.saves += wholeOf(values.saves); break;
      case 'mentor': case 'cartographer': break;
      case 'carols': for (const other of near(resident, reach)) lift(other.key, id, resident.key, values.happy); break;
      case 'warmhands': out.warm.push({ home: home.id, radius: reach * wholeOf(values.warmth) }); break;
      case 'hotcocoa': case 'toymaker': {
        const nearest = near(resident, reach).sort((first, second) => geo.gap(home, first.at) - geo.gap(home, second.at) || (first.key < second.key ? -1 : 1)).slice(0, wholeOf(values.serves));
        for (const other of nearest) entry(other.key).serves.push(id === 'hotcocoa' ? 'food' : 'leisure');
        break;
      }
      case 'chimneysweep': for (const other of near(resident, reach, true)) entry(other.key).ignore += wholeOf(values.ignore); break;
      case 'bellringer': own.rent.flat += wholeOf(values.perResident) * near(resident, reach).length; break;
      case 'snowangel': lift(resident.key, id, resident.key, values.happy); break;
      case 'giftwrapper': out.giftTags += wholeOf(values.tags); break;
      case 'reindeerwhisperer': for (const stable of within(resident, reach, isStable)) whispered.add(stable.id); break;
      case 'eggnog': own.rent.flat += wholeOf(values.rent) + within(resident, reach, isFood).reduce((sum, other) => sum + (isCocoa(other) ? PERKS.eggnog.near.cocoa : PERKS.eggnog.near.food), 0); break;
      case 'heist': {
        const festiveNear = within(resident, reach, isFestivePiece).length + near(resident, reach).filter(isFestiveHolder).length;
        if (festiveNear > 0) lift(resident.key, id, resident.key, Math.min(values.most, festiveNear * values.happy));
        break;
      }
      case 'sleighbells':
        for (const other of near(resident, reach)) {
          entry(other.key).rent.flat += wholeOf(values.rent);
          if (isFestiveResident(other)) lift(other.key, id, resident.key, values.happy);
        }
        break;
      case 'cheerful': case 'stargazer': lift(resident.key, id, resident.key, values.happy); break;
      case 'doorkeeper': case 'shopkeeper': own.rent.flat += wholeOf(values.pays); break;
      case 'florist': own.rent.flat += wholeOf(values.pays) * Math.min(PERKS.florist.most, within(resident, reach, isPlot).length); break;
      case 'snowshoveller': own.rent.flat += wholeOf(values.pays) * Math.min(PERKS.snowshoveller.most, within(resident, reach, isSnowy).length); break;
      case 'draughtproofer': for (const next of touchingOf(resident, isHomePiece)) add('power', next.id, -values.power); break;
      case 'leakfixer': for (const next of touchingOf(resident, isHomePiece)) add('water', next.id, -values.water); break;
      case 'bookkeeper': {
        const nearest = near(resident, reach).sort((first, second) => geo.gap(home, first.at) - geo.gap(home, second.at) || (first.key < second.key ? -1 : 1)).slice(0, wholeOf(values.collects));
        for (const other of nearest) entry(other.key).rent.flat += PERKS.bookkeeper.gift;
        break;
      }
      case 'bookclub': for (const other of near(resident, reach)) entry(other.key).serves.push('culture'); break;
      case 'towncrier': for (const other of near(resident, reach)) lift(other.key, id, resident.key, values.happy); break;
      case 'quartermaster': out.capacity += wholeOf(values.capacity); break;
      case 'mistletoe': for (const other of near(resident, reach, true)) lift(other.key, id, resident.key, values.happy); break;
      case 'icesculptor': case 'stonecarver': break;
      case 'busybody': lift(resident.key, id, resident.key, values.happy * Math.min(PERKS.busybody.most, Math.floor(near(resident, reach).length / PERKS.busybody.per))); break;
      case 'birdwatcher': lift(resident.key, id, resident.key, values.happy * Math.min(PERKS.birdwatcher.most, nearestPieces(geo, home, modules, isGreen, reach).length)); break;
      case 'meterreader': case 'junkdealer': case 'wreathmaker': own.rent.flat += wholeOf(values.pays) * Math.min(PERKS[id].most, nearestPieces(geo, home, modules, PERK_REACH[id].pieces, reach).length); break;
      case 'caretaker': for (const next of nearestPieces(geo, home, modules, isHomePiece, reach, PERKS.caretaker.homes)) add('power', next.id, -values.power); break;
      case 'townplanner': out.capacity += wholeOf(values.capacity) * Math.min(PERKS.townplanner.most, new Set(nearestPieces(geo, home, modules, isAmenity, reach).map(amenityKind)).size); break;
      case 'partyhost': for (const other of near(resident, reach).filter(isFestiveResident)) lift(other.key, id, resident.key, values.happy); break;
      default: break;
    }
    // Downsides and the rest of the trade-offs, kept apart from upsides
    if (id === 'nightshift' || id === 'junkdealer') for (const other of near(resident, reach)) lift(other.key, id, resident.key, down.happy);
    if (id === 'recluse') own.hates.push({ id: 'perk', perk: id, triggered: near(resident, reach).length > 0, residents: near(resident, reach).map((other) => other.key) });
    if (id === 'greenthumb' || id === 'siphon' || id === 'alchemist') doublers.push({ resident, reach, factor: values.farms });
    if (id === 'greenthumb') add('water', home.id, down.water);
    if (id === 'siphon') for (const piece of within(resident, reach, isIndustry)) out.bricks.add[piece.id] = (out.bricks.add[piece.id] || 0) + down.bricks;
    if (id === 'earlyriser') own.wants.push({ id: 'outward', perk: id, judge: true });
    if (id === 'chatterbox') {
      for (const other of near(resident, reach)) lift(other.key, id, resident.key, values.happy);
      own.wants.push({ id: 'perk', perk: id, met: near(resident, CROWD_REACH).length >= COMPANY_WANT });
    }
    if (id === 'musician') {
      for (const other of near(resident, reach)) {
        entry(other.key).serves.push('leisure');
        const noise = (other.hates || []).filter((hate) => PERK_NOISE_HATES.includes(hate.id));
        if (noise.length > 0) entry(other.key).hates.push({ id: 'perk', perk: id, triggered: true, residents: [resident.key], on: [...new Set(noise.map((hate) => hate.id))].map((hate) => ({ kind: 'hate', id: hate })) });
      }
    }
    if (id === 'celebrity') own.hates.push({ id: 'perk', perk: id, triggered: near(resident, CROWD_REACH).length > down.crowd, residents: near(resident, CROWD_REACH).map((other) => other.key) });
    if (id === 'collector') own.rent.share *= down.rentShare;
    if (id === 'ratking') {
      own.rent.share *= down.rentShare;
      for (const other of near(resident, reach)) lift(other.key, id, resident.key, down.happy);
      for (const piece of modules.filter((other) => !(info(other.id) || {}).owned)) cut(piece.id, wholeOf(values.bricks));
    }
    if (id === 'alchemist') {
      for (const source of touchingOf(resident, isWaterSource)) fxOf(source.id).supply += values.supply;
      for (const farm of within(resident, reach, isFarm)) add('power', farm.id, down.power);
    }
    if (id === 'nightmayor') {
      for (const other of near(resident, reach)) out.lit.push({ key: other.key, amount: values.happy, by: resident.key });
      add('power', home.id, down.power);
    }
  }

  // A Workshop with its whole set keeps a bunk more for an elf (Run B1)
  if (arcology) for (const [id, elves] of Object.entries(extraBunks(modules, deployed))) homeOf(id).elves = elves;
  // Festive modules: a Reindeer stable (twice with a whisperer) and the tree plaza lift residents in reach
  for (const instance of modules) {
    const own = festiveModule(instance.fv);
    if (!own || !own.happy) continue;
    const value = own.happy * (whispered.has(instance.id) ? 2 : 1);
    for (const resident of deployed.filter((item) => geo.gap(instance, item.at) <= own.reach)) lift(resident.key, festiveOf(instance), instance.id, value);
  }
  // Frost Line tags while the event is live: festive residents and winter crops add offer luck, festive modules Delivery luck
  const tag = frostTagLuck({ residents: deployed.filter(isFestiveHolder).length, modules: modules.filter((instance) => festiveOf(instance)).length, crops: frostCrops }, frost);
  if (tag.offer > 0) offers.push({ id: 'frostline', value: tag.offer });
  if (tag.delivery > 0) deliveries.push({ id: 'frostline', value: tag.delivery });

  // Amenity functions on residents
  const clinicTaken = new Set();
  for (const { instance, fn, table, reach } of functions) {
    const reached = reachedBy(instance, reach);
    if (fn.kind === 'clinic') {
      const covers = Math.max(1, Math.round(table.covers * fn.strength));
      const nearest = reached.filter((resident) => !clinicTaken.has(resident.key)).sort((first, second) => geo.gap(instance, first.at) - geo.gap(instance, second.at) || (first.key < second.key ? -1 : 1)).slice(0, covers);
      for (const resident of nearest) clinicTaken.add(resident.key);
    }
    if (fn.kind === 'school') for (const resident of reached.filter((item) => (item.rarity || DEFAULT_RESIDENT_RARITY) === DEFAULT_RESIDENT_RARITY)) out.luck.school += table.offer * fn.strength;
    if (fn.kind === 'shrine') for (const resident of reached) entry(resident.key).ignore += Math.max(1, wholeOf(table.ignore * Math.max(1, fn.strength)));
    if (fn.kind === 'canteen') {
      for (const resident of reached) entry(resident.key).serves.push('food');
      out.farms[instance.id] = Math.max(out.farms[instance.id] || 0, table.farms);
    }
    if (fn.kind === 'bathhouse') {
      for (const resident of reached) lift(resident.key, fn.kind, instance.id, table.happy * fn.strength);
      add('water', instance.id, table.water);
    }
  }
  // Food: farms count one, Canteens and Planted supports their own; farm perks double what is in range
  for (const instance of modules) if (isFarm(instance)) out.farms[instance.id] = Math.max(out.farms[instance.id] || 0, 1);
  for (const id of Object.keys(out.farms)) {
    const instance = byId.get(Number(id));
    const factor = Math.max(1, ...doublers.filter((item) => geo.gap(item.resident.at, instance) <= item.reach).map((item) => item.factor));
    out.farms[id] *= factor;
  }
  out.clinic = [...clinicTaken].sort();
  out.luck.offer = luckTotal(offers);
  out.luck.delivery = luckTotal(deliveries);
  out.luck.odds = luckTotal(odds);
  out.luck.school = Math.round(out.luck.school * PERCENT) / PERCENT;
  // Each luck source on its own line of the chance maths
  out.luck.parts = { offer: [...luckParts(offers), ...(out.luck.school > 0 ? [{ id: 'school', value: out.luck.school }] : [])], delivery: luckParts(deliveries) };
  return out;
}

// True when the residents (by rarity) fit a home with its wards and packed rooms; wards are Commons only
// kinds: their festive kinds; a bunk more is for an elf (Run B1)
export function homeFits(instance, rarities, homes = {}, kinds = []) {
  const extra = homes[instance.id] || { wards: 0, rooms: 0 };
  const room = residentCapacity(instance) + (extra.rooms || 0) + (kinds.includes('elf') ? extra.elves || 0 : 0);
  const others = rarities.filter((rarity) => (rarity || DEFAULT_RESIDENT_RARITY) !== DEFAULT_RESIDENT_RARITY).length;
  return rarities.length <= room + (extra.wards || 0) && others <= room;
}

// Short text key of the effects that change services, for result caches
export function effectsKey(effects) {
  if (!effects) return '';
  return JSON.stringify([effects.rules, effects.fx, effects.extra]);
}

// Water and power extras of the effects merged into a resident extras object
export function mergeExtra(base, effects) {
  if (!effects) return base;
  const merged = { water: { ...(base.water || {}) }, power: { ...(base.power || {}) } };
  for (const need of ['water', 'power']) for (const [id, amount] of Object.entries(effects.extra[need])) merged[need][id] = (merged[need][id] || 0) + amount;
  return merged;
}
