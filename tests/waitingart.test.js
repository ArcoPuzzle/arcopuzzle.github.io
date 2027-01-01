import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';

installFakeDom();
const { deliverySource, isFestiveSource, lastMinute } = await import('../js/core/waiting.js');
const { signingSheet, deliveryEnvelope, cookieEnvelope, giftPresent } = await import('../js/ui/waitingart.js');
const { testCollection, testReward, openTestDelivery } = await import('../js/ui/moduletest.js');
const { COPY } = await import('../js/ui/copy.js');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('a waiting Delivery says where it came from, and festive ones are told apart', () => {
  assert.deepEqual(deliverySource('daily:2027-01-01'), { kind: 'daily', date: '2027-01-01' });
  assert.equal(deliverySource('ladder:frostline26:5').kind, 'ladder');
  assert.equal(deliverySource(undefined).kind, 'other');
  assert.deepEqual(['daily:2027-01-01', 'frost:2027-01-01', 'gift:4', 'ladder:x:1', null].map((origin) => isFestiveSource(deliverySource(origin))), [false, true, true, false, false]);
});

test('the signing sheet shows its last Eastern minute, in summer and winter', () => {
  assert.deepEqual(lastMinute(Date.parse('2027-01-02T05:00:00Z')), { time: '11:59 PM', day: 'Jan 1' });
  assert.deepEqual(lastMinute(Date.parse('2027-07-02T04:00:00Z')), { time: '11:59 PM', day: 'Jul 1' });
  const sheet = signingSheet({ date: '2027-01-01', expires: Date.parse('2027-01-02T05:00:00Z') });
  assert.match(sheet.querySelector('.signing-stamp').textContent, /Jan 1\n11:59 PM ET/);
});

test('each kind of waiting reward has its own picture', () => {
  const permit = deliveryEnvelope({ origin: 'daily:2027-01-01' });
  assert.ok(permit.classList.contains('is-permit'));
  assert.equal(permit.querySelector('.env-title').textContent, COPY.deliveryCard);
  const festive = deliveryEnvelope({ origin: 'frost:2027-01-01' });
  assert.ok(festive.classList.contains('is-festive'));
  assert.ok(festive.querySelector('.env-seal-flake'));
  assert.equal(festive.querySelector('.env-stamp-person'), null);
  assert.ok(deliveryEnvelope({ festive: true }).classList.contains('is-festive'), 'known from the reward alone');
  const cookies = cookieEnvelope('cookies');
  assert.ok(cookies.querySelector('.env-stamp-person'));
  assert.equal(cookies.querySelector('.env-note').textContent, COPY.festiveFrom.cookies);
  assert.equal(giftPresent('Mira').querySelector('.gift-tag-name').textContent, 'Mira');
});

test('the test page holds one of each, and opening a Delivery there keeps to the page', () => {
  const collection = testCollection();
  assert.deepEqual(collection.deliveries.map((entry) => deliverySource(entry.origin).kind), ['daily', 'frost']);
  const reward = testReward();
  assert.equal(reward.test, true);
  assert.ok(reward.choices.length > 0 && reward.festive.record);
  const before = collection.pieces.length;
  const opened = openTestDelivery(collection, collection.deliveries[1].id);
  assert.ok(opened.ok && opened.data.piece.fv);
  assert.deepEqual([collection.deliveries.length, collection.pieces.length], [1, before + 1]);
});

// Ken, 0.5.33: one stacked column in this order, the game dimmed behind it
test('the results are one column in order, with the shade tied to them', () => {
  const page = read('../index.html');
  const places = ['resultsPoints', 'resultsStats', 'resultsBoard', 'resultsShareButton', 'resultsApplication', 'resultsBreakdown'].map((id) => page.indexOf(`id="${id}"`));
  assert.deepEqual(places, [...places].sort((first, second) => first - second));
  const css = read('../css/arco.css');
  assert.doesNotMatch(css, /\.results:has\(> \.results-board/);
  assert.match(css, /\.results\[hidden\] \+ \.results-shade \{ display: none; \}/);
});

test('a rung signing waiting in the Collection says the Ladder, never a Daily number', () => {
  const sheet = signingSheet({ date: 'ladder:winter26:r31', expires: Date.parse('2027-01-02T05:00:00Z') });
  assert.equal(sheet.querySelector('.signing-from').textContent, COPY.waitingFrom.ladder);
  assert.doesNotMatch(sheet.getAttribute('aria-label'), /NaN/);
});
