import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { withFestivePiece } from '../js/core/festivedaily.js';

installFakeDom();
const { setupFestiveTip, tipSpot, festiveTipText, FESTIVE_TIP_KEY } = await import('../js/ui/festivetip.js');
const { festiveAbout } = await import('../js/ui/cards.js');

const [MILK_DAY, COOKIE_DAY, PLAIN_DAY] = ['2026-12-29', '2026-12-31', '2026-12-30']; // event days by what the tray offers
const CARD = { left: 20, right: 144, top: 300, bottom: 460, width: 124, height: 160 }; // tray card on screen, px

const daily = (date) => withFestivePiece({ id: `arco-${date}`, date, tray: [] }, true);

function setup(first) {
  globalThis.getComputedStyle = () => ({ visibility: 'visible' });
  window.innerWidth = 1366;
  window.innerHeight = 768;
  document.body.replaceChildren();
  const kept = new Map();
  const storage = { getItem: (key) => (kept.has(key) ? kept.get(key) : null), setItem: (key, value) => kept.set(key, value) };
  const now = { puzzle: first, ready: true };
  const card = document.createElement('li');
  card.getClientRects = () => [CARD];
  card.getBoundingClientRect = () => CARD;
  document.body.append(card);
  const make = () => setupFestiveTip({ storage, daily: () => now.puzzle, ready: () => now.ready, cardOf: () => card, tab: null, every: () => {} });
  return { now, kept, make };
}

test('a Daily with milk or cookies shows its tip once, and the next one shows its own', () => {
  const { now, kept, make } = setup(daily(MILK_DAY));
  const tip = make();
  tip.check();
  assert.equal(tip.isShown(), true);
  assert.match(document.querySelector('.festive-tip').textContent, /Pool of Milk/);
  assert.equal(kept.get(FESTIVE_TIP_KEY), `arco-${MILK_DAY}`);
  document.querySelector('.touch-tip-close').click();
  tip.check();
  assert.equal(tip.isShown(), false, 'closed stays closed');
  const reloaded = make();
  reloaded.check();
  assert.equal(reloaded.isShown(), false, 'not again after a reload');
  now.puzzle = daily(COOKIE_DAY);
  reloaded.check();
  assert.match(document.querySelector('.festive-tip').textContent, /Mountain of Cookies/);
});

test('no tip without the piece, and it waits while something covers the Daily', () => {
  const { now, make } = setup(daily(PLAIN_DAY));
  const tip = make();
  tip.check();
  assert.equal(tip.isShown(), false);
  now.puzzle = daily(MILK_DAY);
  now.ready = false;
  tip.check();
  assert.equal(tip.isShown(), false);
  now.ready = true;
  tip.check();
  assert.equal(tip.isShown(), true);
});

test('the tip stays inside the window', () => {
  const size = { width: 270, height: 130 };
  assert.equal(tipSpot(CARD, size, { width: 1366, height: 768 }).side, 'right');
  const phone = tipSpot({ left: 0, right: 26, top: 380, bottom: 440, width: 26, height: 60 }, size, { width: 360, height: 740 });
  assert.ok(phone.left >= 0 && phone.left + size.width <= 360 && phone.top >= 0 && phone.top + size.height <= 740);
});

test('milk and cookies texts carry the real numbers', () => {
  for (const [fv, supply] of [['milk', '2 water'], ['cookies', '1 power']]) {
    for (const text of [festiveTipText(fv), festiveAbout({ fv })]) {
      assert.ok(text.includes('4 points') && text.includes(supply), text);
      assert.doesNotMatch(text, /[{}]/);
    }
  }
  assert.equal(festiveAbout({ family: 'housing' }), '');
});
