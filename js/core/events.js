import { FROST_LINE, NEW_YEAR, CORE_SKINS, STALL_SKINS } from '../config.js';
import { festiveOf, isFestiveResident } from './festive.js';

// Events whose residents and modules are marked on their cards; a later event adds its id here and carries it as event
export const EVENT_IDS = [FROST_LINE.id, NEW_YEAR.id];

// The event a resident record or a piece came from, or null
export function eventOf(item) {
  if (!item) return null;
  if (festiveOf(item) || isFestiveResident(item)) return FROST_LINE.id;
  if (isStallSkin(item.es)) return STALL_SKINS[item.es].event;
  return EVENT_IDS.includes(item.event) ? item.event : null;
}

// Market stall looks: an id, and the pieces it fits
export const isStallSkin = (id) => typeof id === 'string' && Object.hasOwn(STALL_SKINS, id);
export const stallSkinFits = (id, family) => isStallSkin(id) && STALL_SKINS[id].family === family;
// The look a stall is drawn in: the skin it wears, else its own
export const stallLookOf = (variant) => (isStallSkin(variant.ek) ? variant.ek : variant.es);
// The event a kept skin came from, or null
export const eventOfSkin = (id) => ((isStallSkin(id) ? STALL_SKINS[id] : Object.hasOwn(CORE_SKINS, id) ? CORE_SKINS[id] : {}).event || null);
