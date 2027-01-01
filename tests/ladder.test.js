import test from 'node:test';
import assert from 'node:assert/strict';
import { FROST_LINE, LADDER, SPECIAL_RUNG } from '../js/config.js';
import { makeRng, hashString } from '../js/core/rng.js';
import { coverLocked, isSpecialRung, wholePool, rungId, ladderLength, opensOn, unlockedCount, ladderOrder, rungStates, playable, snowflakesFor, withoutWeather, rungPath, indexPath } from '../js/core/ladder.js';
import { seedRoll, ladderRolls, ladderKey, isLadderKey } from '../js/core/ladderrewards.js';
import { rollRewards } from '../js/core/rewards.js';
import { WINTER_CROP_ROWS } from '../js/config.js';

const ids = Array.from({ length: 42 }, (unused, index) => rungId(index));

test('rung ids, files and the ladder length: one rung per live day', () => {
  assert.equal(rungId(0), 'r01');
  assert.equal(rungId(41), 'r42');
  assert.equal(rungPath('r07'), `${LADDER.folder}/r07.json`);
  assert.equal(indexPath(), `${LADDER.folder}/${LADDER.index}.json`);
  assert.equal(ladderLength(), 37, 'Dec 29 to Feb 3');
  assert.equal(opensOn(0), FROST_LINE.start);
  assert.equal(opensOn(5), '2027-01-03');
  assert.equal(opensOn(36), FROST_LINE.end);
});

test('one rung unlocks per day of the event, none before it and none after its last day', () => {
  assert.equal(unlockedCount('2026-12-28'), 0);
  assert.equal(unlockedCount(FROST_LINE.start), 1);
  assert.equal(unlockedCount('2027-01-02'), 5);
  assert.equal(unlockedCount(FROST_LINE.end), 37);
  assert.equal(unlockedCount('2027-02-05'), 37, 'the grace week opens nothing new');
});

test('each account has its own shuffled order, the same on every load', () => {
  const first = ladderOrder(17, ids);
  assert.deepEqual(ladderOrder(17, ids), first);
  assert.deepEqual(ladderOrder(17, [...ids].reverse()), first, 'the index order does not matter');
  assert.equal(first.length, 37);
  assert.equal(new Set(first).size, 37);
  const others = [18, 19, 20, 21].map((account) => ladderOrder(account, ids).join());
  assert.ok(others.every((order) => order !== first.join()), 'no two players see the same sequence');
  assert.notDeepEqual(first, ids.slice(0, 37));
});

test('rungs are climbed in order: the next one opens as soon as the one before is done', () => {
  const order = ladderOrder(5, ids);
  const day4 = '2027-01-01';
  let states = rungStates(order, {}, day4);
  assert.deepEqual(states.slice(0, 6).map((entry) => entry.state), ['open', 'waiting', 'waiting', 'waiting', 'locked', 'locked']);
  assert.equal(states[4].opens, '2027-01-02');
  assert.ok(playable(states, order[0]));
  assert.ok(!playable(states, order[1]), 'a later rung waits for the one before');
  const done = { [order[0]]: { points: 120, percent: 104, flakes: 1 } };
  states = rungStates(order, done, day4);
  assert.deepEqual(states.slice(0, 3).map((entry) => entry.state), ['done', 'open', 'waiting']);
  assert.ok(playable(states, order[0]), 'a finished rung can be played again');
  assert.ok(playable(states, order[1]));
  // Everything unlocked so far done: the next locked rung stays locked until its day
  const all = Object.fromEntries(order.slice(0, 4).map((id) => [id, { points: 1, percent: 100, flakes: 1 }]));
  assert.deepEqual(rungStates(order, all, day4).slice(3, 6).map((entry) => entry.state), ['done', 'locked', 'locked']);
  assert.deepEqual(rungStates(order, all, '2027-01-02').slice(4, 6).map((entry) => entry.state), ['open', 'locked']);
});

test('the test page opens every rung', () => {
  const states = rungStates(ladderOrder(LADDER.testAccount, ids), {}, '2026-12-01', { all: true });
  assert.ok(states.every((entry) => entry.state === 'open'));
});

test('snowflakes: 2 at par, 3 at 125%, 4 at 150%, none under par', () => {
  assert.deepEqual([99, 100, 124, 125, 149, 150, 230].map(snowflakesFor), [0, 2, 2, 3, 3, 4, 4]);
});

test('rung rewards roll as the Daily does, plus a seed packet and snowflakes from the same seed', () => {
  const residents = [{ id: 'r1', name: 'A', looks: 1, rarity: 'common' }, { id: 'r2', name: 'B', looks: 2, rarity: 'rare' }];
  const happiness = { r1: 5, r2: 3 };
  const rolls = ladderRolls({ residents, happiness, percent: 130, seed: 77 });
  const daily = rollRewards({ residents, happiness, percent: 130, seed: 77 });
  // Holiday spirit is the one difference here: 5 points on each chance, after the multiplier
  assert.deepEqual(rolls.residents.map((row) => row.roll), daily.residents.map((row) => row.roll), 'the same rolls as in the Daily');
  rolls.residents.forEach((row, index) => {
    assert.equal(row.spirit, 0.05);
    assert.ok(Math.abs(row.chance - daily.residents[index].chance - 0.05) < 1e-9);
    assert.equal(row.offered, row.roll < row.chance);
    assert.equal(daily.residents[index].spirit, undefined, 'none unless the caller says so');
  });
  assert.equal(rolls.delivery.spirit, 0.05);
  assert.ok(Math.abs(rolls.delivery.chance - daily.delivery.chance - 0.05) < 1e-9);
  assert.equal(rolls.delivery.roll, daily.delivery.roll);
  assert.deepEqual(rolls.delivery.contents, daily.delivery.contents);
  assert.equal(rolls.flakes, 3);
  assert.deepEqual(ladderRolls({ residents, happiness, percent: 130, seed: 77 }), rolls, 'the stored seed replays it');
  // Better par, better odds, as in the Daily
  assert.ok(seedRoll(1, 150).chance > seedRoll(1, 100).chance);
  const tiers = new Map(WINTER_CROP_ROWS.map((row) => [row[0], row[1]]));
  for (let seed = 1; seed <= 400; seed++) {
    const roll = seedRoll(seed, 200);
    if (roll.won) assert.equal(tiers.get(roll.crop), roll.tier);
  }
});

test('reward keys sit beside Daily dates and a signed resident leaves the weather behind', () => {
  assert.equal(ladderKey('frostline', 'r03'), 'ladder:frostline:r03');
  assert.ok(isLadderKey('ladder:frostline:r03'));
  assert.ok(!isLadderKey('2027-01-03'));
  const resident = { id: 'r1', wants: [{ id: 'water' }, { id: 'warm', wx: true }], hates: [{ id: 'flood', floor: 1, wx: true }, { id: 'noise' }] };
  assert.deepEqual(withoutWeather(resident), { id: 'r1', wants: [{ id: 'water' }], hates: [{ id: 'noise' }] });
});

// The Run E2 order, as it was before the special rungs joined
const firstOrder = (account) => makeRng(hashString(`ladder-order:${FROST_LINE.id}:${account}`)).shuffle([...ids].sort()).slice(0, ladderLength());

test('special build rungs join later places only: every place before their first day keeps its rung (Run E3)', () => {
  const specials = Array.from({ length: 10 }, (unused, index) => rungId(42 + index));
  const kept = SPECIAL_RUNG.after;
  assert.equal(opensOn(kept), '2027-01-05', 'a week after the start');
  for (let account = 0; account < 300; account++) {
    assert.deepEqual(ladderOrder(account, ids), firstOrder(account), 'with the first pool alone nothing moved');
    const order = ladderOrder(account, [...ids, ...specials]);
    assert.equal(order.length, ladderLength());
    assert.equal(new Set(order).size, order.length, 'no rung twice');
    assert.deepEqual(order.slice(0, kept), firstOrder(account).slice(0, kept), `account ${account} keeps its unlocked rungs`);
    for (const id of specials) assert.ok(order.indexOf(id) >= kept, `account ${account} meets ${id} from place ${kept + 1}`);
    assert.deepEqual(ladderOrder(account, [...specials, ...ids].reverse()), order, 'the index order does not matter');
  }
  assert.notDeepEqual(ladderOrder(1, [...ids, ...specials]).join(), ladderOrder(2, [...ids, ...specials]).join(), 'each account places them its own way');
});

test('Special build rungs wait for 3 ordinary ones, never block the climb, and stay done once done', () => {
  const special = 'r43';
  const order = ['r01', special, 'r02', 'r03', 'r04', 'r05'];
  assert.ok(isSpecialRung(special) && !isSpecialRung('r42'));
  const day = opensOn(4);
  const states = (done) => rungStates(order, Object.fromEntries(done.map((id) => [id, { points: 1, percent: 100 }])), day).map((entry) => entry.state);
  assert.deepEqual(states([]), ['open', 'held', 'waiting', 'waiting', 'waiting', 'locked']);
  assert.deepEqual(states(['r01', 'r02']), ['done', 'held', 'done', 'open', 'waiting', 'locked']);
  assert.deepEqual(states(['r01', 'r02', 'r03']), ['done', 'open', 'done', 'done', 'waiting', 'locked']);
  assert.deepEqual(states([special]), ['open', 'done', 'waiting', 'waiting', 'waiting', 'locked'], 'a finished one stays finished');
  assert.ok(!playable(rungStates(order, {}, day), special));
  assert.ok(rungStates(order, {}, day, { all: true }).every((entry) => entry.state === 'open'), 'the test page holds nothing back');
});

test('later days: only tomorrow is marked, and a player is told neither rung nor weather', () => {
  const ids = Array.from({ length: 52 }, (unused, index) => rungId(index));
  const states = rungStates(ladderOrder(7, ids), {}, opensOn(2)).map((entry) => ({ ...entry, weather: 'thaw' }));
  assert.deepEqual(states.filter((entry) => entry.next).map((entry) => entry.position), [3]);
  const covered = coverLocked(states);
  assert.ok(covered.slice(3).every((entry) => entry.id === null && entry.weather === null && entry.opens));
  assert.deepEqual(covered.slice(0, 3), states.slice(0, 3));
  assert.equal(wholePool(0, ids).length, 52);
  assert.equal(ladderOrder(0, ids).length, 37, 'a player climbs one a day');
});
