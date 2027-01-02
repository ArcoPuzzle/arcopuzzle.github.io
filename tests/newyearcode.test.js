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

const REWARDS = [`badge:${NEW_YEAR.badge}`, 'newyear-stall', 'skin:newyear27', 'skin:newyear', 'newyear-resident'];
const OLD_REWARDS = [`badge:${NEW_YEAR.badge}`, 'newyear-stall', 'newyear-resident']; // what the code gave before its skins

test('the code tool takes the New Year rewards and nothing made up', () => {
  const plan = planOf(['add', NEW_YEAR.code, '--reward', REWARDS.join(','), '--to', NEW_YEAR.lastDay], 5);
  assert.match(plan.sql, /'HNY2027'.*NULL, NULL, '2027-01-05', 5\)/);
  for (const reward of ['badge:creator', 'badge:first-landmark-module', 'skin:gold', 'skin:newyear28', 'skin:constructor']) assert.ok(!rewardOk(reward), reward);
  assert.equal(rewardsOf(JSON.stringify(['festive-resident', 'newyear-resident'])), null, 'one resident a code');
  assert.equal(rewardsOf(JSON.stringify(['festive-module', 'newyear-stall'])), null, 'one module a code');
  for (const list of [REWARDS, OLD_REWARDS]) assert.deepEqual(rewardsOf(JSON.stringify(list)), list);
  assert.equal(rewardsOf(JSON.stringify(['skin:newyear', 'skin:newyear'])), null, 'no reward twice');
  assert.match(planOf(['reward', NEW_YEAR.code, '--reward', REWARDS.join(',')]).sql, /^UPDATE promo_codes SET reward = '\["badge.*skin:newyear".*WHERE code = 'HNY2027'/);
  assert.match(planOf(['until', NEW_YEAR.code, '--to', NEW_YEAR.lastDay]).sql, /^UPDATE promo_codes SET ends = '2027-01-05' WHERE code = 'HNY2027' RETURNING/, 'only the last day changes');
  assert.ok(planOf(['until', NEW_YEAR.code]).error);
});

test('a roll gives everything, the same again for the same seed', () => {
  const given = rollPromo(REWARDS, 9);
  assert.deepEqual([given.badge, given.skins, given.resident.festive, given.piece.family, given.piece.es], [NEW_YEAR.badge, NEW_YEAR.skins, 'reveller', 'market', NEW_YEAR.skin]);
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
  assert.deepEqual([sample.badge.id, sample.skins, sample.resident.record.festive, sample.piece.es], [NEW_YEAR.badge, NEW_YEAR.skins, 'reveller', NEW_YEAR.skin]);
  const other = (await promo.redeem('anything')).data;
  assert.ok(other.piece && other.skins[0] === 'frostline' && !other.badge);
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

test('the claim window shows the module, the badge in the middle and the resident, without the stall skins', async () => {
  const { openRedeem } = await import('../js/ui/redeem.js');
  const asked = [];
  const promo = createPromo({ api: { user: () => null }, test: true });
  const pop = openRedeem({ promo, typed: NEW_YEAR.code, signIn() {}, received() {}, goCollection() {}, goArcology() {}, reducedMotion: () => true, pictureOf: (data) => {
    asked.push('module', ...data.skins);
    return { piece: 'module.png', skins: Object.fromEntries(data.skins.map((skin) => [skin, `${skin}.png`])) };
  } });
  const form = pop.body.querySelector('.redeem-form');
  for (const { handler } of form.listeners.submit) await handler({ preventDefault() {} });
  const names = [...pop.body.querySelector('.redeem-cards').children].map((card) => card.querySelector('.redeem-name').textContent);
  assert.equal(names.length, 3);
  assert.deepEqual(names.slice(0, 2), ['Market stall, New Year', 'New Year 2027']);
  assert.match(names[2], /^Reveller /);
  assert.deepEqual(asked, ['module'], 'no skin picture is built');
});
