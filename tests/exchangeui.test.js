import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { EXCHANGE_PRICES, GIFT_TAGS, SNOW_MACHINE } from '../js/config.js';
import { exchangeLines, orderProblem, orderContents, balanceOf } from '../js/core/exchange.js';
import { giftTagCount, sendProblem, giftRoll, postOfficePlaced, wrapperTags } from '../js/core/gifts.js';

installFakeDom();
const { mountExchange, mountGifts, lineName, lineText, magazineLines } = await import('../js/ui/frostforms.js');
const { createExchange, createGifts } = await import('../js/ui/exchangeplay.js');
const { cutOffApi } = await import('../js/ui/moduletest.js');

const settle = () => new Promise((done) => setTimeout(done, 0));
const texts = (root, selector) => root.querySelectorAll(selector).map((element) => element.textContent);
// Opens the magazine at a line's spread
const rowOf = (magazine, root, id) => {
  magazine.goTo(id);
  return root.querySelector('.frost-line');
};

test('the form sells the Snow machine first, every special, companions, festive modules, seeds and a tag', () => {
  const lines = exchangeLines();
  assert.equal(lines[0].fv, SNOW_MACHINE.fv);
  assert.equal(lines[0].group, 'headline');
  assert.equal(lines.find((line) => line.id === 'workshop').price, EXCHANGE_PRICES.workshop);
  assert.ok(lines.some((line) => line.id === 'tag' && line.price === EXCHANGE_PRICES.tag));
  assert.ok(!lines.some((line) => line.fv === 'milk' || line.fv === 'cookies'), 'milk and cookies stay Daily pieces');
  assert.equal(new Set(lines.map((line) => line.id)).size, lines.length, 'one line per item');
  for (const line of lines) assert.ok(Number.isInteger(line.price) && line.price > 0, line.id);
});

test('the magazine: Snow machine, then the Workshop; one item a spread, sides swapping, clear page turns', async () => {
  const lines = magazineLines();
  assert.deepEqual(lines.slice(0, 2).map((line) => line.fv), [SNOW_MACHINE.fv, 'workshop']);
  assert.equal(lines.length, exchangeLines().length);
  for (const line of lines) assert.ok(lineText(line).length > 10 && !/[{}]/.test(lineText(line)), line.id);
  const container = document.createElement('div');
  const asked = [];
  const magazine = mountExchange(container, { snowflakes: 5, seeds: [] }, { order: async () => ({ ok: true }), picture: async (line) => { asked.push(line.id); return 'data:x'; } });
  const sides = () => container.querySelector('.mag-spread').children.map((page) => page.classList.contains('is-photo'));
  assert.deepEqual(sides(), [true, false]);
  assert.equal(container.querySelector('.mag-count').textContent, `1 of ${lines.length}`);
  assert.ok(container.querySelector('.mag-turn.is-back').disabled);
  await settle();
  assert.equal(container.querySelector('.mag-module').src, 'data:x');
  container.querySelector('.mag-turn.is-on').click();
  assert.deepEqual(sides(), [false, true]);
  assert.equal(container.querySelector('.mag-name').textContent, 'Santa\'s Workshop');
  assert.ok(container.querySelector('.frost-price .snowflake'), 'the price carries the branched snowflake');
  magazine.goTo(lines.length - 1);
  assert.ok(container.querySelector('.mag-turn.is-on').disabled);
  container.querySelectorAll('.mag-tab')[0].click();
  assert.equal(magazine.page(), 0);
});

test('orders are refused when closed, short, owned or known; the balance never goes below 0', () => {
  const machine = exchangeLines()[0];
  const ready = { open: true, balance: 50, seeds: [] };
  assert.equal(orderProblem(machine, ready), null);
  assert.equal(orderProblem(machine, { ...ready, open: false }), 'closed');
  assert.equal(orderProblem(machine, { ...ready, balance: EXCHANGE_PRICES.snowmachine - 1 }), 'short');
  assert.equal(orderProblem(machine, { ...ready, snowMachine: true }), 'owned');
  assert.equal(orderProblem({ kind: 'seed', crop: 'holly', price: 3 }, { ...ready, seeds: ['holly'] }), 'known');
  assert.equal(orderProblem(machine, { ...ready, balance: Infinity }), null, 'the test page has unlimited snowflakes');
  assert.equal(balanceOf({ earned: 5, spent: 9 }), 0);
  assert.deepEqual(orderContents(exchangeLines().find((line) => line.id === 'tag'), 1), { tag: 1 });
  assert.equal(orderContents(machine, 7).piece.fv, SNOW_MACHINE.fv);
});

test('ordering asks first, then spends and shows the new count', async () => {
  const container = document.createElement('div');
  const asked = [];
  const magazine = mountExchange(container, { snowflakes: 50, snowMachine: false, seeds: [] }, {
    order: async (line) => {
      asked.push(line.id);
      return { ok: true, data: { snowflakes: 50 - line.price } };
    },
    head: (view) => [Object.assign(document.createElement('p'), { className: 'count', textContent: String(view.snowflakes) })],
  });
  assert.equal(container.querySelector('.frost-stamp'), null);
  rowOf(magazine, container, SNOW_MACHINE.fv).querySelector('.frost-order-button').click();
  assert.deepEqual(asked, [], 'nothing is ordered before the confirm');
  assert.equal(container.querySelector('.frost-confirm-text').textContent, `Order ${lineName(exchangeLines()[0])} for ${EXCHANGE_PRICES.snowmachine} snowflakes?`);
  container.querySelector('.frost-confirm-yes').click();
  await settle();
  assert.deepEqual(asked, [SNOW_MACHINE.fv]);
  assert.equal(container.querySelector('.count').textContent, String(50 - EXCHANGE_PRICES.snowmachine));
  assert.equal(rowOf(magazine, container, SNOW_MACHINE.fv).querySelector('.frost-order-button').textContent, COPY.exchangeOwned);
  assert.ok(rowOf(magazine, container, 'workshop').querySelector('.frost-order-button').disabled, 'too few snowflakes left');
  rowOf(magazine, container, 'stringlights').querySelector('.frost-order-button').click();
  container.querySelector('.frost-confirm-no').click();
  assert.deepEqual(asked, [SNOW_MACHINE.fv], 'cancel orders nothing');
});

test('a refused order says why; after the grace end the form is stamped CLOSED', async () => {
  const container = document.createElement('div');
  const magazine = mountExchange(container, { snowflakes: 10, seeds: [] }, { order: async () => ({ ok: false, error: 'event-closed' }) });
  rowOf(magazine, container, 'stringlights').querySelector('.frost-order-button').click();
  container.querySelector('.frost-confirm-yes').click();
  await settle();
  assert.equal(container.querySelector('.frost-stamp').textContent, COPY.exchangeClosed);
  assert.ok(container.querySelectorAll('.frost-order-button').every((press) => press.disabled));
  const closed = document.createElement('div');
  mountExchange(closed, { error: 'closed' }, { order: async () => ({ ok: true }) });
  assert.equal(closed.querySelector('.frost-stamp').textContent, COPY.exchangeClosed);
  closed.querySelector('.mag-turn.is-on').click();
  assert.ok(closed.querySelector('.mag-name').textContent, 'the closed magazine stays readable');
});

test('the test page: unlimited snowflakes, orders and gifts send nothing', async () => {
  const calls = [];
  const api = cutOffApi(new Proxy({}, { get: (target, name) => target[name] || (async () => calls.push(name)) }));
  for (const name of ['exchange', 'exchangeOrder', 'gifts', 'giftSend', 'giftOpen', 'giftsSeen']) api[name] = async () => calls.push(name);
  const exchange = createExchange({ api, test: true });
  const view = await exchange.load();
  assert.equal(view.test, true);
  const container = document.createElement('div');
  const magazine = mountExchange(container, view, { order: (line) => exchange.order(line) });
  rowOf(magazine, container, 'workshop').querySelector('.frost-order-button').click();
  container.querySelector('.frost-confirm-yes').click();
  await settle();
  assert.equal(container.querySelector('.frost-status').textContent, COPY.exchangeTestDone);
  const gifts = createGifts({ api, test: true });
  const tags = await gifts.load();
  assert.equal(tags.tags.total, GIFT_TAGS.base);
  assert.equal((await gifts.waiting()).length, 1, 'the sample waits, still wrapped');
  const box = document.createElement('div');
  mountGifts(box, tags, { send: (to, kind) => gifts.send(to, kind), open: (gift) => gifts.open(gift) });
  box.querySelector('.frost-envelope-open').click();
  await settle();
  assert.ok(box.querySelector('.frost-envelope-result').textContent.endsWith('is in your Collection.'));
  assert.deepEqual(await gifts.waiting(), [], 'opened for this visit');
  box.querySelector('.frost-gift-send').click();
  await settle();
  assert.equal(box.querySelector('.frost-status').textContent, COPY.giftTestSent);
  assert.deepEqual(calls, [], 'nothing reached the Worker');
});

test('gift tags: the count, sending with a kind, a refusal, an envelope opened into the Collection', async () => {
  const box = document.createElement('div');
  const sent = [];
  mountGifts(box, { tags: { total: 4, used: 1 }, sent: [], received: [{ id: 9, from: 'mira', kind: 'delivery', opened: null, result: null }] }, {
    send: async (to, kind) => {
      sent.push([to, kind]);
      return to === 'me' ? { ok: false, error: 'gift-self' } : { ok: true, data: { to, toId: '#000-007', kind, tags: { total: 4, used: 2 } } };
    },
    open: async () => ({ ok: true, data: { result: { delivery: 31 } } }),
  });
  assert.equal(box.querySelector('.frost-tag-text').textContent, '3 of 4 gifts left');
  assert.ok(box.querySelector('.is-resident .cutout-art') && box.querySelector('.is-delivery .cutout-art'), 'an elf and a festive module');
  const field = box.querySelector('.frost-gift-to');
  field.value = 'me';
  field.dispatch('input');
  box.querySelector('.frost-gift-send').click();
  await settle();
  assert.equal(box.querySelector('.frost-status').textContent, COPY.giftErrors['gift-self']);
  box.querySelectorAll('.frost-gift-kind')[1].click();
  const again = box.querySelector('.frost-gift-to');
  again.value = 'ana';
  again.dispatch('input');
  box.querySelector('.frost-gift-send').click();
  await settle();
  assert.deepEqual(sent, [['me', 'resident'], ['ana', 'delivery']]);
  assert.equal(box.querySelector('.frost-tag-text').textContent, '2 of 4 gifts left');
  assert.equal(texts(box, '.frost-sent-row')[0], `${COPY.giftKinds.delivery} to ana`);
  assert.equal(box.querySelector('.frost-envelope-from').textContent, 'From mira');
  box.querySelector('.frost-envelope-open').click();
  await settle();
  assert.equal(box.querySelector('.frost-envelope-result').textContent, COPY.giftDelivery);
});

test('gift rules: tags from Santa, Gift wrappers, a Post office and the shop; never yourself, once per receiver', () => {
  assert.equal(giftTagCount({}), GIFT_TAGS.base);
  assert.equal(giftTagCount({ santa: true, wrappers: 2, postOffice: true, bought: 1 }), GIFT_TAGS.base + GIFT_TAGS.santa + 2 + GIFT_TAGS.postoffice + 1);
  assert.equal(wrapperTags({ perks: [{ id: 'giftwrapper', values: { tags: 1 } }, { id: 'carols', values: { happy: 1 } }] }), 1);
  assert.ok(postOfficePlaced({ pieces: [{ key: 'courier:1x2:1:5:15:0:fpostoffice' }] }));
  assert.ok(!postOfficePlaced({ pieces: [{ key: 'courier:1x2:1:5:15:0' }] }));
  const base = { open: true, kind: 'resident', sender: 1, receiver: 2, sentTo: [], used: 0, total: 3 };
  assert.equal(sendProblem(base), null);
  assert.equal(sendProblem({ ...base, receiver: 1 }), 'gift-self');
  assert.equal(sendProblem({ ...base, sentTo: [2] }), 'already-sent');
  assert.equal(sendProblem({ ...base, used: 3 }), 'no-tags');
  assert.equal(sendProblem({ ...base, receiver: null }), 'no-player');
  assert.equal(sendProblem({ ...base, open: false }), 'closed');
  assert.equal(sendProblem({ ...base, kind: 'coal' }), 'bad-kind');
  assert.ok(giftRoll('resident', 5).resident.festive, 'a festive resident');
  assert.ok(giftRoll('delivery', 5).delivery.fv, 'a festive Delivery');
  assert.deepEqual(giftRoll('resident', 5), giftRoll('resident', 5), 'the stored seed replays the roll');
  assert.notEqual(giftRoll('resident', 11, { santaOwned: true }).resident.festive, 'santa');
});
