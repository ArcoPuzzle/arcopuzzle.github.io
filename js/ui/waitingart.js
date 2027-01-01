import { isLadderKey } from '../core/ladderrewards.js';
import { COPY } from './copy.js';
import { node, fill } from './svgkit.js';
import { makeEnvelope } from './envelope.js';
import { presentArt, clipArt } from './deskart.js';
import { deliverySource, isFestiveSource, lastMinute } from '../core/waiting.js';
import { dailyNumber } from '../core/puzzleplay.js';

// Pictures of rewards waiting in the Collection, in the style of the results envelopes: each one is its own button
const SHEET_ROWS = 2; // applicant lines on the signing sheet

const fromDaily = (date) => fill(COPY.waitingFromDaily, { number: dailyNumber(date) });

// Where a Delivery came from, as its envelope says it
export function deliveryFrom(source) {
  if (source.kind === 'daily' && source.date) return fromDaily(source.date);
  return source.kind === 'frost' ? COPY.festiveFrom.milk : COPY.waitingFrom[source.kind] || '';
}

// The Daily's signing sheet on a clip, stamped with the last minute it can be signed
export function signingSheet(reward) {
  const button = node('button', 'waiting-art signing-sheet');
  button.type = 'button';
  const from = isLadderKey(reward.date) ? COPY.waitingFrom.ladder : fromDaily(reward.date);
  const expiry = fill(COPY.waitingExpires, lastMinute(reward.expires));
  const paper = node('span', 'signing-paper');
  paper.append(node('strong', 'env-title', COPY.applicationCard), node('span', 'signing-from', from));
  for (let row = 0; row < SHEET_ROWS; row++) paper.append(node('span', 'signing-row'));
  paper.append(node('span', 'signing-line', COPY.applicationSignHere), node('span', 'signing-stamp', expiry));
  button.append(paper, clipArt());
  button.setAttribute('aria-label', `${COPY.applicationCard}, ${from}. ${expiry.replace('\n', ', ')}`);
  return button;
}

// A Delivery's envelope: kraft paper for a permit, icy blue for a festive one
export function deliveryEnvelope(delivery) {
  const source = deliverySource(delivery.origin);
  const from = deliveryFrom(source);
  const button = isFestiveSource(source) || delivery.festive ? makeEnvelope({ festive: from || COPY.festiveFrom.milk }) : makeEnvelope({ permit: from });
  button.classList.add('waiting-art');
  return button;
}

// The cookies' envelope: the festive one with a gingerbread stamp
export function cookieEnvelope(piece) {
  const button = makeEnvelope({ festive: COPY.festiveFrom[piece], person: true });
  button.classList.add('waiting-art');
  return button;
}

// A player's gift: a wrapped present with the sender on its tag
export function giftPresent(sender) {
  const button = node('button', 'waiting-art gift-present');
  button.type = 'button';
  const tag = node('span', 'gift-tag');
  tag.append(node('span', 'gift-tag-from', COPY.giftTagFrom), node('strong', 'gift-tag-name', sender));
  button.append(presentArt(), tag);
  button.setAttribute('aria-label', `${COPY.giftCard}. ${fill(COPY.giftFrom, { name: sender })}`);
  return button;
}
