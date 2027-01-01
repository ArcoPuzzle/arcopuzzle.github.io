import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { parsePlayerId } from '../../js/core/playerid.js';
import { FROST_LINE, FROST_LINE_SETTING, LADDER, OWNED_CAPS } from '../../js/config.js';
import { rollRewards } from '../../js/core/rewards.js';
import { ladderKey, ladderRolls } from '../../js/core/ladderrewards.js';
import { ladderOrder, rungPath, indexPath } from '../../js/core/ladder.js';
import { frostDailyPiece, withFestivePiece } from '../../js/core/festivedaily.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';

// Rewards won at a full Collection wait for room, through the real Worker routes
const PUZZLES = new URL('../../puzzles/', import.meta.url); // files the Worker fetches
const BASE = 'http://127.0.0.1:1/'; // stands in for the site's puzzles folder
const AFTER = '2027-02-20'; // the event is over
const ids = JSON.parse(readFileSync(new URL(indexPath(), PUZZLES), 'utf8')).rungs.map((rung) => rung.id);
const read = (path) => parsePuzzle(readFileSync(new URL(path, PUZZLES), 'utf8'));
const makeEnv = (date, seed, db = createD1()) => ({ DB: db, PASSWORD_PEPPER: 'local test pepper', TEST_DATE: date, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: BASE, RESCORE_SUBMITS: 'off', TEST_REWARD_SEED: String(seed), [FROST_LINE_SETTING]: 'on' });

let calls = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.7.0.${++calls % 250}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    try {
      return new Response(readFileSync(new URL(String(url).slice(BASE.length), PUZZLES), 'utf8'), { status: 200 });
    } catch {
      return new Response('', { status: 404 });
    }
  };
  try {
    const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
    return { status: response.status, body: await response.json() };
  } finally {
    globalThis.fetch = real;
  }
}

async function player(env) {
  const made = (await call(env, 'POST', '/signup', { body: { username: `held${++calls}`, password: 'concrete slab 9' } })).body;
  return { token: made.token, id: parsePlayerId(made.user.playerId) };
}
const all = (env, sql, ...values) => env.DB.db.prepare(sql).all(...values);
const fillDeliveries = (env, id, count = OWNED_CAPS.deliveries) => {
  const contents = JSON.stringify({ family: 'studio', fp: '1x1', rarity: 'common', seed: 7 });
  for (let index = 0; index < count; index += 1) env.DB.db.prepare('INSERT INTO deliveries (user_id, contents, granted, origin) VALUES (?, ?, ?, ?)').run(id, contents, index + 1, `test:${index}`);
};
const fillResidents = (env, id, count = OWNED_CAPS.residents) => {
  for (let index = 0; index < count; index += 1) env.DB.db.prepare("INSERT INTO owned_residents (user_id, data, seed, rarity, source, temperament, status, acquired, origin) VALUES (?, ?, 1, 'common', 'daily', 'threshold', 'collection', ?, ?)").run(id, JSON.stringify({ name: `Filler ${index}`, looks: index + 1, wants: [], hates: [] }), index + 1, `test:${index}`);
};
const fillPieces = (env, id, count = OWNED_CAPS.pieces) => {
  for (let index = 0; index < count; index += 1) env.DB.db.prepare("INSERT INTO owned_pieces (user_id, family, fp, rarity, seed, acquired) VALUES (?, 'studio', '1x1', 'common', 7, 1)").run(id);
};
const entryOf = (puzzle, layout) => {
  const own = scorePuzzleLayout(puzzle, layout);
  return { layout, points: own.score.points, percent: percentOf(own.score.points, puzzle.par.points), happiness: Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5])) };
};
// A stored seed whose par rolls win a Delivery and sign someone
const lucky = (puzzle, percent, on = (seed, residents, happiness) => rollRewards({ residents, happiness, percent, seed })) => {
  const happiness = Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5]));
  for (let seed = 1; seed < 3000; seed += 1) {
    const rolls = on(seed, puzzle.residents, happiness);
    if (rolls.delivery.won && rolls.residents.some((row) => row.offered)) return seed;
  }
  throw new Error('no such seed');
};
const collection = async (env, token) => (await call(env, 'GET', '/owned', { token })).body;
const openNext = async (env, token) => call(env, 'POST', '/deliveries/open', { token, body: { id: (await collection(env, token)).deliveries.find((entry) => !entry.held).id } });

// The par layout plus the festive piece where it keeps the layout valid
function withTreat(puzzle) {
  const entry = puzzle.tray.find((item) => item.festive);
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) {
    const layout = { ...puzzle.par.layout, pieces: [...puzzle.par.layout.pieces, { key: entry.key, cell: [x, y, 0], rot: 0 }] };
    if (scorePuzzleLayout(puzzle, layout).valid) return layout;
  }
  throw new Error('no free cell');
}
const dates = Array.from({ length: 20 }, (unused, index) => new Date(Date.parse(`${FROST_LINE.start}T12:00:00Z`) + index * 86400000).toISOString().slice(0, 10));
const treatDay = (fv) => dates.find((date) => frostDailyPiece(date) === fv);
const submitTreat = async (env, token, date) => {
  const puzzle = withFestivePiece(read(`${date}.json`), true);
  return call(env, 'POST', '/submit', { token, body: { puzzleId: puzzle.id, supplied: true, ...entryOf(puzzle, withTreat(puzzle)) } });
};

test('a Daily Delivery won at 30 waiting is held, then moves in as one is opened', async () => {
  const date = '2026-11-30';
  const puzzle = read(`${date}.json`);
  const env = makeEnv(date, lucky(puzzle, 100));
  const { token, id } = await player(env);
  fillDeliveries(env, id);
  const sent = await call(env, 'POST', '/submit', { token, body: { puzzleId: puzzle.id, ...entryOf(puzzle, puzzle.par.layout) } });
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  assert.equal(sent.body.reward.delivery.held, true);
  const before = await collection(env, token);
  assert.deepEqual(before.deliveries.filter((entry) => entry.held).map((entry) => entry.origin), [`daily:${date}`]);
  const held = sent.body.reward.delivery.id;
  const early = await call(env, 'POST', '/deliveries/open', { token, body: { id: held } });
  assert.deepEqual([early.status, early.body.error], [409, 'delivery-held']);
  assert.equal((await openNext(env, token)).status, 200);
  assert.ok((await collection(env, token)).deliveries.every((entry) => !entry.held));
  assert.equal((await call(env, 'GET', `/rewards?date=${date}`, { token })).body.reward.delivery.held, undefined);
  assert.equal((await call(env, 'POST', '/deliveries/open', { token, body: { id: held } })).status, 200);
});

test('a rung Delivery won at 30 waiting is held, oldest first', async () => {
  const date = '2026-12-31';
  const db = createD1();
  const scout = await player(makeEnv(date, 1, db));
  const rung = ladderOrder(scout.id, ids)[0];
  const puzzle = read(rungPath(rung));
  const entry = entryOf(puzzle, puzzle.par.layout);
  const env = makeEnv(date, lucky(puzzle, entry.percent, (seed, residents, happiness) => ladderRolls({ residents, happiness, percent: entry.percent, seed })), db);
  fillDeliveries(env, scout.id, OWNED_CAPS.deliveries + 1);
  const sent = await call(env, 'POST', '/ladder/submit', { token: scout.token, body: { rung, ...entry } });
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  assert.equal(sent.body.reward.delivery.held, true);
  const waiting = async () => (await collection(env, scout.token)).deliveries.filter((row) => row.held).map((row) => row.origin);
  assert.deepEqual(await waiting(), [`test:${OWNED_CAPS.deliveries}`, ladderKey(LADDER.event, rung)]);
  await openNext(env, scout.token);
  assert.deepEqual(await waiting(), [ladderKey(LADDER.event, rung)], 'the older one moved in');
});

test('milk and cookies extras at a full Collection are held, then move in', async () => {
  const milkDay = treatDay('milk');
  const milk = makeEnv(milkDay, 4242);
  const first = await player(milk);
  fillDeliveries(milk, first.id, OWNED_CAPS.deliveries + 1);
  const poured = await submitTreat(milk, first.token, milkDay);
  assert.equal(poured.status, 201, JSON.stringify(poured.body));
  assert.deepEqual([poured.body.reward.frost.held, poured.body.reward.festive.held], [true, true]);
  assert.equal(all(milk, 'SELECT id FROM deliveries WHERE origin = ?', `frost:${milkDay}`).length, 1);

  const cookieDay = treatDay('cookies');
  const env = makeEnv(cookieDay, 4242);
  const { token, id } = await player(env);
  fillResidents(env, id);
  const baked = await submitTreat(env, token, cookieDay);
  assert.equal(baked.status, 201, JSON.stringify(baked.body));
  assert.equal(baked.body.reward.frost.held, true);
  let now = await collection(env, token);
  assert.equal(now.residents.length, OWNED_CAPS.residents);
  assert.deepEqual(now.held.map((entry) => entry.id), [baked.body.reward.festive.resident]);
  // Nobody held can be housed or counted
  assert.ok(!(await call(env, 'GET', '/arcology', { token })).body.residents.some((entry) => entry.id === now.held[0].id));
  env.DB.db.prepare("UPDATE owned_residents SET status = 'former' WHERE origin = 'test:0'").run();
  now = await collection(env, token);
  assert.equal(now.held.length, 0);
  assert.ok(now.residents.some((entry) => entry.id === baked.body.reward.festive.resident));
  assert.equal((await call(env, 'GET', `/rewards?date=${cookieDay}`, { token })).body.reward.festive.held, undefined);
});

test('a resident signed at a full Collection waits, and filing plans leaves them waiting', async () => {
  const date = '2026-11-30';
  const puzzle = read(`${date}.json`);
  const env = makeEnv(date, lucky(puzzle, 100));
  const { token, id } = await player(env);
  fillResidents(env, id);
  const sent = await call(env, 'POST', '/submit', { token, body: { puzzleId: puzzle.id, ...entryOf(puzzle, puzzle.par.layout) } });
  const choice = sent.body.reward.choices[0];
  const picked = await call(env, 'POST', '/rewards/pick', { token, body: { date, choice } });
  assert.equal(picked.status, 201, JSON.stringify(picked.body));
  assert.equal(picked.body.resident.status, 'held');
  const again = (await call(env, 'GET', `/rewards?date=${date}`, { token })).body.reward;
  assert.deepEqual([again.picked, again.pickedHeld], [choice, true]);
  const arcology = (await call(env, 'GET', '/arcology', { token })).body.arcology;
  const filed = await call(env, 'POST', '/arcology/file', { token, body: { plan: arcology.draft || { pieces: [], residents: {} }, facts: {}, working: [] } });
  assert.equal(filed.status, 200, JSON.stringify(filed.body));
  assert.equal((await collection(env, token)).held.length, 1);
});

test('a special module signed at a full Collection waits as Deliveries', async () => {
  const env = makeEnv('2027-01-10', 1);
  const { token, id } = await player(env);
  fillPieces(env, id);
  const key = ladderKey(LADDER.event, 'r52');
  const seed = Array.from({ length: 2000 }, (unused, index) => index + 1).find((value) => ladderRolls({ residents: [], happiness: {}, percent: 100, seed: value, specials: [{ id: 'm1', fv: 'workshop', level: 'full' }] }).specials[0].offered);
  const rolls = ladderRolls({ residents: [], happiness: {}, percent: 100, seed, specials: [{ id: 'm1', fv: 'workshop', level: 'full' }] });
  env.DB.db.prepare('INSERT INTO daily_rewards (user_id, puzzle_date, puzzle_id, seed, percent, happiness, rolls, offers, granted, expires) VALUES (?, ?, ?, ?, 100, ?, ?, ?, ?, ?)').run(id, key, 'r52', seed, '{}', JSON.stringify(rolls), '{}', 1, Date.parse('2027-03-01'));
  const picked = await call(env, 'POST', '/rewards/pick', { token, body: { date: key, choice: 'special:workshop' } });
  assert.deepEqual([picked.status, picked.body], [201, { packed: true }]);
  env.DB.db.prepare('DELETE FROM owned_pieces WHERE id IN (SELECT id FROM owned_pieces LIMIT 2)').run();
  assert.equal((await openNext(env, token)).status, 200);
  assert.equal((await openNext(env, token)).status, 200);
  assert.deepEqual(all(env, 'SELECT festive FROM owned_pieces WHERE festive IS NOT NULL ORDER BY id').map((row) => row.festive), ['workshop', 'reindeerstable']);
});

test('wrapped gifts open after the event closes; sending stays closed', async () => {
  const db = createD1();
  const live = makeEnv('2026-12-29', 1, db);
  const sender = await player(live);
  const receiver = await player(live);
  const name = all(live, 'SELECT username FROM users WHERE id = ?', receiver.id)[0].username;
  assert.equal((await call(live, 'POST', '/gifts/send', { token: sender.token, body: { to: name, kind: 'resident' } })).status, 201);
  const over = makeEnv(AFTER, 1, db);
  const box = await call(over, 'GET', '/gifts', { token: receiver.token });
  assert.equal(box.status, 200);
  assert.equal((await call(over, 'POST', '/gifts/open', { token: receiver.token, body: { id: box.body.received[0].id } })).status, 200);
  assert.equal((await call(over, 'POST', '/gifts/send', { token: receiver.token, body: { to: 'anyone', kind: 'resident' } })).body.error, 'event-closed');
});
