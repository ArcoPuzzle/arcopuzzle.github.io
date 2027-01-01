import { FESTIVE_MODULES, FESTIVE_MODULE_ODDS, FESTIVE_RESIDENTS, NEW_YEAR_RESIDENTS, FROST_TAG, WARMTH_SOURCES } from '../config.js';

// Festive pieces (Frost Line, Run E1): lookups shared by the browser and the Worker; no other game module imported
export const FESTIVE_IDS = Object.keys(FESTIVE_RESIDENTS);
export const FESTIVE_MODULE_IDS = Object.keys(FESTIVE_MODULES);
export const DAILY_FESTIVE_IDS = FESTIVE_MODULE_IDS.filter((id) => FESTIVE_MODULES[id].daily);
export const TRAY_FESTIVE_IDS = FESTIVE_MODULE_IDS.filter((id) => !FESTIVE_MODULES[id].daily && !FESTIVE_MODULES[id].special && !FESTIVE_MODULES[id].exchange);
// Only from the Exchange (Run E4): the Snow machine
export const EXCHANGE_ONLY_IDS = FESTIVE_MODULE_IDS.filter((id) => FESTIVE_MODULES[id].exchange);
// Special modules (Run E3): signed like residents, never rolled in a Delivery
export const SPECIAL_IDS = FESTIVE_MODULE_IDS.filter((id) => FESTIVE_MODULES[id].special);

export const festiveModule = (fv) => (typeof fv === 'string' && Object.hasOwn(FESTIVE_MODULES, fv) ? FESTIVE_MODULES[fv] : null);
export const isSpecial = (fv) => !!festiveModule(fv) && !!festiveModule(fv).special;
// Festive id of a placed piece or variant, or null
export const festiveOf = (instance) => (instance && festiveModule(instance.fv) ? instance.fv : null);
// A festive id is kept only on its own base family
export const festiveFits = (fv, family) => !!festiveModule(fv) && festiveModule(fv).family === family;
// Own demand of a festive piece for water or power
export const festiveDemand = (instance, need) => (festiveModule(instance && instance.fv) || {})[need] || 0;
// A festive piece whose own demand replaces its base family's
export const ownDemandOnly = (instance) => !!(festiveModule(instance && instance.fv) || {}).ownDemand;
// A festive piece that never counts as industry, smoke or noise
export const isCleanFestive = (instance) => !!(festiveModule(instance && instance.fv) || {}).clean;
// Amenity a piece serves: a festive one may serve none
export function amenityTypeOf(instance, familyAmenity) {
  const own = festiveModule(instance && instance.fv);
  return own && Object.hasOwn(own, 'amenity') ? own.amenity : familyAmenity;
}
// Heat radius in cells: festive heat sources, then the generator room and bathhouse
export const warmthOf = (instance) => (festiveModule(instance.fv) ? festiveModule(instance.fv).warmth || 0 : WARMTH_SOURCES[instance.family] || 0);
// Kinds a resident record may carry: the Frost Line's and the New Year's
export const isEventKind = (kind) => typeof kind === 'string' && (Object.hasOwn(FESTIVE_RESIDENTS, kind) || Object.hasOwn(NEW_YEAR_RESIDENTS, kind));
// A resident's event kind, or null
export const eventKindOf = (record) => (record && isEventKind(record.festive) ? record.festive : null);
// A resident's Frost Line kind, or null
export const festiveKindOf = (record) => (isFestiveResident(record) ? record.festive : null);
export const isFestiveResident = (record) => !!record && Object.hasOwn(FESTIVE_RESIDENTS, record.festive);

// The variant a festive module is built from
export function festiveVariant(fv, seed) {
  const own = festiveModule(fv);
  return own ? { family: own.family, fp: own.fp, h: own.h, seed: seed >>> 0, mask: 15, roof: false, fv } : null;
}

// One festive module for a Delivery: rarer modules less often; the piece takes the module's rarity
export function rollFestiveModule(rng) {
  const fv = rng.weighted(TRAY_FESTIVE_IDS.map((id) => [id, FESTIVE_MODULE_ODDS[FESTIVE_MODULES[id].rarity] || 0]));
  const own = FESTIVE_MODULES[fv];
  return { family: own.family, fp: own.fp, rarity: own.rarity, seed: rng.int(1, 0x7fffffff), fv };
}

// Frost Line tag bonus in percent while the event is live: offers from residents and crops, Deliveries from modules
export function frostTagLuck({ residents = 0, modules = 0, crops = 0 }, live) {
  if (!live) return { offer: 0, delivery: 0 };
  const most = FROST_TAG.most;
  return { offer: Math.min(most, residents * FROST_TAG.residentOffer + crops * FROST_TAG.cropOffer), delivery: Math.min(most, modules * FROST_TAG.moduleDelivery) };
}

// Festive modules first in a tray list, keeping the rest in order
export const festiveFirst = (list, of = (item) => item) => [...list.filter((item) => festiveOf(of(item))), ...list.filter((item) => !festiveOf(of(item)))];
