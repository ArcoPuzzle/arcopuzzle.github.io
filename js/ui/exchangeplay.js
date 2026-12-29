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

// The Frost Line badge on the desk (Run FL2): the Worker says whether it is ready and grants it on the claim
export function createFrostBadge({ api, test = false }) {
  let claimedHere = false;
  async function load() {
    if (test) return { test: true, ready: true, claimed: claimedHere };
    if (!api.user()) return { signedOut: true };
    const result = await api.frostBadge();
    return result.ok ? result.data : { error: 'failed' };
  }
  async function claim() {
    if (!test) return api.claimFrostBadge();
    claimedHere = true;
    return { ok: true, test: true, data: { claimed: true, ready: true } };
  }
  return { load, claim, test };
}

const TEST_KIND_KEY = 'arco.testGift'; // the kind the test page's sample held last
// A resident first, then the other kind after each refresh
function nextTestKind(storage) {
  try {
    const kind = storage.getItem(TEST_KIND_KEY) === 'resident' ? 'delivery' : 'resident';
    storage.setItem(TEST_KIND_KEY, kind);
    return kind;
  } catch {
    return 'resident';
  }
}

export function createGifts({ api, test = false, storage = globalThis.sessionStorage }) {
  // The test page's sample stays opened until a refresh
  const sample = { id: 0, from: COPY.giftTestFrom, kind: test ? nextTestKind(storage) : 'resident', opened: null, result: null };
  async function load() {
    if (test) return { test: true, tags: { total: GIFT_TAGS.base, used: 0 }, sent: [], received: [{ ...sample }] };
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
    const result = roll.resident ? { resident: { name: roll.resident.name, festive: roll.resident.festive } } : { delivery: 0 };
    Object.assign(sample, { opened: Date.now(), result });
    // What the scene shows, kept on the page only
    return { ok: true, test: true, data: { result, ...(roll.resident ? { record: roll.resident } : { piece: { ...roll.delivery, id: 0 } }) } };
  }
  // Gifts still wrapped, for the menu's dot and the Collection; noted as seen once read
  async function waiting() {
    const view = await load();
    if (!view.received) return [];
    if (!test && view.received.some((gift) => gift.fresh)) await api.giftsSeen();
    return view.received.filter((gift) => !gift.opened);
  }
  return { load, send, open, waiting, test };
}
