import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { BRIDGE_REST_AFTER } from '../../js/config.js';
import { withBridgeRest } from '../../js/core/bridgerest.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';

// The pier on the Worker: scored where the Daily file has it, refused where it does not
const PUZZLE_DIR = new URL('../../puzzles/', import.meta.url); // daily files the Worker fetches
const REST_DAY = '2027-01-09'; // a Daily whose file has the pier
const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password
const read = (date) => parsePuzzle(readFileSync(new URL(`${date}.json`, PUZZLE_DIR), 'utf8'));
const makeEnv = (extra = {}) => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, TEST_DATE: REST_DAY, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: 'http://127.0.0.1:1/', ...extra });

let addressCount = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.8.0.${++addressCount % 250}` };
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

// The par layout plus the pier on the first free ground cell that keeps it valid
function withPier(puzzle) {
  const entry = puzzle.tray.find((item) => item.rest);
  for (let x = -6; x <= 6; x++) {
    for (let y = -6; y <= 6; y++) {
      const layout = { ...puzzle.par.layout, pieces: [...puzzle.par.layout.pieces, { key: entry.key, cell: [x, y, 0], rot: 0 }] };
      if (scorePuzzleLayout(puzzle, layout).valid) return layout;
    }
  }
  return null;
}

async function submitAs(env, layout, puzzle) {
  const player = (await call(env, 'POST', '/signup', { body: { username: `bridge${++addressCount}`, password: PASSWORD } })).body;
  const own = scorePuzzleLayout(puzzle, layout);
  const happiness = Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5]));
  const body = { puzzleId: puzzle.id, layout, points: own.score.points, percent: percentOf(own.score.points, puzzle.par.points), happiness };
  return { result: await servePuzzles(() => call(env, 'POST', '/submit', { token: player.token, body })), own };
}

test('a Daily made with the pier scores it on the Worker as the browser does', async () => {
  const puzzle = read(REST_DAY);
  const layout = withPier(puzzle);
  assert.ok(layout, 'the pier has a place');
  const { result, own } = await submitAs(makeEnv(), layout, puzzle);
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.equal(result.body.verified, true);
  assert.equal(result.body.points, own.score.points);
});

test('the Dec 27 Daily refuses the pier for every account and plays as stored', async () => {
  const plain = read(BRIDGE_REST_AFTER);
  const env = () => makeEnv({ TEST_DATE: BRIDGE_REST_AFTER });
  const added = withBridgeRest(plain);
  const refused = await submitAs(env(), withPier(added), added);
  assert.equal(refused.result.status, 400);
  assert.equal(refused.result.body.error, 'unknown-piece');
  const normal = await submitAs(env(), plain.par.layout, plain);
  assert.equal(normal.result.status, 201, JSON.stringify(normal.result.body));
  assert.equal(normal.result.body.points, plain.par.points);
});
