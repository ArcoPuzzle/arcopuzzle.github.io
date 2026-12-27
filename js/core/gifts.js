import { GIFT_TAGS, GIFT_KINDS } from '../config.js';
import { makeRng } from './rng.js';
import { rollFestiveResident } from './festiveresidents.js';
import { festiveDelivery } from './festivedaily.js';

// Frost Line gifts (Run E4): tags, who may receive, and the festive roll; shared by the desk and the Worker
const GIFT_ROLL_SALT = 0x6d2b79f5; // keeps a gift's roll apart from other rolls
export const GIFT_RESIDENT_ID = 'gift'; // roll id of a gifted festive resident
const POST_OFFICE_KEY = ':fpostoffice'; // a placed Post office's plan key ends so

// Tag values a resident's stored perks give: the Gift wrapper's
export const wrapperTags = (perks) => ((perks && perks.perks) || []).filter((perk) => perk.id === 'giftwrapper').reduce((sum, perk) => sum + (Number(perk.values && perk.values.tags) || 0), 0);
// A filed plan with a Post office placed in it
export const postOfficePlaced = (plan) => !!plan && Array.isArray(plan.pieces) && plan.pieces.some((piece) => typeof piece.key === 'string' && piece.key.endsWith(POST_OFFICE_KEY));

// Every tag a player has: the base three, Santa, each Gift wrapper, a placed Post office, any bought
export function giftTagCount({ santa = false, wrappers = 0, postOffice = false, bought = 0 }) {
  return GIFT_TAGS.base + (santa ? GIFT_TAGS.santa : 0) + Math.max(0, Math.round(wrappers)) + (postOffice ? GIFT_TAGS.postoffice : 0) + Math.max(0, bought);
}

// Why a gift may not go, or null: closed, a bad kind, nobody by that name, yourself, sent before, no tag left
export function sendProblem({ open, kind, sender, receiver, sentTo = [], used, total }) {
  if (!open) return 'closed';
  if (!GIFT_KINDS.includes(kind)) return 'bad-kind';
  if (!receiver) return 'no-player';
  if (receiver === sender) return 'gift-self';
  if (sentTo.includes(receiver)) return 'already-sent';
  if (used >= total) return 'no-tags';
  return null;
}

// The roll a gift brings, from its stored seed: a festive resident (Santa only while the receiver has none) or a festive Delivery
export function giftRoll(kind, seed, { santaOwned = false, owned = [] } = {}) {
  const mixed = (seed ^ GIFT_ROLL_SALT) >>> 0;
  if (kind === 'resident') return { resident: rollFestiveResident(mixed, GIFT_RESIDENT_ID, { santaOwned, owned }) };
  return { delivery: festiveDelivery(makeRng(mixed)) };
}

// The origin a gift's grant is stored under, once per gift
export const giftOrigin = (id) => `gift:${id}`;
