import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from '../server/tests/d1shim.js';
import { FINISHES_SQL, BALANCES_SQL, topUps, topUpSql } from '../tools/snowflake-topup.js';
import { LADDER } from '../js/config.js';

test('the top-up adds the difference once, never takes any and leaves spending alone', () => {
  const { db } = createD1();
  db.exec('PRAGMA foreign_keys = OFF');
  const finish = db.prepare('INSERT INTO ladder_results (user_id, event, rung, puzzle_id, first_points, first_percent, points, percent, flakes, layout, finished, updated) VALUES (?, ?, ?, ?, 1, ?, 1, ?, ?, ?, 1, 1)');
  for (const [user, rung, percent, flakes] of [[2, 'r01', 160, 2], [2, 'r02', 105, 0], [3, 'r01', 90, 0], [4, 'r01', 100, 5]]) finish.run(user, LADDER.event, rung, rung, percent, 200, flakes, '{}');
  db.prepare('INSERT INTO snowflakes (user_id, event, earned, spent) VALUES (2, ?, 2, 1)').run(LADDER.event);
  db.prepare('INSERT INTO snowflakes (user_id, event, earned) VALUES (4, ?, 5)').run(LADDER.event);
  const look = () => topUps(db.prepare(FINISHES_SQL).all(), db.prepare(BALANCES_SQL).all());
  const first = look();
  assert.deepEqual(first.map((own) => [own.user, own.from, own.to]), [[2, 2, 6], [3, 0, 0], [4, 5, 5]]);
  const sql = topUpSql(first);
  db.exec(sql);
  db.exec(sql);
  assert.deepEqual(db.prepare('SELECT user_id, earned, spent FROM snowflakes ORDER BY user_id').all().map((row) => [row.user_id, row.earned, row.spent]), [[2, 6, 1], [4, 5, 0]]);
  assert.ok(look().every((own) => own.added === 0));
});
