import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom, settle } from './fakedom.js';
import { residentTerms, deliveryTerms, applicationRows, applicationTimeline, pickState, applicationWaiting, formNumber, TERM_GAP_MS } from '../js/core/application.js';
import { rollRewards, rewardView, DELIVERY_CHOICE } from '../js/core/rewards.js';

installFakeDom();
const { COPY } = await import('../js/ui/copy.js');
const { openApplication, termText } = await import('../js/ui/application.js');
const { offerMaths } = await import('../js/ui/rewardsheet.js');

const reward = (extra = {}) => ({
  date: '2026-12-04', expires: 4e12, picked: null, expired: false, percent: 112,
  residents: [
    { id: 'r1', name: 'Ada Vance', looks: 1, rarity: 'rare', base: 0.07, bonus: 0.1, multiplier: 1.25, chance: 0.2125, roll: 0.123456, offered: true },
    { id: 'r2', name: 'Bo Lind', looks: 2, rarity: 'common', base: 0.1, bonus: 0, luck: 0.05, multiplier: 1.25, chance: 0.1875, roll: 0.987654, offered: false },
    { id: 'r3', name: 'Cy Dorn', looks: 3, rarity: 'common', base: 0.1, bonus: 0.05, multiplier: 1.25, chance: 0.1875, roll: 0.0555, offered: true },
  ],
  delivery: { base: 0.2, multiplier: 1.25, chance: 0.25, roll: 0.0101, won: true, id: 7, opened: false },
  choices: ['r1', 'r3'],
  ...extra,
});

const hooks = (log, extra = {}) => ({
  player: () => ({ name: 'Ken', playerId: 2 }),
  portrait: () => 'data:,',
  accept: async (id) => (log.push(['accept', id]), { ok: true }),
  moveIn: (row) => log.push(['moveIn', row.id]),
  openDelivery: (id) => log.push(['open', id]),
  reducedMotion: () => false,
  ...extra,
});

test('a resident line builds base, happiness, perks, multiplier, final; the slip has no happiness', () => {
  assert.deepEqual(residentTerms(reward().residents[0]).map((term) => term.kind), ['base', 'happy', 'times', 'equals']);
  assert.deepEqual(residentTerms(reward().residents[1]).map((term) => term.kind), ['base', 'happy', 'perk', 'times', 'equals']);
  assert.deepEqual(deliveryTerms(reward().delivery).map((term) => term.kind), ['base', 'times', 'equals']);
  assert.deepEqual(residentTerms(reward().residents[0]).map(termText), ['Base 7%', '+ happiness 10%', 'x1.25', '= 21.3%']);
  assert.equal(offerMaths(reward().residents[0]), 'Base 7% + happiness 10%, times x1.25 = 21.3%');
});

test('Holiday spirit has its own line after the multiplier, for residents and the Permit Delivery', () => {
  const row = { ...reward().residents[0], spirit: 0.05, chance: 0.2625 };
  assert.deepEqual(residentTerms(row).map(termText), ['Base 7%', '+ happiness 10%', 'x1.25', 'Holiday spirit +5%', '= 26.3%']);
  assert.equal(offerMaths(row), 'Base 7% + happiness 10%, times x1.25, Holiday spirit +5% = 26.3%');
  assert.deepEqual(deliveryTerms({ ...reward().delivery, spirit: 0.05 }).map((term) => term.kind), ['base', 'times', 'spirit', 'equals']);
});

test('the rolled number never reaches the form', () => {
  const text = JSON.stringify(applicationRows(reward()));
  assert.equal(text.includes('roll'), false);
  const log = [];
  const shown = openApplication(reward(), { points: 140, hooks: hooks(log) });
  for (const value of ['12.3', '98.8', '5.6', '1.0', '0.123', 'Rolled']) assert.equal(shown.form.textContent.includes(value), false, value);
  shown.close();
});

test('the timeline lands terms in order, then the verdict, then the slip after the residents', () => {
  const times = applicationTimeline(applicationRows(reward()));
  for (const row of times.residents) {
    for (let index = 1; index < row.terms.length; index++) assert.equal(row.terms[index] - row.terms[index - 1], TERM_GAP_MS);
    assert.ok(row.result > row.terms.at(-1));
    assert.ok(row.done > row.result);
  }
  assert.ok(times.residents[1].terms[0] > times.residents[0].done, 'one line at a time');
  assert.ok(times.slip > times.residents.at(-1).done);
  assert.ok(times.delivery.terms[0] > times.slip);
  assert.equal(times.end, times.delivery.done);
});

test('at most one resident: Accept only on approved lines until a pick or midnight', () => {
  assert.deepEqual(pickState(reward(), 0).acceptable, ['r1', 'r3']);
  assert.deepEqual(pickState(reward({ picked: 'r1' }), 0).acceptable, []);
  assert.deepEqual(pickState(reward(), 4e12).acceptable, [], 'expired at midnight Eastern');
  assert.equal(pickState(reward(), 4e12).expired, true);
  assert.deepEqual(pickState(reward({ choices: ['r1', 'r2', DELIVERY_CHOICE] }), 0).acceptable, ['r1'], 'never a refused line or the slip');
});

test('the application waits while a resident can be accepted or the slip is unopened', () => {
  assert.equal(applicationWaiting(reward(), 0), true);
  assert.equal(applicationWaiting(reward({ picked: 'r1' }), 0), true, 'the slip is still unopened');
  assert.equal(applicationWaiting(reward({ picked: 'r1', delivery: { ...reward().delivery, opened: true } }), 0), false);
  assert.equal(applicationWaiting(reward({ picked: 'r1', delivery: { ...reward().delivery, won: false, id: undefined } }), 0), false);
  assert.equal(applicationWaiting(null), false);
  assert.equal(formNumber({ date: '2026-12-04' }, 2), 'TA-16-000002');
  assert.equal(formNumber({ date: 'ladder:winter26:r31', rung: 5 }, 2), 'TA-R05-000002', 'a rung has its place, not a Daily number');
});

test('the server view gives the form residents only as choices', () => {
  const rolls = rollRewards({ residents: reward().residents.map(({ id, name, looks, rarity }) => ({ id, name, looks, rarity })), happiness: { r1: 5 }, percent: 150, seed: 11 });
  const view = rewardView(rolls, { date: '2026-12-04', expires: 1, now: 0, granted: { id: 3, opened: null } });
  assert.equal(view.choices.includes(DELIVERY_CHOICE), false);
  assert.deepEqual([view.delivery.id, view.delivery.opened], [3, false]);
});

// Ken, Run F4C: Accept is gone; an approved line is signed for, then the dap-up, then Moved in
test('approved lines get a stamp and a Sign here line, refused lines a strike and VOID; signing moves one in', async () => {
  const { motion } = await import('../js/ui/motionclock.js');
  motion.rate = 1000;
  const log = [];
  let dapped = null;
  const shown = openApplication(reward(), { points: 140, hooks: hooks(log, { moveIn: (row) => new Promise((resolve) => { log.push(['moveIn', row.id]); dapped = resolve; }) }) });
  const rows = shown.form.querySelectorAll('.app-row');
  assert.equal(rows.length, 4, 'three residents and the slip line');
  assert.ok(rows[0].querySelector('.app-stamp'));
  assert.equal(rows[0].querySelector('.app-stamp').textContent, COPY.applicationApproved);
  assert.ok(rows[1].querySelector('.app-void'));
  assert.ok(rows[1].querySelector('.app-strike'));
  assert.equal(rows[1].querySelector('.app-sign'), null);
  assert.equal(shown.form.querySelectorAll('.app-accept').length, 0, 'no Accept button');
  const lines = shown.form.querySelectorAll('.app-sign');
  assert.equal(lines.length, 2);
  assert.equal(lines[0].querySelector('.app-sign-label').textContent, COPY.applicationSignHere);
  assert.equal(shown.form.querySelector('.app-title').textContent, COPY.applicationTitle);
  assert.ok(shown.form.querySelector('.app-number').textContent.includes('TA-16-000002'));
  lines[1].click();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(log, [['accept', 'r3'], ['moveIn', 'r3']]);
  assert.ok(lines[1].querySelector('.app-signature path'), 'the signature is written on the line');
  assert.ok(lines[0].disabled && lines[0].classList.contains('is-greyed'), 'the other line greys out');
  assert.equal(rows[2].querySelector('.app-moved'), null, 'Moved in waits for the dap-up');
  dapped();
  await settle();
  assert.equal(rows[2].querySelector('.app-moved').textContent, COPY.applicationMovedIn);
  motion.rate = 1;
  shown.close();
});

test('a special module is signed beside a resident, with its note, tab and frost', async () => {
  const { motion } = await import('../js/ui/motionclock.js');
  motion.rate = 1000;
  const log = [];
  const special = { id: 'special:workshop', fv: 'workshop', level: 'full', rarity: 'landmark', base: 0.05, bonus: 0.15, multiplier: 1, spirit: 0.05, chance: 0.25, offered: true, kit: { fv: 'reindeerstable' } };
  const built = reward({ date: 'ladder:winter26:r52', specials: [special], specialsPicked: [], choices: ['r1', 'r3', special.id] });
  const shown = openApplication(built, { hooks: hooks(log, { frosty: () => true }) });
  const rows = shown.form.querySelectorAll('.app-row');
  const line = rows[3];
  assert.equal(shown.form.querySelector('.app-one-hand').textContent, COPY.applicationNotSpecial);
  assert.equal(line.querySelector('.app-extra-tab').textContent, COPY.applicationExtra);
  assert.ok(line.classList.contains('is-frosty') && !rows[0].classList.contains('is-frosty'));
  assert.ok(line.textContent.includes('Holiday spirit +5%'));
  const wait = () => new Promise((resolve) => setTimeout(resolve, 20));
  line.querySelector('.app-sign').click();
  await wait();
  assert.equal(rows[0].querySelector('.app-sign').disabled, false, 'residents stay open');
  rows[0].querySelector('.app-sign').click();
  await wait();
  assert.deepEqual(log, [['accept', special.id], ['accept', 'r1'], ['moveIn', 'r1']]);
  assert.ok(rows[2].querySelector('.app-sign').classList.contains('is-greyed'), 'only the other resident greys out');
  assert.equal(line.querySelector('.app-sign').classList.contains('is-greyed'), false);
  shown.close();
  const visit = { name: 'Santa', looks: 1, festive: 'santa', rarity: 'exotic', rows: [], chance: 0.02, won: false };
  const both = openApplication({ ...built, visit, picked: 'r1' }, { hooks: hooks([], { reducedMotion: () => true }) });
  assert.equal(both.form.querySelector('.app-one-hand').textContent, COPY.applicationNotSantaSpecial);
  assert.equal(both.form.querySelectorAll('.app-extra-tab').length, 2);
  assert.equal(both.form.querySelectorAll('.is-frosty').length, 0, 'no frost after the event');
  assert.equal(both.form.querySelectorAll('.app-row')[3].querySelector('.app-sign').disabled, false, 'still open after a resident');
  both.close();
  motion.rate = 1;
});

test('a picked resident shows the signature and Moved in on a later opening; the rest stay greyed', () => {
  const shown = openApplication(reward({ picked: 'r1' }), { hooks: hooks([], { reducedMotion: () => true }) });
  const lines = shown.form.querySelectorAll('.app-sign');
  assert.ok(lines[0].classList.contains('is-signed') && lines[0].querySelector('.app-signature'));
  assert.ok(lines[1].disabled && lines[1].classList.contains('is-greyed'));
  shown.close();
});

test('the Permit Delivery slip offers Open now and Keep for later; skip and reduced motion finish the form', () => {
  const log = [];
  const shown = openApplication(reward({ picked: 'r1' }), { hooks: hooks(log, { reducedMotion: () => true }) });
  assert.ok(shown.form.classList.contains('is-finished'));
  const slip = shown.form.querySelector('.app-slip');
  const buttons = slip.querySelectorAll('button');
  assert.deepEqual(buttons.map((button) => button.textContent), [COPY.applicationOpenNow, COPY.applicationKeep]);
  buttons[0].click();
  assert.deepEqual(log, [['open', 7]]);
  const later = openApplication(reward(), { hooks: hooks([]) });
  assert.equal(later.form.classList.contains('is-finished'), false);
  later.finish();
  assert.ok(later.form.classList.contains('is-finished'));
  later.close();
});

test('the move-in burst is a spiky outline and names the new resident', async () => {
  const { burstPoints, movedInText } = await import('../js/ui/movein.js');
  const points = burstPoints(18).split(' ').map((pair) => pair.split(',').map(Number));
  assert.equal(points.length, 36);
  const radii = points.map(([x, y]) => Math.hypot(x, y));
  assert.ok(radii.filter((radius, index) => index % 2 === 0).every((radius) => radius > 80), 'tips stick out');
  assert.ok(radii.filter((radius, index) => index % 2 === 1).every((radius) => radius < 80), 'roots sit in');
  assert.equal(movedInText('Ada Vance'), 'Ada Vance moved in!');
});

test('nothing of an undrawn pen stroke shows before its time', () => {
  const css = readFileSync(new URL('../css/profile.css', import.meta.url), 'utf8');
  for (const mark of ['app-void', 'app-signature']) assert.match(css, new RegExp(`\\.${mark} path \\{ visibility: hidden;`), mark);
  assert.match(css, /@keyframes app-draw \{ from \{ visibility: visible; \} to \{ visibility: visible; stroke-dashoffset: 0; \} \}/);
});

test('a tap or scroll leaves the form writing; the button and the mouse finish it', () => {
  const press = (shown, pointerType) => shown.form.dispatch('pointerdown', { pointerType });
  const open = () => openApplication(reward(), { points: 140, hooks: hooks([]) });
  const touch = open();
  press(touch, 'touch');
  assert.equal(touch.form.classList.contains('is-finished'), false);
  touch.form.querySelector('.skip-button').click();
  assert.equal(touch.form.classList.contains('is-finished'), true);
  assert.equal(touch.form.querySelector('.skip-button'), null, 'gone once finished');
  touch.close();
  const mouse = open();
  press(mouse, 'mouse');
  assert.equal(mouse.form.classList.contains('is-finished'), true);
  mouse.close();
});
