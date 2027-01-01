import { FROST_LINE, NEW_YEAR } from '../config.js';
import { festiveOf, isFestiveResident } from './festive.js';

// Events whose residents and modules are marked on their cards; a later event adds its id here and carries it as event
export const EVENT_IDS = [FROST_LINE.id, NEW_YEAR.id];

// The event a resident record or a piece came from, or null
export function eventOf(item) {
  if (!item) return null;
  if (festiveOf(item) || isFestiveResident(item)) return FROST_LINE.id;
  return EVENT_IDS.includes(item.event) ? item.event : null;
}
