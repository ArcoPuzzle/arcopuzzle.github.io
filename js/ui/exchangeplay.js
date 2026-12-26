import { GIFT_TAGS } from '../config.js';
import { COPY } from './copy.js';
import { giftRoll } from '../core/gifts.js';

// The Exchange and gifts in the browser (Run E4): the Worker decides everything; the test page sends nothing
const TEST_GIFT_SEED = 0x51f7; // the sample envelope's roll on the test page

export function createExchange({ api, test = false }) {
  // The form's view: the balance, a Snow machine owned, seeds known; or why there is none
  async function load() {
    if (test) return { test: true, snowflakes: null, snowMachine: false, seeds: [] };
    if (!api.user()) return { signedOut: true };
    const result = await api.exchange();
    if (!result.ok) return { error: result.error === 'event-closed' ? 'closed' : 'failed' };
    return result.data;
  }
  // One order; the test page orders and spends nothing
  const order = async (line) => (test ? { ok: true, test: true } : api.exchangeOrder(line.id));
  return { load, order, test };
}

export function createGifts({ api, test = false }) {
  async function load() {
    if (test) return { test: true, tags: { total: GIFT_TAGS.base, used: 0 }, sent: [], received: [{ id: 0, from: COPY.giftTestFrom, kind: 'resident', opened: null, result: null }] };
    if (!api.user()) return { signedOut: true };
    const result = await api.gifts();
    if (!result.ok) return { error: result.error === 'event-closed' ? 'closed' : 'failed' };
    return result.data;
  }
  const send = async (to, kind) => (test ? { ok: true, test: true } : api.giftSend(to, kind));
  // The test page's sample envelope rolls here and goes nowhere
  async function open(gift) {
    if (!test) return api.giftOpen(gift.id);
    const roll = giftRoll(gift.kind, TEST_GIFT_SEED);
    return { ok: true, test: true, data: { result: roll.resident ? { resident: { name: roll.resident.name, festive: roll.resident.festive } } : { delivery: 0 } } };
  }
  // Gifts not yet noted, marked noted at once; none on the test page or signed out
  async function fresh() {
    if (test || !api.user()) return [];
    const result = await api.gifts();
    if (!result.ok) return [];
    const unseen = result.data.received.filter((gift) => gift.fresh);
    if (unseen.length > 0) await api.giftsSeen();
    return unseen;
  }
  return { load, send, open, fresh, test };
}
