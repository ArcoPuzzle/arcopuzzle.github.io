import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';

installFakeDom();
const { NEW_YEAR } = await import('../js/config.js');
const { rewardsOf, rewardOk, rollPromo } = await import('../js/core/promo.js');
const { planOf } = await import('../tools/codes.js');
const { createPromo } = await import('../js/ui/promoplay.js');
const { badgeSvg } = await import('../js/ui/badgeart.js');
const { NEW_BADGES } = await import('../js/ui/copy.js');
const { testCollection } = await import('../js/ui/moduletest.js');
const { eventOf } = await import('../js/core/events.js');

const REWARDS = [`badge:${NEW_YEAR.badge}`, 'newyear-stall', 'newyear-resident'];

test('the code tool takes the New Year rewards and nothing made up', () => {
  const plan = planOf(['add', NEW_YEAR.code, '--reward', REWARDS.join(','), '--to', NEW_YEAR.lastDay], 5);
  assert.match(plan.sql, /'HNY2027'.*NULL, NULL, '2027-01-03', 5\)/);
  for (const reward of ['badge:creator', 'badge:first-landmark-module', 'skin:gold', 'skin:newyear27', 'skin:constructor']) assert.ok(!rewardOk(reward), reward);
  assert.equal(rewardsOf(JSON.stringify(['festive-resident', 'newyear-resident'])), null, 'one resident a code');
  assert.equal(rewardsOf(JSON.stringify(['festive-module', 'newyear-stall'])), null, 'one module a code');
  assert.deepEqual(rewardsOf(JSON.stringify(REWARDS)), REWARDS);
});

test('a roll gives all three, the same again for the same seed', () => {
  const given = rollPromo(REWARDS, 9);
  assert.deepEqual([given.badge, given.skin, given.resident.festive, given.piece.family, given.piece.es], [NEW_YEAR.badge, undefined, 'reveller', 'market', NEW_YEAR.skin]);
  assert.deepEqual(rollPromo(REWARDS, 9), given);
});

test('the stall rolls its size and rarity', () => {
  const pieces = Array.from({ length: 300 }, (unused, seed) => rollPromo(['newyear-stall'], seed).piece);
  assert.deepEqual([...new Set(pieces.map((piece) => piece.fp))].sort(), ['1x1', '1x2']);
  for (const rarity of ['common', 'rare', 'landmark']) assert.ok(pieces.some((piece) => piece.rarity === rarity), rarity);
  assert.ok(new Set(pieces.map((piece) => piece.seed)).size > 290);
});

test('the test page samples the New Year code by its text, and keeps the Frost Line sample otherwise', async () => {
  const promo = createPromo({ api: { user: () => null }, test: true });
  const sample = (await promo.redeem(' hny2027 ')).data;
  assert.deepEqual([sample.badge.id, sample.skin, sample.resident.record.festive, sample.piece.es], [NEW_YEAR.badge, undefined, 'reveller', NEW_YEAR.skin]);
  const other = (await promo.redeem('anything')).data;
  assert.ok(other.piece && other.skin === 'frostline' && !other.badge);
});

test('the test page Collection shows Revellers, a Ghost dog and a card with both stamps', () => {
  const { residents, pieces } = testCollection(5);
  const revellers = residents.filter((entry) => eventOf(entry.record) === NEW_YEAR.id);
  assert.ok(revellers.length >= 3 && revellers.every((entry) => entry.perks.perks.some((perk) => perk.id === 'freshstart')));
  assert.ok(residents.some((entry) => entry.record.ghostDog && entry.record.festive === 'snowman'));
  assert.ok(revellers.some((entry) => entry.record.ghostDog));
  assert.ok(pieces.filter((piece) => piece.es === NEW_YEAR.skin && piece.family === 'market').length >= 3);
});

test('each new badge draws its own shape, at every size', () => {
  for (const badge of NEW_BADGES) for (const size of [24, 96, 200]) assert.match(badgeSvg(badge, { size }).getAttribute('class'), new RegExp(`is-${badge.style}`));
  const [, module, resident] = NEW_BADGES;
  assert.notEqual(module.art, resident.art);
  assert.equal(resident.description.split('\n')[1], 'May you find it in your heart to one day stop hating carolers.');
});
