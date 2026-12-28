import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { DESK_ITEMS, FESTIVE_RESIDENTS, FROST_TEST_HASH } from '../js/config.js';
import { TITLE_VIEW } from '../js/core/titleart.js';
import { FESTIVE_MODULE_IDS } from '../js/core/festive.js';
import { WINTER_CROP_IDS } from '../js/core/crops.js';

installFakeDom();
const { setupTitleScreen } = await import('../js/ui/titlescreen.js');
const { setupFrostShelf } = await import('../js/ui/frostshelf.js');
const { createDesk, foundOf } = await import('../js/ui/frostdesk.js');
const { createDeskMemory } = await import('../js/ui/deskmemory.js');
const { useFrostTest, frostState } = await import('../js/ui/frostevent.js');
const { testArcology, cutOffApi, memoryStore } = await import('../js/ui/moduletest.js');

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
const sleep = (ms = 10) => new Promise((done) => setTimeout(done, ms));
const memoryOf = (open = []) => {
  const known = new Set(open);
  return { known, has: (id) => known.has(id), open: (id) => known.add(id) };
};

test('main menu: Daily, How to play and Handbook, Arcology, account; Collection and Events stand either side (Run FL2)', () => {
  assert.equal(COPY.titleHelp, 'Handbook');
  const calls = [];
  const off = titleWith(calls);
  assert.equal(frostState().phase, 'off');
  assert.deepEqual(labels(off), [COPY.titleDaily, COPY.tutorialOpen, COPY.titleHelp, COPY.titleArcology]);
  assert.ok(off.querySelector('.title-menu').children.at(-1).classList.contains('title-account'), 'the account card closes the column');
  const row = off.querySelector('.title-row');
  assert.deepEqual(row.children.map((element) => element.className.split(' ').at(-1).replace('is-locked', 'title-collection')), ['title-collection', 'title-menu', 'title-frost']);
  assert.equal(off.querySelectorAll('.title-collection .fan-card').length, 3, 'a resident, a module and a seed card');
  const events = off.querySelector('.title-frost');
  assert.equal(events.querySelector('.title-side-label').textContent, 'Events');
  assert.equal(events.querySelectorAll('.bulb').length, 0, 'the plain magazine has no lights');
  events.click();
  assert.deepEqual(calls, ['frost'], 'Events still opens the shelf');
  useFrostTest();
  assert.equal(events.querySelector('.title-side-label').textContent, COPY.titleFrost);
  assert.ok(events.querySelectorAll('.lights .bulb').length >= 10, 'the Frost Line edition is wrapped in lights');
  events.click();
  assert.deepEqual(calls, ['frost', 'frost']);
  const css = read('../css/title.css');
  assert.match(css, /\.title-menu \{ display: grid; grid-template-columns: 1fr 1fr;/);
  assert.match(css, /\.title-menu > \.title-howto, \.title-menu > \.title-help \{ grid-column: auto; \}/);
});

test('a red dot on Events while a gift waits', () => {
  const screen = document.createElement('section');
  const title = setupTitleScreen(fakeApi(), { screen, reducedMotion: () => true, hooks: { today: () => '2026-12-27', frost() {} } });
  assert.equal(screen.querySelector('.title-gift-dot'), null);
  title.setGiftWaiting(true);
  title.setGiftWaiting(true);
  assert.equal(screen.querySelectorAll('.title-frost .title-gift-dot').length, 1);
  title.setGiftWaiting(false);
  assert.equal(screen.querySelector('.title-gift-dot'), null);
});

test('the shelf: Beta then the Frost Line on top, Competitions below, no title, Back; the Beta file opens its page', async () => {
  const shelf = setupFrostShelf({ reducedMotion: () => true, frost: () => true, beta: async () => ({ players: 5, dailies: 1234, best: 164 }), storage: memoryStore() });
  shelf.open();
  const room = document.querySelector('.frost-room');
  assert.deepEqual(room.querySelectorAll('.shelf-row.is-top .shelf-file').map((file) => file.getAttribute('aria-label')), [COPY.betaFileOpen, COPY.frostFileOpen]);
  const soon = room.querySelector('.shelf-row.is-bottom .shelf-file');
  assert.equal(soon.getAttribute('aria-label'), COPY.competitionsLabel);
  assert.equal(soon.tagName, 'DIV', 'nothing to open yet');
  assert.equal(room.querySelector('.frost-shelf h2'), null, 'no title');
  assert.ok(soon.classList.contains('is-soon') && soon.tabIndex !== 0, 'out of reach while it is coming soon');
  assert.equal(room.querySelectorAll('.dust-outline').length + room.querySelectorAll('.lamp-head').length, 0, 'no outlines, no lamps on show');
  for (const file of room.querySelectorAll('.shelf-file')) assert.equal(file.querySelectorAll('.file-inner').length, 1, 'an open back panel');
  assert.ok(room.querySelector('.shelf-file.is-frost .lights'), 'lights round the Frost Line file');
  assert.equal(room.querySelector('.frost-shelf .room-back').textContent, 'Back');
  room.querySelector('.shelf-file.is-beta').click();
  await sleep();
  const page = room.querySelector('.beta-page');
  assert.equal(page.querySelectorAll('.beta-milestone').length, COPY.betaMilestones.length);
  assert.deepEqual(page.querySelectorAll('.beta-number').map((element) => element.textContent), ['5', '1,234', '164%']);
  assert.ok(page.querySelector('.beta-letter .beta-seal .is-seal'), 'the wax seal on the note');
  page.querySelector('.room-back').click();
  assert.equal(room.querySelector('.frost-shelf').hidden, false);
  room.querySelector('.frost-shelf .room-back').click();
  assert.ok(!shelf.isOpen());
  room.remove();
});

test('Escape leaves the shelf for the menu, which keeps other keys to itself; the Beta page and desk step back first', async () => {
  const shelf = setupFrostShelf({ frost: () => false, reducedMotion: () => true, storage: memoryStore() });
  const opener = document.createElement('button');
  const before = window.listeners.keydown.length;
  shelf.open({ from: opener });
  const room = document.querySelector('.frost-room');
  let reached = true;
  const escape = () => { for (const handler of [...window.listeners.keydown]) handler({ key: 'Escape', preventDefault() {}, stopPropagation() { reached = false; } }); };
  room.querySelector('.shelf-file.is-beta').click();
  await sleep();
  assert.equal(room.querySelectorAll('.beta-milestone').length, COPY.betaMilestones.length - 1, 'the Frost Line milestone waits for the event');
  escape();
  assert.equal(room.querySelector('.frost-shelf').hidden, false, 'the page goes back to the shelf');
  assert.ok(shelf.isOpen());
  escape();
  assert.ok(!shelf.isOpen() && !reached);
  assert.equal(document.activeElement, opener, 'back on the menu');
  assert.equal(window.listeners.keydown.length, before);
  // Heard at the window first: the menu's own capture handler stops keys there
  assert.match(read('../js/ui/frostshelf.js'), /window\.addEventListener\('keydown', onKey, true\)/);
  room.remove();
});

test('switch off: only the Beta file and Competitions, and no way to the desk', async () => {
  const shelf = setupFrostShelf({ frost: () => false, reducedMotion: () => true, storage: memoryStore() });
  const room = document.querySelector('.frost-room');
  for (const desk of [false, true]) {
    shelf.open({ desk });
    await shelf.showDesk();
    assert.deepEqual(room.querySelectorAll('.shelf-file').map((file) => file.getAttribute('aria-label')), [COPY.betaFileOpen, COPY.competitionsLabel]);
    assert.equal(room.querySelector('.frost-shelf').hidden, false);
    assert.equal(room.querySelector('.frost-desk').hidden, true);
    shelf.close();
  }
  room.remove();
});

test('hovering never moves the target: the button stays, its drawing rises and comes forward', () => {
  const css = read('../css/frost.css');
  assert.match(css, /\.file-body \{[^}]*pointer-events: none;/);
  const lift = css.match(/\.shelf-file:is\(:hover, :focus-visible\) \.file-body \{ transform: translate3d\(0, -([\d.]+)vh, (\d+)px\)/);
  assert.ok(Number(lift[1]) > 0 && Number(lift[2]) > 0);
  // Coming closer drops the foot by at most its distance from the eye line times the growth
  const depth = 1500 / (1500 - Number(lift[2])) - 1;
  assert.ok(Number(lift[1]) > (95 - 34) * depth, 'the rise outweighs the drop, so no file dips into a shelf');
});

test('a file settles without touching the one on its left: no overshoot on the way down, and a step to the right while up', () => {
  const css = read('../css/frost.css');
  const curves = (rule) => [...css.match(rule)[0].matchAll(/cubic-bezier\(([^)]+)\)/g)].map((found) => found[1].split(',').map(Number));
  const settling = curves(/\n\.file-body \{[^}]*\}/);
  assert.ok(settling.length >= 2);
  for (const [, first, , last] of settling) assert.ok(first >= 0 && first <= 1 && last <= 1, 'the settling never passes its resting place');
  // The step right beats the shift left that coming closer brings, and the rocking at the top of the file
  const step = Number(css.match(/\.is-frost:is\(:hover, :focus-visible\) \.file-body \{ translate: ([\d.]+)vh 0/)[1]) / 100;
  for (const [width, height] of [[1366, 768], [1920, 1080], [2560, 1080]]) {
    const left = width * 0.108 + height * (0.34 * 190 / 374 - 0.064);
    const shift = (width / 2 - left) * (1500 / (1500 - 24) - 1) + 0.37 * height * Math.sin(0.7 * Math.PI / 180);
    assert.ok(step * height > shift, `clear at ${width}x${height}`);
  }
});

test('the desk: six wrapped things, each unwrapped once and remembered', async () => {
  const data = testArcology(Date.now(), { frost: true });
  const memory = memoryOf(['tin']);
  const shelf = setupFrostShelf({ frost: () => true, load: async () => data, reducedMotion: () => true, memory, storage: memoryStore() });
  shelf.open();
  const room = document.querySelector('.frost-room');
  room.querySelector('.shelf-file.is-frost').click();
  await sleep();
  const desk = room.querySelector('.frost-desk');
  assert.equal(desk.hidden, false);
  assert.equal(room.querySelector('.frost-shelf').hidden, true);
  assert.deepEqual(desk.querySelectorAll('.desk-item').map((thing) => thing.dataset.item), DESK_ITEMS);
  assert.deepEqual(desk.querySelectorAll('.is-wrapped').map((thing) => thing.dataset.item), DESK_ITEMS.filter((id) => id !== 'tin'));
  const exchange = desk.querySelector('.is-exchange');
  assert.equal(exchange.querySelector('.desk-inside').getAttribute('inert'), '', 'out of reach under the paper');
  exchange.querySelector('.desk-wrap').click();
  assert.ok(memory.known.has('exchange'));
  assert.equal(exchange.querySelector('.desk-wrap'), null);
  assert.equal(exchange.querySelector('.desk-inside').getAttribute('inert'), null);
  for (const text of [COPY.frostLadderSoon, COPY.frostTagsSoon]) assert.doesNotMatch(text, /\d{4}|January|February|December/, 'placeholders name no dates');
  // The tin and the photos open at the centre; Escape puts them back before it leaves the desk
  desk.querySelector('.desk-press.is-tin').click();
  assert.equal(desk.querySelectorAll('.tin-seed.is-found').length, WINTER_CROP_IDS.length, 'the test page knows every winter seed');
  const escape = () => { for (const handler of [...window.listeners.keydown]) handler({ key: 'Escape', preventDefault() {}, stopPropagation() {} }); };
  escape();
  assert.equal(desk.querySelector('.desk-view'), null);
  assert.equal(desk.hidden, false);
  desk.querySelector('.is-contact .desk-wrap').click();
  desk.querySelector('.desk-press.is-photos').click();
  assert.equal(desk.querySelectorAll('.contact-sheet .frost-frame').length, Object.keys(FESTIVE_RESIDENTS).length + FESTIVE_MODULE_IDS.length);
  desk.querySelector('.desk-panel-close').click();
  assert.equal(desk.querySelector('.desk-view'), null);
  desk.querySelector('.room-shelf').click();
  assert.equal(room.querySelector('.frost-shelf').hidden, false);
  shelf.close();
  room.remove();
});

test('unwrapped things: on the account one save at a time; on the test page for the visit only', async () => {
  const saves = [];
  const api = { user: () => ({ settings: { 'desk.ladder': true } }), saveSettings: async (settings) => { saves.push(settings); return { ok: true }; } };
  const account = createDeskMemory({ api, storage: memoryStore() });
  assert.ok(account.has('ladder') && !account.has('badge'));
  await Promise.all([account.open('badge'), account.open('tin')]);
  assert.deepEqual(saves, [{ 'desk.badge': true }, { 'desk.tin': true }]);
  const storage = memoryStore();
  const visit = createDeskMemory({ api, test: true, storage });
  assert.ok(!visit.has('ladder'), 'the test page reads no account');
  await visit.open('gifts');
  assert.ok(createDeskMemory({ api, test: true, storage }).has('gifts'));
  assert.equal(saves.length, 2, 'and saves nothing to it');
});

test('the badge: Claim only when ready, claimed once; the block of ice cracks and its top slides away', async () => {
  const deskWith = async (state, claim, still = true) => {
    const desk = createDesk({ badge: { load: async () => state, claim }, reducedMotion: () => still });
    await desk.fill();
    return desk.element;
  };
  const early = await deskWith({ claimed: false, ready: false }, async () => assert.fail('nothing to claim'));
  assert.ok(early.querySelector('.badge-claim').disabled);
  assert.equal(early.querySelectorAll('.frost-block').length, 1, 'the whole cap in ice');
  assert.equal(early.querySelector('.badge-note').textContent, COPY.frostBadgeNote);
  let claims = 0;
  const ready = await deskWith({ claimed: false, ready: true }, async () => { claims++; return { ok: true }; }, false);
  ready.querySelector('.badge-claim').click();
  await sleep();
  assert.equal(claims, 1);
  assert.equal(ready.querySelector('.badge-claim'), null);
  assert.ok(ready.querySelector('.badge-holder').classList.contains('is-claimed'));
  assert.ok(ready.querySelector('.badge-holder').classList.contains('is-cracking') && ready.querySelectorAll('.ice-chip').length > 10);
  assert.ok(ready.querySelectorAll('.ice-chunk').length >= 5, 'the top breaks into chunks');
  assert.equal(ready.querySelector('.badge-stamp'), null, 'no stamp tool');
  assert.equal((await deskWith({ claimed: true })).querySelector('.frost-block'), null, 'a claimed badge has thawed');
  const failed = await deskWith({ claimed: false, ready: true }, async () => ({ ok: false }));
  failed.querySelector('.badge-claim').click();
  await sleep();
  assert.equal(failed.querySelector('.badge-note').textContent, COPY.badgeFailed);
  assert.ok(!failed.querySelector('.badge-claim').disabled, 'and can be tried again');
  assert.equal((await deskWith({ signedOut: true })).querySelector('.badge-note').textContent, COPY.badgeSignIn);
});

test('the opening plays in full once per session and a click skips it', async () => {
  const storage = memoryStore();
  const shelf = setupFrostShelf({ frost: () => true, reducedMotion: () => false, storage });
  shelf.open({ desk: true });
  await sleep();
  const room = document.querySelector('.frost-room');
  const desk = room.querySelector('.frost-desk');
  assert.ok(desk.classList.contains('is-opening') && desk.querySelector('.desk-skip'));
  assert.equal(desk.querySelector('.desk-fallen'), null, 'no knocked-over file');
  desk.dispatch('click');
  assert.ok(!desk.classList.contains('is-opening'));
  assert.equal(desk.querySelector('.desk-skip'), null);
  shelf.close();
  shelf.open({ desk: true });
  await sleep();
  assert.ok(!desk.classList.contains('is-opening'), 'a quick fade after the first time');
  shelf.close();
  room.remove();
});

test('nothing needs scrolling at 1366x768: menu, shelf and desk fit by their own sizes', () => {
  const [title, frost] = [read('../css/title.css'), read('../css/frost.css')];
  const px = (css, name) => Number(css.match(new RegExp(`--${name}: ([\\d.]+)px`))[1]);
  const [width, height] = [1366, 768];
  // Menu: art by height, tagline, Daily, two rows, the account card, About
  const art = 0.7 * height * (TITLE_VIEW[1] / TITLE_VIEW[0]);
  const rows = px(title, 'title-button-height') * 4 + 16 + 3 * 10 + 6;
  assert.ok(0.09 * height + art + 57 + rows + 40 + 32 <= height, 'main menu height');
  assert.ok(px(title, 'title-button-width') + 2 * (px(title, 'title-side-width') + 34) <= width - 32, 'main menu width');
  // The room and its panes never scroll on a desktop, and the files stand under the top edge
  assert.match(frost, /\.frost-room \{[^}]*overflow: hidden;/);
  assert.match(frost, /\.frost-pane \{[^}]*overflow: hidden;/);
  const vh = (name) => Number(frost.match(new RegExp(`--${name}: ([\\d.]+)vh`))[1]);
  const tall = (name) => Number(frost.match(new RegExp(`\\.shelf-file\\.is-${name} \\{ height: (\\d+)vh`))[1]);
  assert.ok(tall('frost') + 5 < vh('shelf-top') && tall('beta') < tall('frost'));
  assert.equal(tall('competitions'), tall('beta'), 'one size of file');
  for (const screen of [720, height]) assert.ok(tall('competitions') < vh('shelf-low') - vh('shelf-top') - 24 / screen * 100, `full-height files fit below at ${screen}`);
  assert.ok(vh('shelf-low') + 24 / height * 100 <= 99);
});

test('the contact sheet: found festive residents and modules by name, silhouettes for the rest', () => {
  const found = foundOf({ residents: [{ record: { festive: 'snowman', name: 'Snowman Jo' } }, { record: { name: 'Plain Person' } }], pieces: [{ fv: 'hearth' }, { fv: 'hearth' }, { fv: 'nope' }, {}], crops: { found: [{ crop: 'holly' }, { crop: 'wheat' }] } });
  assert.deepEqual([...found.residents], [['snowman', 'Snowman Jo']]);
  assert.deepEqual([...found.modules], ['hearth']);
  assert.deepEqual([...found.seeds], ['holly']);
  assert.deepEqual(found.owned, { 'resident:snowman': 1, 'module:hearth': 2 }, 'how many of each');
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
