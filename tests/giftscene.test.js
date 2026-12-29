import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';

installFakeDom();
const { playGift, giftOpening } = await import('../js/ui/giftscene.js');
const { createGifts } = await import('../js/ui/exchangeplay.js');

const GIFT = { id: 4, from: 'mira' };
const page = () => document.querySelector('.gift-scene-from');
const opening = (data, shows = {}) => playGift({ gift: GIFT, reducedMotion: true, open: async () => ({ ok: true, data }), showResident: async () => {}, showDelivery: async () => true, ...shows });

test('a gift plays its own scene under the sender\'s name, then the screen comes back', async () => {
  const played = [];
  const seen = (kind, answer) => async (data) => {
    played.push([kind, data.result, page().textContent, giftOpening()]);
    return answer;
  };
  const shows = { showResident: seen('resident'), showDelivery: seen('delivery', true) };
  const resident = { resident: { id: 7, name: 'Pip' } };
  const first = await opening({ result: resident }, shows);
  const second = await opening({ result: { delivery: 31 } }, shows);
  assert.deepEqual(played, [['resident', resident, 'A gift from mira', true], ['delivery', { delivery: 31 }, 'A gift from mira', true]]);
  assert.deepEqual([first.ok, first.shown, second.ok, second.shown], [true, false, true, true]);
  assert.equal(page(), null);
  assert.equal(giftOpening(), false);
});

test('a refused gift plays nothing and keeps its reason; a scene that fails never loses the gift', async () => {
  const refuse = (open) => opening(null, { open, showResident: () => assert.fail('no scene'), showDelivery: () => assert.fail('no scene') });
  assert.equal((await refuse(async () => ({ ok: false, error: 'collection-full' }))).error, 'collection-full');
  assert.equal((await refuse(async () => { throw new Error('down'); })).ok, false);
  const error = console.error;
  console.error = () => {};
  const kept = await opening({ result: { delivery: 3 } }, { showDelivery: async () => { throw new Error('no stage'); } });
  console.error = error;
  assert.deepEqual([kept.ok, kept.shown, giftOpening()], [true, false, false]);
});

test('the test page\'s sample switches kind on each refresh and carries what its scene shows', async () => {
  const kept = new Map();
  const storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  const kinds = [];
  for (let visit = 0; visit < 3; visit++) {
    const gifts = createGifts({ api: {}, test: true, storage });
    const [gift] = await gifts.waiting();
    kinds.push(gift.kind);
    const { data } = await gifts.open(gift);
    assert.ok(gift.kind === 'resident' ? data.record.looks && data.record.rarity : data.piece.fv && data.piece.family);
  }
  assert.deepEqual(kinds, ['resident', 'delivery', 'resident']);
});
