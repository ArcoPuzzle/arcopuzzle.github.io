import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from './d1shim.js';
import { ladderOrder } from '../../js/core/ladder.js';
import { rungOf, readsFor, resetPlan } from '../../tools/reset-rung.js';

const IDS = Array.from({ length: 42 }, (unused, index) => `r${String(index + 1).padStart(2, '0')}`); // the first pool
const KEY = 'ladder:frostline:r31'; // the rung under reset
const AT = 1000; // its finish time
const TABLES = ['ladder_results', 'snowflakes', 'daily_rewards', 'reward_picks', 'owned_residents', 'crop_discoveries', 'deliveries']; // everything a rung touches

const all = (db, sql) => db.prepare(sql).all().map((row) => ({ ...row }));
const everything = (db) => Object.fromEntries(TABLES.map((table) => [table, all(db, `SELECT * FROM ${table}`)]));

// Two accounts, two rungs and a Daily each
function setUp({ spent = 0, tries = 0, foundAt = AT, status = 'collection' } = {}) {
  const { db } = createD1();
  for (const user of [2, 3]) {
    db.exec(`INSERT INTO snowflakes (user_id, event, earned, spent) VALUES (${user}, 'frostline', 5, ${spent})`);
    for (const [rung, flakes, crop, at] of [['r31', 3, 'poinsettia', AT], ['r07', 2, 'holly', 2000]]) {
      const rolls = JSON.stringify({ residents: [{ id: 'r1', name: 'Ada', offered: true }], seedPacket: { won: true, crop } });
      db.exec(`INSERT INTO ladder_results VALUES (${user}, 'frostline', '${rung}', 'p', 300, 150, 310, 155, ${flakes}, '{}', ${at}, ${at})`);
      db.prepare('INSERT INTO daily_rewards (user_id, puzzle_date, puzzle_id, seed, percent, happiness, rolls, offers, granted, expires) VALUES (?, ?, ?, 1, 150, ?, ?, ?, ?, 9)').run(user, `ladder:frostline:${rung}`, 'p', '{}', rolls, '{}', at);
      db.exec(`INSERT INTO crop_discoveries (user_id, crop, found_at, tries) VALUES (${user}, '${crop}', ${crop === 'poinsettia' ? foundAt : at}, ${tries})`);
    }
    db.prepare('INSERT INTO daily_rewards (user_id, puzzle_date, puzzle_id, seed, percent, happiness, rolls, offers, granted, expires) VALUES (?, ?, ?, 1, 150, ?, ?, ?, 5, 9)').run(user, '2026-12-28', 'd', '{}', '{}', '{}');
    db.exec(`INSERT INTO reward_picks (user_id, puzzle_date, choice, picked) VALUES (${user}, '${KEY}', 'r1', 5), (${user}, '2026-12-28', 'r2', 5)`);
    for (const origin of [KEY, 'daily:2026-12-28']) db.prepare("INSERT INTO owned_residents (user_id, data, seed, rarity, source, perk, temperament, status, acquired, origin) VALUES (?, ?, 1, 'common', 'daily', '{}', 'threshold', ?, 5, ?)").run(user, '{"name":"Ada"}', status, origin);
    db.exec(`INSERT INTO deliveries (user_id, contents, granted, origin) VALUES (${user}, '{}', 5, '${KEY}')`);
  }
  return db;
}
const planFor = (db) => resetPlan(2, 'r31', Object.fromEntries(Object.entries(readsFor(2, 'r31')).map(([name, sql]) => [name, all(db, sql)])));

test('a reset removes one rung for one account and nothing else', () => {
  const db = setUp();
  const before = everything(db);
  const plan = planFor(db);
  assert.deepEqual(everything(db), before, 'reading changes nothing');
  assert.equal(plan.blocked, undefined);
  db.exec(plan.sql);
  const after = everything(db);
  const mine = (row) => row.user_id === 2;
  const expected = {
    ...before,
    ladder_results: before.ladder_results.filter((row) => !(mine(row) && row.rung === 'r31')),
    snowflakes: before.snowflakes.map((row) => (mine(row) ? { ...row, earned: 2 } : row)),
    daily_rewards: before.daily_rewards.filter((row) => !(mine(row) && row.puzzle_date === KEY)),
    reward_picks: before.reward_picks.filter((row) => !(mine(row) && row.puzzle_date === KEY)),
    owned_residents: before.owned_residents.filter((row) => !(mine(row) && row.origin === KEY)),
    crop_discoveries: before.crop_discoveries.filter((row) => !(mine(row) && row.crop === 'poinsettia')),
  };
  assert.deepEqual(after, expected);
  assert.ok(plan.keeps.some((line) => line.startsWith('Permit Delivery')), 'the Delivery stays and is named');
  db.exec(plan.sql);
  assert.deepEqual(everything(db), after, 'a second run takes nothing more');
});

test('a seed found before the rung stays; one with failed crosses keeps its tries', () => {
  const known = setUp({ foundAt: 10 });
  const plan = planFor(known);
  assert.ok(plan.keeps.some((line) => line.includes('poinsettia')));
  known.exec(plan.sql);
  assert.equal(all(known, "SELECT found_at FROM crop_discoveries WHERE user_id = 2 AND crop = 'poinsettia'")[0].found_at, 10);
  const tried = setUp({ tries: 2 });
  tried.exec(planFor(tried).sql);
  assert.deepEqual(all(tried, "SELECT found_at, tries FROM crop_discoveries WHERE user_id = 2 AND crop = 'poinsettia'"), [{ found_at: null, tries: 2 }]);
});

test('spent snowflakes, a housed resident or an unfinished rung stop the reset', () => {
  assert.match(planFor(setUp({ spent: 3 })).blocked, /already spent/);
  assert.match(planFor(setUp({ status: 'arcology' })).blocked, /not in the Collection/);
  const special = setUp();
  special.exec(`INSERT INTO reward_picks (user_id, puzzle_date, choice, picked) VALUES (2, '${KEY}:special:workshop', 'special:workshop', 5)`);
  assert.match(planFor(special).blocked, /special module was signed/);
  const none = setUp();
  none.exec('DELETE FROM ladder_results');
  assert.match(planFor(none).blocked, /not finished/);
});

test('a rung is named by its place on the player\'s Ladder or by its file', () => {
  const order = ladderOrder(2, IDS);
  assert.deepEqual(rungOf(2, '1', IDS), { id: order[0], number: 1 });
  assert.deepEqual(rungOf(2, order[4], IDS), { id: order[4], number: 5 });
  assert.equal(rungOf(2, '99', IDS), null);
  assert.equal(rungOf(2, '', IDS), null);
});
