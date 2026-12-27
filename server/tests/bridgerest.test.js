import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { OLD_FLOOR_SETTING, BRIDGE_REST_TRIAL_DAY } from '../../js/config.js';
import { bridgeTrialTray } from '../../js/core/bridgerest.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';

// The trial Daily's pier on the Worker: off the old-floor list it is on the tray, on the list it is refused (Run FL1)
const PUZZLE_DIR = new URL('../../puzzles/', import.meta.url); // daily files the Worker fetches
const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password
const read = (date) => parsePuzzle(readFileSync(new URL(`${date}.json`, PUZZLE_DIR), 'utf8'));
const makeEnv = (extra = {}) => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, TEST_DATE: BRIDGE_REST_TRIAL_DAY, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: 'http://127.0.0.1:1/', ...extra });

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

// listed: the new account goes on the old-floor list first
async function submitAs(env, layout, puzzle, listed = false) {
  const player = (await call(env, 'POST', '/signup', { body: { username: `bridge${++addressCount}`, password: PASSWORD } })).body;
  if (listed) env[OLD_FLOOR_SETTING] = player.user.playerId;
  const own = scorePuzzleLayout(puzzle, layout);
  const happiness = Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5]));
  const body = { puzzleId: puzzle.id, layout, points: own.score.points, percent: percentOf(own.score.points, puzzle.par.points), happiness };
  return { result: await servePuzzles(() => call(env, 'POST', '/submit', { token: player.token, body })), own };
}

test('off the old-floor list the Worker knows the pier and scores it as the browser does', async () => {
  const puzzle = bridgeTrialTray(read(BRIDGE_REST_TRIAL_DAY), false);
  const layout = withPier(puzzle);
  assert.ok(layout, 'the pier has a place');
  const { result, own } = await submitAs(makeEnv(), layout, puzzle);
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.equal(result.body.verified, true);
  assert.equal(result.body.points, own.score.points);
});

test('on the old-floor list the pier is refused and the stored Daily plays as before', async () => {
  const plain = read(BRIDGE_REST_TRIAL_DAY);
  const refused = await submitAs(makeEnv(), withPier(bridgeTrialTray(plain, false)), bridgeTrialTray(plain, false), true);
  assert.equal(refused.result.status, 400);
  assert.equal(refused.result.body.error, 'unknown-piece');
  const normal = await submitAs(makeEnv(), plain.par.layout, plain, true);
  assert.equal(normal.result.status, 201, JSON.stringify(normal.result.body));
  assert.equal(normal.result.body.points, plain.par.points);
});
