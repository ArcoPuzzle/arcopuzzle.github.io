import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { EXCHANGE_PRICES, FESTIVE_RESIDENTS, GIFT_TAGS, SNOW_MACHINE } from '../js/config.js';
import { exchangeLines, orderProblem, orderContents, balanceOf } from '../js/core/exchange.js';
import { giftTagCount, sendProblem, giftRoll, postOfficePlaced, wrapperTags } from '../js/core/gifts.js';

installFakeDom();
const { mountGifts } = await import('../js/ui/frostforms.js');
const { mountExchange, lineName, lineText, lineNeeds, spreadLines, pageOf, coverArt, SPREADS } = await import('../js/ui/catalogue.js');
const { turnPage, leafParts } = await import('../js/ui/pageturn.js');
const { createExchange, createGifts } = await import('../js/ui/exchangeplay.js');
const { cutOffApi } = await import('../js/ui/moduletest.js');

const settle = () => new Promise((done) => setTimeout(done, 0));
const texts = (root, selector) => root.querySelectorAll(selector).map((element) => element.textContent);
// A line's listing on the open pages
const rowOf = (root, id) => root.querySelectorAll('.frost-line').find((entry) => entry.dataset.line === id) || null;
// Opens a line's order card from its listing
const cardOf = (magazine, root, id) => {
  magazine.closeCard();
  magazine.goTo(id);
  const row = rowOf(root, id);
  (row.tagName === 'BUTTON' ? row : row.querySelector('.frost-order-button')).click();
  return root.querySelector('.cat-order');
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

test('the catalogue: a cover, then five spreads; every item on sale is listed, with index tabs and page turns', async () => {
  const lines = exchangeLines();
  for (const line of lines) {
    assert.ok(lineText(line).length > 10 && !/[{}]/.test(lineText(line)), line.id);
    assert.ok(lineNeeds(line).every((need) => need && !/[{}]/.test(need)), line.id);
  }
  assert.deepEqual(spreadLines(lines).flat().sort(), lines.map((line) => line.id).sort(), 'each line has a spread');
  const container = document.createElement('div');
  const asked = [];
  const magazine = mountExchange(container, { snowflakes: 5, seeds: [] }, { order: async () => ({ ok: true }), picture: async (line) => { asked.push(line.id); return 'data:x'; } });
  assert.ok(container.querySelector('.cat-cover'), 'closed on its cover first');
  assert.ok(container.querySelector('.mag-turn.is-back').disabled);
  assert.equal(container.querySelectorAll('.mag-tab').length, SPREADS.length);
  const seen = new Set();
  for (let index = 1; index < SPREADS.length; index++) {
    container.querySelector('.mag-turn.is-on').click();
    assert.equal(magazine.page(), index);
    for (const entry of container.querySelectorAll('.frost-line')) seen.add(entry.dataset.line);
    assert.equal(container.querySelectorAll('.cat-folio').at(-1).textContent, String(index * 2 + 1));
    assert.equal(container.querySelector('.mag-count').textContent, `Pages ${index * 2} and ${index * 2 + 1}`, 'the label names the printed pages');
  }
  for (const line of lines) assert.ok(seen.has(line.id), `${line.id} is on a page`);
  assert.ok(container.querySelector('.mag-turn.is-on').disabled);
  assert.ok(container.querySelector('.cat-price .snowflake'), 'prices carry the branched snowflake');
  await settle();
  assert.ok(asked.length > 0);
  // The cover's lines name the real pages and the lowest price
  const cover = coverArt().textContent;
  assert.ok(cover.includes(`p.${pageOf(SPREADS.indexOf('headline'))}`) && cover.includes(`p.${pageOf(SPREADS.indexOf('special'))}`));
  assert.ok(cover.includes(`from ${Math.min(...lines.map((line) => line.price))}`) && cover.includes(String(EXCHANGE_PRICES.snowmachine)));
  container.querySelectorAll('.mag-tab')[0].click();
  assert.equal(magazine.page(), 0);
});

test('a page turns like a magazine: the leaf shows the old page, then the new one, and comes up towards the reader', () => {
  assert.deepEqual(leafParts(true), { left: ['old', 'left'], right: ['new', 'right'], front: ['old', 'right'], back: ['new', 'left'] });
  assert.deepEqual(leafParts(false), { left: ['new', 'left'], right: ['old', 'right'], front: ['old', 'left'], back: ['new', 'right'] });
  const spreadOf = (name) => {
    const element = document.createElement('div');
    element.className = `mag-spread is-${name}`;
    return element;
  };
  const copy = (sheets) => spreadOf(sheets.className.split('is-')[1].split(' ')[0]);
  const magazine = document.createElement('div');
  const [cover, first] = [spreadOf('cover'), spreadOf('headline')];
  let landed = 0;
  const stage = turnPage(magazine, cover, first, true, { copy, onLand: () => { landed += 1; } });
  assert.ok(stage.classList.contains('is-opening') && first.classList.contains('is-under'));
  assert.equal(stage.querySelector('.turn-half.is-left'), null, 'nothing left of a shut cover');
  const leaf = stage.querySelector('.turn-leaf');
  assert.equal(landed, 0);
  leaf.dispatch('animationend', { target: leaf });
  assert.equal(landed, 1);
  assert.ok(!first.classList.contains('is-under') && !magazine.querySelector('.mag-turning'), 'the real spread takes over');
  // The pages under the spread stay in sight: a still half carries the same stack as the spread
  const styles = readFileSync(new URL('../css/frost.css', import.meta.url), 'utf8');
  for (const rule of [/\.mag-spread \{[^}]*var\(--mag-stack\)/, /\.turn-half \{[^}]*var\(--mag-stack\)/]) assert.match(styles, rule);
  // Halfway round, the free edge stands off the page on the reader's side: z = -x sin(angle)
  const css = readFileSync(new URL('../css/frost.css', import.meta.url), 'utf8');
  for (const [name, freeEdge] of [['leaf-on', 1], ['leaf-back', -1]]) {
    const angle = Number(css.match(new RegExp(`@keyframes ${name} \\{.*to \\{ transform: rotateY\\((-?\\d+)deg\\)`))[1]);
    assert.ok(-freeEdge * Math.sin((angle / 2) * Math.PI / 180) > 0.99, name);
  }
});

test('listings: what is missing on a greyed tag, copies owned on a sticker, residents never for sale', () => {
  const container = document.createElement('div');
  const magazine = mountExchange(container, { snowflakes: 5, seeds: ['holly'] }, { order: async () => assert.fail('no order'), owned: (line) => (line.fv === 'hearth' ? 2 : 0) });
  magazine.goTo('hearth');
  const hearth = rowOf(container, 'hearth');
  assert.equal(hearth.querySelector('.cat-sticker').textContent, 'Owned x2');
  assert.ok(hearth.querySelector('.cat-frame .cat-sticker'), 'on the picture, never over the name');
  assert.equal(hearth.querySelector('.is-short .cat-price-more').textContent, '1 more');
  assert.equal(rowOf(container, 'stringlights').querySelector('.is-short'), null);
  magazine.goTo('seed:holly');
  assert.equal(rowOf(container, 'seed:holly').querySelector('.cat-sticker').textContent, COPY.exchangeKnown);
  const ads = container.querySelectorAll('.cat-ad');
  assert.equal(ads.length, Object.keys(FESTIVE_RESIDENTS).length);
  assert.ok(ads.every((ad) => ad.querySelectorAll('button').length === 0 && ad.querySelector('.cat-ad-text').textContent && ad.querySelector('.cat-ad-price').textContent));
  magazine.goTo('igloo');
  assert.equal(container.querySelectorAll('.is-guest button').length, 0, 'the snowman is company, not a line');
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

test('a listing opens an order card first; ordering spends and shows the new count', async () => {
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
  const card = cardOf(magazine, container, SNOW_MACHINE.fv);
  assert.deepEqual(asked, [], 'nothing is ordered before the card');
  assert.equal(card.querySelector('.cat-order-name').textContent, lineName(exchangeLines()[0]));
  assert.equal(card.querySelector('.cat-price-number').textContent, String(EXCHANGE_PRICES.snowmachine));
  assert.ok(card.querySelectorAll('.cat-order-needs li').length > 0 && card.querySelector('.cat-order-mine').textContent.endsWith('50'));
  container.querySelector('.frost-confirm-yes').click();
  await settle();
  assert.deepEqual(asked, [SNOW_MACHINE.fv]);
  assert.equal(container.querySelector('.count').textContent, String(50 - EXCHANGE_PRICES.snowmachine));
  assert.equal(cardOf(magazine, container, SNOW_MACHINE.fv).querySelector('.frost-confirm-yes').textContent, COPY.exchangeOwned);
  assert.ok(cardOf(magazine, container, 'workshop').querySelector('.frost-confirm-yes').disabled, 'too few snowflakes left');
  cardOf(magazine, container, 'stringlights');
  container.querySelector('.frost-confirm-no').click();
  assert.equal(container.querySelector('.cat-order'), null);
  assert.equal(magazine.closeCard(), false, 'nothing left to close');
  assert.deepEqual(asked, [SNOW_MACHINE.fv], 'cancel orders nothing');
});

test('a refused order says why; after the grace end the form is stamped CLOSED', async () => {
  const container = document.createElement('div');
  const magazine = mountExchange(container, { snowflakes: 10, seeds: [] }, { order: async () => ({ ok: false, error: 'event-closed' }) });
  cardOf(magazine, container, 'stringlights');
  container.querySelector('.frost-confirm-yes').click();
  await settle();
  assert.equal(container.querySelector('.frost-stamp').textContent, COPY.exchangeClosed);
  for (const id of ['stringlights', 'workshop', 'seed:holly', 'tag']) assert.ok(cardOf(magazine, container, id).querySelector('.frost-confirm-yes').disabled, id);
  const closed = document.createElement('div');
  mountExchange(closed, { error: 'closed' }, { order: async () => ({ ok: true }) });
  assert.equal(closed.querySelector('.frost-stamp').textContent, COPY.exchangeClosed);
  closed.querySelector('.mag-turn.is-on').click();
  assert.ok(closed.querySelector('.cat-title').textContent, 'the closed magazine stays readable');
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
  cardOf(magazine, container, 'workshop');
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

// Ken, Run L1B: mid-turn the label named the next pages while the old ones were still printed
test('while a page turns the label keeps the pages on show, and names the new ones when it lands', () => {
  const container = document.createElement('div');
  const magazine = mountExchange(container, { snowflakes: 5, seeds: [] }, { order: async () => ({ ok: true }), still: false });
  magazine.goTo(3);
  const land = () => { const leaf = container.querySelector('.turn-leaf'); leaf.dispatch('animationend', { target: leaf }); };
  land();
  assert.equal(container.querySelector('.mag-count').textContent, 'Pages 6 and 7');
  magazine.goTo(4);
  assert.equal(container.querySelector('.mag-count').textContent, 'Pages 6 and 7');
  land();
  assert.equal(container.querySelector('.mag-count').textContent, 'Pages 8 and 9');
});
