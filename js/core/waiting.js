import { DAILY_ZONE } from './daily.js';
import { isLadderKey } from './ladderrewards.js';

// What a waiting Delivery came from, by its stored origin: {kind, date}
// kind: daily, ladder, frost (the Pool of Milk), gift, or other
export function deliverySource(origin) {
  const text = typeof origin === 'string' ? origin : '';
  if (isLadderKey(text)) return { kind: 'ladder', date: null };
  const [kind, rest] = text.split(':');
  if (kind === 'daily' || kind === 'frost') return { kind, date: rest || null };
  return { kind: kind === 'gift' ? 'gift' : 'other', date: null };
}

// Milk and gifts bring festive modules, every other Delivery plain ones
export const isFestiveSource = ({ kind }) => kind === 'frost' || kind === 'gift';

const LAST_TIME = { hour: 'numeric', minute: '2-digit', timeZone: DAILY_ZONE }; // last minute it is open
const LAST_DAY = { month: 'short', day: 'numeric', timeZone: DAILY_ZONE }; // and its day

// The last minute before an expiry, as the Eastern clock reads it
export function lastMinute(expires) {
  const last = new Date(expires - 1);
  return { time: last.toLocaleTimeString('en-US', LAST_TIME), day: last.toLocaleDateString('en-US', LAST_DAY) };
}
