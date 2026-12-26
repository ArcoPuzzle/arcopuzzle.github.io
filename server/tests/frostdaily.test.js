import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { FROST_LINE, FROST_LINE_SETTING } from '../../js/config.js';
import { frostDailyPiece, withFestivePiece, frostRolls } from '../../js/core/festivedaily.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';
import { FROST_RESIDENT_ID } from '../../js/core/festivedaily.js';

const PUZZLE_DIR = new URL('../../puzzles/', import.meta.url); // daily files the Worker fetches
const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password
const SEED = 4242; // stored reward seed for these tests

const datesOf = (start, end) => {
  const dates = [];
  for (let time = Date.parse(`${start}T12:00:00Z`); time <= Date.parse(`${end}T12:00:00Z`); time += 86400000) dates.push(new Date(time).toISOString().slice(0, 10));
  return dates;
};
const firstWith = (fv) => datesOf(FROST_LINE.start, FROST_LINE.end).find((date) => frostDailyPiece(date) === fv);
const read = (date) => parsePuzzle(readFileSync(new URL(`${date}.json`, PUZZLE_DIR), 'utf8'));
const makeEnv = (date, on, extra = {}) => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, TEST_DATE: date, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: 'http://127.0.0.1:1/', TEST_REWARD_SEED: String(SEED), ...(on ? { [FROST_LINE_SETTING]: 'on' } : {}), ...extra });

let addressCount = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.9.0.${++addressCount % 250}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, body: await response.json() };
}

async function servePuzzles(work) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    try {
      return new Response(readFileSync(new URL(String(url).split('/').pop(), PUZZLE_DIR), 'utf8'), { status: 200 });
    } catch {
      return new Response('', { status: 404 });
    }
  };
  try {
    return await work();
  } finally {
    globalThis.fetch = real;
  }
}

// The par layout plus the festive piece on the first free ground cell that keeps it valid
function withPiecePlaced(puzzle) {
  const entry = puzzle.tray.find((item) => item.festive);
  for (let x = -6; x <= 6; x++) {
    for (let y = -6; y <= 6; y++) {
      const layout = { ...puzzle.par.layout, pieces: [...puzzle.par.layout.pieces, { key: entry.key, cell: [x, y, 0], rot: 0 }] };
      if (scorePuzzleLayout(puzzle, layout).valid) return layout;
    }
  }
  return null;
}

// A submit as the browser makes it, with its own score of the layout
async function submitAs(env, date, layout, puzzle) {
  const player = (await call(env, 'POST', '/signup', { body: { username: `frost${++addressCount}`, password: PASSWORD } })).body;
  const own = scorePuzzleLayout(puzzle, layout);
  const happiness = Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5]));
  const body = { puzzleId: puzzle.id, layout, points: own.score.points, percent: percentOf(own.score.points, puzzle.par.points), happiness };
  return { result: await servePuzzles(() => call(env, 'POST', '/submit', { token: player.token, body })), own };
}

const count = (env, sql) => env.DB.db.prepare(sql).get().count;

test('cookies placed: the Worker scores it as the browser does and grants one festive resident on top', async () => {
  const date = firstWith('cookies');
  const puzzle = withFestivePiece(read(date), true);
  const layout = withPiecePlaced(puzzle);
  const env = makeEnv(date, true);
  const { result, own } = await submitAs(env, date, layout, puzzle);
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.equal(result.body.verified, true, 'the Worker agrees with the browser');
  assert.equal(result.body.points, own.score.points);
  const expected = frostRolls('cookies', SEED);
  assert.equal(result.body.reward.frost.piece, 'cookies');
  assert.equal(result.body.reward.frost.name, expected.resident.name);
  assert.equal(result.body.reward.frost.granted, true);
  const row = env.DB.db.prepare(`SELECT data, origin FROM owned_residents WHERE origin = 'frost:${date}'`).get();
  const record = JSON.parse(row.data);
  assert.deepEqual([record.festive, record.edition, record.id], [expected.resident.festive, FROST_LINE.edition, FROST_RESIDENT_ID]);
  assert.equal(count(env, "SELECT COUNT(*) AS count FROM deliveries WHERE origin LIKE 'frost:%'"), 0, 'cookies bring no Delivery');
});

test('milk placed: one festive module Delivery that opens into a festive piece', async () => {
  const date = firstWith('milk');
  const puzzle = withFestivePiece(read(date), true);
  const layout = withPiecePlaced(puzzle);
  const env = makeEnv(date, true);
  const { result } = await submitAs(env, date, layout, puzzle);
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.equal(result.body.verified, true);
  assert.deepEqual(result.body.reward.frost, { piece: 'milk', delivery: true, granted: true, full: false });
  const delivery = env.DB.db.prepare(`SELECT contents FROM deliveries WHERE origin = 'frost:${date}'`).get();
  assert.equal(JSON.parse(delivery.contents).fv, frostRolls('milk', SEED).delivery.fv);
  assert.equal(count(env, "SELECT COUNT(*) AS count FROM owned_residents WHERE origin LIKE 'frost:%'"), 0, 'milk brings no resident');
});

test('not placing it: no festive roll, same score as the plain Daily; switch off: the piece is refused and nothing changes', async () => {
  const date = firstWith('cookies');
  const plain = read(date);
  const on = makeEnv(date, true);
  const skipped = await submitAs(on, date, plain.par.layout, withFestivePiece(plain, true));
  assert.equal(skipped.result.status, 201);
  assert.equal(skipped.result.body.points, plain.par.points);
  assert.equal(skipped.result.body.reward.frost, undefined);
  const off = makeEnv(date, false);
  const layout = withPiecePlaced(withFestivePiece(plain, true));
  const refused = await submitAs(off, date, layout, withFestivePiece(plain, true));
  assert.equal(refused.result.status, 400);
  assert.equal(refused.result.body.error, 'unknown-piece');
  const normal = await submitAs(off, date, plain.par.layout, plain);
  assert.equal(normal.result.status, 201);
  assert.equal(normal.result.body.reward.frost, undefined, 'switch off: exactly as now');
});

test('the Frost Line badge: granted for a Daily played while the event is live, never with the switch off or outside its dates', async () => {
  const badgeOf = (env) => count(env, "SELECT COUNT(*) AS count FROM user_badges WHERE badge_id = 'frost-line'");
  const date = firstWith('cookies');
  const plain = read(date);
  const on = makeEnv(date, true);
  await submitAs(on, date, plain.par.layout, withFestivePiece(plain, true));
  assert.equal(badgeOf(on), 1, 'granted once, festive piece or not');
  const style = on.DB.db.prepare("SELECT style, art FROM badges WHERE id = 'frost-line'").get();
  assert.deepEqual([style.style, style.art], ['pin', 'frost-line']);
  const off = makeEnv(date, false);
  await submitAs(off, date, plain.par.layout, plain);
  assert.equal(badgeOf(off), 0, 'switch off');
  const early = '2026-12-26';
  const before = makeEnv(early, true);
  const ahead = read(early);
  await submitAs(before, early, ahead.par.layout, ahead);
  assert.equal(badgeOf(before), 0, 'before the event starts');
});
