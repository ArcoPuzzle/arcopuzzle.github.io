import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { FESTIVE_RESIDENTS, FROST_TEST_HASH } from '../js/config.js';
import { FESTIVE_MODULE_IDS } from '../js/core/festive.js';
import { WINTER_CROP_IDS } from '../js/core/crops.js';

installFakeDom();
const { setupTitleScreen } = await import('../js/ui/titlescreen.js');
const { setupFrostShelf, foundOf } = await import('../js/ui/frostshelf.js');
const { useFrostTest, frostState } = await import('../js/ui/frostevent.js');
const { testArcology, cutOffApi } = await import('../js/ui/moduletest.js');

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const fakeApi = () => ({ user: () => null, onChange() {}, signIn: async () => ({ ok: true }), signUp: async () => ({ ok: true }) });
function titleWith(calls) {
  const screen = document.createElement('section');
  setupTitleScreen(fakeApi(), {
    screen,
    reducedMotion: () => true,
    hooks: { today: () => '2026-12-27', accountDailies: () => null, daily() {}, arcology() {}, collection() {}, profile() {}, afterSignIn() {}, dailyDone: () => false, frost: () => calls.push('frost') },
  });
  return screen;
}
const labels = (screen) => [...screen.querySelector('.title-menu').children].filter((element) => element.classList.contains('title-button')).map((element) => element.querySelector('.title-button-label').textContent);

test('main menu: Daily on top, How to play and Handbook side by side, then Events, which reads Frost Line while the event is open (Run FL1)', () => {
  assert.equal(COPY.titleHelp, 'Handbook');
  const calls = [];
  const off = titleWith(calls);
  assert.equal(frostState().phase, 'off');
  assert.deepEqual(labels(off), [COPY.titleDaily, COPY.tutorialOpen, COPY.titleHelp, COPY.titleEvents, COPY.titleCollection, COPY.titleArcology], 'switch off: Events after the Handbook');
  assert.equal(COPY.titleEvents, 'Events');
  off.querySelector('.title-frost').click();
  assert.deepEqual(calls, ['frost'], 'Events still opens the shelf');
  const css = read('../css/title.css');
  assert.match(css, /\.title-menu \{ display: grid; grid-template-columns: 1fr 1fr;/);
  assert.match(css, /\.title-menu > \.title-howto, \.title-menu > \.title-help \{ grid-column: auto; \}/);
  useFrostTest();
  assert.deepEqual(labels(off), [COPY.titleDaily, COPY.tutorialOpen, COPY.titleHelp, COPY.titleFrost, COPY.titleCollection, COPY.titleArcology], 'Frost Line in the same place when the event opens');
  assert.equal(off.querySelector('.title-frost .title-button-note').textContent, COPY.titleFrostNote);
  off.querySelector('.title-frost').click();
  assert.deepEqual(calls, ['frost', 'frost']);
});

test('the shelf opens on its files; the Frost Line file fades to the desk with every item', async () => {
  const data = testArcology(Date.now(), { frost: true });
  const shelf = setupFrostShelf({ load: async () => data, reducedMotion: () => true });
  shelf.open();
  assert.ok(shelf.isOpen());
  const room = document.querySelector('.frost-room');
  assert.equal(room.querySelectorAll('.frost-file').length, 5);
  const file = room.querySelector('.frost-file.is-frost');
  assert.ok(file && file.querySelector('.frost-sticker'), 'cold blue file with a snowflake sticker');
  assert.equal(file.querySelector('.frost-file-name').textContent, COPY.frostFileName);
  file.click();
  await new Promise((done) => setTimeout(done, 10));
  const desk = room.querySelector('.frost-desk');
  assert.equal(desk.hidden, false);
  assert.equal(room.querySelector('.frost-shelf').hidden, true);
  for (const name of ['frost-clipboard', 'frost-order', 'frost-contact', 'frost-tin', 'frost-tags', 'frost-badge']) assert.ok(desk.querySelector(`.${name}`), name);
  assert.equal(desk.querySelector('.frost-clipboard .frost-placeholder').textContent, COPY.frostLadderSoon);
  for (const text of [COPY.frostLadderSoon, COPY.frostExchangeSoon, COPY.frostTagsSoon]) assert.doesNotMatch(text, /\d{4}|January|February|December/, 'placeholders name no dates');
  assert.equal(desk.querySelectorAll('.frost-contact .frost-frame').length, Object.keys(FESTIVE_RESIDENTS).length + FESTIVE_MODULE_IDS.length);
  assert.equal(desk.querySelectorAll('.frost-seed.is-found').length, WINTER_CROP_IDS.length, 'the test page knows every winter seed');
  assert.ok(desk.querySelector('.frost-badge svg'));
  desk.querySelector('.frost-back').click();
  assert.equal(room.querySelector('.frost-shelf').hidden, false);
  shelf.close();
  assert.ok(!shelf.isOpen());
});

test('the contact sheet: found festive residents and modules by name, silhouettes for the rest', () => {
  const found = foundOf({ residents: [{ record: { festive: 'snowman', name: 'Snowman Jo' } }, { record: { name: 'Plain Person' } }], pieces: [{ fv: 'hearth' }, { fv: 'nope' }, {}], crops: { found: [{ crop: 'holly' }, { crop: 'wheat' }] } });
  assert.deepEqual([...found.residents], [['snowman', 'Snowman Jo']]);
  assert.deepEqual([...found.modules], ['hearth']);
  assert.deepEqual([...found.seeds], ['holly']);
  assert.deepEqual([...foundOf(null).modules], []);
});

test('the winter test page saves and sends nothing, and is linked from nowhere', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (...args) => {
    calls.push(args);
    throw new Error('no network');
  };
  try {
    const api = { user: () => null, onChange() {}, onRecoveryTicket() {}, event: async () => ({ ok: true }), submit: async () => ({ ok: true }), readSync: async () => ({ ok: true }), writeSync: async () => ({ ok: true }), saveArcologyDraft: async () => ({ ok: true }), fileArcology: async () => ({ ok: true }), claimCrop: async () => ({ ok: true }), openDelivery: async () => ({ ok: true }) };
    cutOffApi(api, { frost: true });
    for (const name of ['event', 'submit', 'readSync', 'writeSync', 'fileArcology', 'claimCrop', 'openDelivery']) assert.equal((await api[name]()).ok, false, name);
    const data = (await api.arcology()).data;
    assert.ok(data.pieces.some((piece) => piece.fv), 'festive pieces to place');
    assert.ok(data.residents.length > 0, 'festive residents to place');
    assert.equal(calls.length, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
  const linked = [read('../index.html'), ...readdirSync(new URL('../js/ui/', import.meta.url)).map((file) => read(`../js/ui/${file}`))];
  assert.ok(linked.every((text) => !text.includes(FROST_TEST_HASH)));
  assert.match(read('../js/arco.js'), /if \(frostTestRoute\) useFrostTest\(\);\nelse loadFrostState\(api\);/);
});
