import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { OWNED_PAGE } from '../js/config.js';
import { COPY } from '../js/ui/copy.js';
import { residentEntry, freshened, needsFull } from '../js/core/shortresident.js';

installFakeDom();
globalThis.innerHeight = 768;
globalThis.innerWidth = 1366;
const { cardWindow } = await import('../js/ui/cardwindow.js');
const { createFullResidents } = await import('../js/ui/fullresidents.js');
const { createDesk } = await import('../js/ui/frostdesk.js');

const sleep = (ms = 5) => new Promise((done) => setTimeout(done, ms));
const row = (id, more = {}) => ({ id, name: `Resident ${id}`, looks: id, rarity: 'common', source: 'daily', status: 'collection', acquired: id, ...more });
const fullEntry = (id, more = {}) => ({ id, rarity: 'common', status: 'collection', acquired: id, ...more, record: { name: `Resident ${id}`, looks: id, needs: ['x'] } });

// A list with cards drawn by id, and a watcher the test moves into view by hand
function windowed(options) {
  const watchers = [];
  globalThis.IntersectionObserver = class {
    constructor(seen) {
      this.seen = seen;
      watchers.push(this);
    }
    observe() {}
    disconnect() {}
  };
  const box = document.createElement('div');
  const list = document.createElement('ul');
  box.append(list);
  list.after = (next) => box.append(next);
  const draws = [];
  const view = cardWindow(list, (items, from) => {
    draws.push(items.length);
    const cards = items.map((item) => {
      const card = document.createElement('li');
      card.dataset.id = String(item);
      return card;
    });
    if (from > 0) list.append(...cards);
    else list.replaceChildren(...cards);
  }, options);
  delete globalThis.IntersectionObserver;
  return { view, list, box, draws, near: () => watchers[0].seen([{ isIntersecting: true }]), button: () => box.querySelector('.show-more') };
}
const ids = (list) => [...list.children].map((card) => Number(card.dataset.id));
const items = Array.from({ length: 300 }, (unused, index) => 300 - index);

test('a long list draws a screen first, then more as its end nears, in order and with none left out', () => {
  const { view, list, near, button, draws } = windowed();
  view.show(items);
  const first = list.children.length;
  assert.ok(first > 0 && first < 100, `${first} cards at first`);
  assert.equal(button().textContent, COPY.showMore);
  assert.equal(button().hidden, false);
  near();
  assert.ok(list.children.length > first);
  button().click();
  for (let step = 0; step < 100 && list.children.length < 300; step++) near();
  assert.deepEqual(ids(list), items, 'every card, in the same order');
  assert.equal(button().hidden, true);
  assert.equal(draws.reduce((sum, count) => sum + count, 0), 300, 'each card drawn once');
});

test('a new filter starts at the first screen; the same one keeps what was shown; a picked card is always drawn', () => {
  const { view, list, near } = windowed();
  view.show(items, 'all');
  near();
  const grown = list.children.length;
  view.show(items, 'all');
  assert.equal(list.children.length, grown, 'a redraw keeps the place');
  view.show(items.slice(0, 5), 'search');
  assert.deepEqual(ids(list), items.slice(0, 5));
  view.show(items, 'all');
  assert.ok(list.children.length < grown);
  view.cover(250);
  assert.ok(ids(list).includes(items[250]));
});

test('at the end of what is here, the next page is asked for', () => {
  let asked = 0;
  const { view, near, button } = windowed({ more: () => true, fetchMore: async () => asked++ });
  view.show([1, 2, 3]);
  assert.equal(button().hidden, false);
  near();
  assert.equal(asked, 1);
});

test('without a scroll watcher the whole list is drawn', () => {
  const box = document.createElement('div');
  const list = document.createElement('ul');
  box.append(list);
  list.after = (next) => box.append(next);
  cardWindow(list, (shown) => list.replaceChildren(...shown.map(() => document.createElement('li')))).show(items);
  assert.equal(list.children.length, 300);
});

test('a short row reads like a full entry and says it is short; a full one passes through', () => {
  const entry = residentEntry(row(4, { event: 'frost26', likes: ['a'] }));
  assert.equal(entry.record.name, 'Resident 4');
  assert.equal(entry.record.event, 'frost26');
  assert.deepEqual(entry.likes, ['a']);
  assert.equal(needsFull(entry), true);
  const whole = fullEntry(4);
  assert.equal(residentEntry(whole), whole);
  assert.equal(needsFull(whole), false);
  const again = freshened(whole, row(4, { status: 'arcology' }));
  assert.equal(again.status, 'arcology');
  assert.deepEqual(again.record.needs, ['x'], 'the traits stay until asked again');
  assert.equal(needsFull(again), true);
});

// An API that answers pages, counts them, and can change player or fail
function pagesApi() {
  const api = { asked: [], player: '#000-001', fail: false, user: () => ({ playerId: api.player }), async ownedPage(page) {
    api.asked.push(page);
    await sleep(2);
    return api.fail ? { ok: false } : { ok: true, data: { residents: page.map((id) => fullEntry(id)) } };
  } };
  return api;
}

test('full records come a page at a time and one request serves everyone who asks', async () => {
  const api = pagesApi();
  const full = createFullResidents(api);
  const many = Array.from({ length: OWNED_PAGE + 5 }, (unused, index) => index + 1);
  const answers = await Promise.all([full.ask(many), full.ask([1, 2])]);
  assert.deepEqual(answers, [true, true]);
  assert.deepEqual(api.asked.map((page) => page.length), [OWNED_PAGE, 5]);
  assert.equal(full.known(OWNED_PAGE + 5).record.name, `Resident ${OWNED_PAGE + 5}`);
});

test('a failed page says so and can be asked again; another account sees nothing kept', async () => {
  const api = pagesApi();
  const full = createFullResidents(api);
  api.fail = true;
  assert.equal(await full.ask([3]), false);
  assert.equal(full.known(3), null);
  api.fail = false;
  assert.equal(await full.ask([3]), true);
  // An answer for the last player never lands with the next one
  const late = full.ask([9]);
  api.player = '#000-002';
  assert.equal(full.known(3), null);
  assert.equal(await late, false);
  assert.equal(full.known(9), null);
});

test('the Frost Line desk stands before any of its answers are in', async () => {
  let answer;
  const waiting = new Promise((done) => { answer = done; });
  const desk = createDesk({ load: () => waiting, badge: { load: () => waiting, claim: async () => ({}) }, reducedMotion: () => true });
  const filled = desk.fill();
  let done = false;
  filled.then(() => { done = true; });
  await sleep();
  assert.ok(desk.element.querySelector('.desk-items'), 'the things are on the desk');
  assert.equal(done, false);
  answer(null);
  await filled;
  assert.ok(desk.element.querySelector('.desk-items'));
});
