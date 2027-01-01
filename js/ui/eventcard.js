import { COPY } from './copy.js';
import { node } from './svgkit.js';
import { snowflakeIcon } from './snowflake.js';
import { burstIcon } from './burst.js';
import { eventOf, eventOfSkin } from '../core/events.js';

// An event item's card: the event's scene behind the figure and its stamp and name on hover
// A later event adds its stamp here, its names in COPY.eventNames and COPY.eventEditions, and its scene in CSS under [data-event]
const EVENT_STAMPS = { frostline: snowflakeIcon, newyear27: burstIcon };
const STAMP_PX = 14; // stamp drawing on a card

export const eventName = (id) => COPY.eventNames[id] || id;
// Name colour of an event's things, each event its own
const EVENT_MARKS = { frostline: 'frost-mark', newyear27: 'newyear-mark' };
export const eventMark = (id) => EVENT_MARKS[id] || '';
export const skinMark = (skin) => eventMark(eventOfSkin(skin));
// "Frost Line · Winter 26"
export const eventLine = (id) => [eventName(id), COPY.eventEditions[id]].filter(Boolean).join(' · ');

export function eventStamp(id, size = STAMP_PX) {
  const stamp = node('span', 'event-stamp');
  if (EVENT_STAMPS[id]) stamp.append(EVENT_STAMPS[id](size));
  return stamp;
}

// Marks a card or photo when its resident or piece is from an event
export function dressEventCard(card, item) {
  const id = eventOf(item);
  if (!id) return card;
  card.dataset.event = id;
  const mark = node('span', 'event-mark');
  mark.append(eventStamp(id), node('span', 'event-line', eventLine(id)));
  card.append(mark);
  return card;
}
