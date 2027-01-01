import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { parsePlayerId } from '../../js/core/playerid.js';
import { residentKey } from '../../js/core/arcology.js';
import { FROST_LINE_SETTING, HOLIDAY_SPIRIT } from '../../js/config.js';
import { ladderOrder, rungPath, indexPath } from '../../js/core/ladder.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';
import { santaPlan, SEED } from '../../tests/santaplan.js';

const PUZZLES = new URL('../../puzzles/', import.meta.url); // daily files the Worker fetches
const BASE = 'http://127.0.0.1:1/'; // stands in for the site's puzzles folder
const DATE = '2026-11-30'; // a past daily, before the event
const EVENT_DAY = '2026-12-31'; // the Frost Line is live
const REWARD_SEED = '4242'; // stored reward seed for these tests
const puzzle = parsePuzzle(readFileSync(new URL(`${DATE}.json`, PUZZLES), 'utf8'));

let count = 0;
const files = new Map(); // made-up files served before the real ones
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.9.0.${++count % 250}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    try {
      const path = String(url).slice(BASE.length);
      return new Response(files.get(path) || readFileSync(new URL(path, PUZZLES), 'utf8'), { status: 200 });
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

// A player who owns the plan's pieces and residents
async function owner(made, extra = {}) {
  const env = { DB: createD1(), PASSWORD_PEPPER: 'local test pepper', TEST_DATE: DATE, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: BASE, RESCORE_SUBMITS: 'off', TEST_REWARD_SEED: REWARD_SEED, ...extra };
  const { token, user } = (await call(env, 'POST', '/signup', { body: { username: `claus${++count}`, password: 'concrete slab 9' } })).body;
  const id = parsePlayerId(user.playerId);
  for (const row of made.pieces) env.DB.db.prepare('INSERT INTO owned_pieces (id, user_id, family, fp, rarity, seed, acquired, festive) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').run(row.id, id, row.family, row.fp, row.rarity, row.seed, row.festive);
  for (const row of made.residents) env.DB.db.prepare("INSERT INTO owned_residents (id, user_id, data, seed, rarity, source, temperament, status, acquired, origin) VALUES (?, ?, ?, ?, ?, 'daily', 'threshold', 'collection', 1, ?)").run(row.id, id, row.data, row.seed, row.rarity, `test:${row.id}`);
  await call(env, 'GET', '/arcology', { token });
  env.DB.db.prepare('UPDATE arcologies SET seed = ? WHERE user_id = ?').run(SEED, id);
  return { env, token, id };
}
const richly = (made) => {
  for (const row of made.residents) row.rarity = 'exotic';
  return made;
};
const claimsOf = (made) => Object.fromEntries(made.residents.map((row) => [residentKey(row.id), { asked: 2, met: 2, hates: 0, happy: true, segments: 5, needs: true }]));
const file = ({ env, token }, made) => call(env, 'POST', '/arcology/file', { token, body: { plan: made.plan, facts: claimsOf(made), working: [] } });
const submit = ({ env, token }) => call(env, 'POST', '/submit', { token, body: { puzzleId: puzzle.id, layout: puzzle.par.layout, points: puzzle.par.points, percent: 100, happiness: Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5])) } });
const near = (first, second) => assert.ok(Math.abs(first - second) < 1e-9, `${first} is not ${second}`);

test("a filed Full Santa's Workshop pays its rent and puts the player on Santa's list; a claim alone does not", async () => {
  const made = richly(santaPlan({ count: 12 }));
  const player = await owner(made);
  assert.equal((await call(player.env, 'GET', '/arcology', { token: player.token })).body.arcology.santasList, undefined);
  const filed = await file(player, made);
  assert.equal(filed.status, 200, JSON.stringify(filed.body));
  assert.equal(filed.body.santasList, true);
  assert.equal(filed.body.capacity.specials, Math.round((54 + 24) * 1.05) + 6, 'one elf at work');
  assert.equal((await call(player.env, 'GET', '/arcology', { token: player.token })).body.arcology.santasList, true);
  const helped = (await submit(player)).body.reward;
  // The same filing without Santa in the Workshop, whatever the browser says
  const lone = richly(santaPlan({ count: 12, leave: ['santa'] }));
  const other = await owner(lone);
  const sent = await call(other.env, 'POST', '/arcology/file', { token: other.token, body: { plan: { ...lone.plan, santasList: true }, facts: claimsOf(lone), working: [], santasList: true, bonuses: { rent: 500, santasList: true } } });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.ok(!sent.body.santasList && sent.body.capacity.specials < 54, 'Running at most');
  const plain = (await submit(other)).body.reward;
  assert.equal(plain.santasList, undefined);
  // Before the event the list adds nothing, and the tags sleep
  assert.equal(helped.santasList, undefined);
  near(helped.delivery.chance, plain.delivery.chance);
});

// A Daily after the close, scored on the past puzzle's own layout
const AFTER = '2027-02-20'; // the Frost Line has closed
const laterFile = JSON.stringify({ ...JSON.parse(readFileSync(new URL(`${DATE}.json`, PUZZLES), 'utf8')) });

test("after the close Holiday spirit stays for a player on Santa's list: both Daily chances, the same score", async () => {
  const rewards = [];
  for (const leave of [[], ['santa']]) {
    const made = richly(santaPlan({ count: 12, leave }));
    const player = await owner(made, { TEST_DATE: AFTER, [FROST_LINE_SETTING]: 'on' });
    assert.equal((await file(player, made)).status, 200);
    files.set(`${AFTER}.json`, laterFile.replaceAll(DATE, AFTER));
    const later = parsePuzzle(files.get(`${AFTER}.json`));
    const sent = await call(player.env, 'POST', '/submit', { token: player.token, body: { puzzleId: later.id, layout: later.par.layout, points: later.par.points, percent: 100, happiness: Object.fromEntries(later.residents.map((resident) => [resident.id, 5])) } });
    assert.equal(sent.status, 201, JSON.stringify(sent.body));
    assert.equal(sent.body.points, later.par.points);
    rewards.push(sent.body.reward);
  }
  const [helped, plain] = rewards;
  assert.equal(helped.santasList, true);
  assert.equal(plain.santasList, undefined);
  assert.equal(helped.residents[0].spirit, HOLIDAY_SPIRIT);
  assert.equal(helped.delivery.spirit, HOLIDAY_SPIRIT);
  assert.equal(plain.delivery.spirit, undefined);
});

test("during the event everyone has Holiday spirit on a Daily, on the list or not, and the score is as sent", async () => {
  for (const day of [EVENT_DAY, '2027-02-10', '2027-02-11']) {
    const made = richly(santaPlan({ count: 12, leave: ['santa'] }));
    const player = await owner(made, { TEST_DATE: day, [FROST_LINE_SETTING]: 'on' });
    files.set(`${day}.json`, laterFile.replaceAll(DATE, day));
    const daily = parsePuzzle(files.get(`${day}.json`));
    const sent = await call(player.env, 'POST', '/submit', { token: player.token, body: { puzzleId: daily.id, layout: daily.par.layout, points: daily.par.points, percent: 100, happiness: Object.fromEntries(daily.residents.map((resident) => [resident.id, 5])) } });
    assert.equal(sent.status, 201, JSON.stringify(sent.body));
    assert.equal(sent.body.points, daily.par.points);
    const { reward } = sent.body;
    const expected = day === '2027-02-11' ? undefined : HOLIDAY_SPIRIT;
    assert.ok(reward.residents.every((row) => row.spirit === expected), day);
    assert.equal(reward.delivery.spirit, expected, day);
    assert.equal(reward.santasList, undefined, 'the list only speaks after the event');
  }
});

test("on a rung everyone has the same Holiday spirit, on the list or not", async () => {
  const live = { TEST_DATE: EVENT_DAY, [FROST_LINE_SETTING]: 'on' };
  const rewards = [];
  for (const leave of [[], ['santa']]) {
    const made = richly(santaPlan({ count: 12, leave }));
    const player = await owner(made, live);
    assert.equal((await file(player, made)).status, 200);
    const ids = JSON.parse(readFileSync(new URL(indexPath(), PUZZLES), 'utf8')).rungs.map((rung) => rung.id);
    const rung = ids.map((id) => [id, parsePuzzle(readFileSync(new URL(rungPath(id), PUZZLES), 'utf8'))]).find(([id]) => id === ladderOrder(player.id, ids)[0]);
    const own = scorePuzzleLayout(rung[1], rung[1].par.layout);
    const sent = await call(player.env, 'POST', '/ladder/submit', { token: player.token, body: { rung: rung[0], layout: rung[1].par.layout, points: own.score.points, percent: percentOf(own.score.points, rung[1].par.points), happiness: Object.fromEntries(rung[1].residents.map((resident) => [resident.id, 5])) } });
    assert.equal(sent.status, 201, JSON.stringify(sent.body));
    assert.equal(sent.body.points, own.score.points);
    rewards.push(sent.body.reward);
  }
  const [helped, plain] = rewards;
  assert.equal(helped.santasList, undefined);
  assert.equal(helped.residents[0].spirit, HOLIDAY_SPIRIT);
  assert.equal(plain.residents[0].spirit, HOLIDAY_SPIRIT);
  assert.equal(helped.delivery.spirit, HOLIDAY_SPIRIT);
  assert.equal(plain.delivery.spirit, HOLIDAY_SPIRIT);
});
