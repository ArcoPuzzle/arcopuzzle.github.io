import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker, { makeoverOpen, eventEnv } from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { FROST_LINE, FROST_LINE_SETTING, FROST_PREVIEW_SETTING } from '../../js/config.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';
import { rungPath } from '../../js/core/ladder.js';

const PUZZLES = new URL('../../puzzles/', import.meta.url); // the files the Worker fetches
const BASE = 'http://127.0.0.1:1/'; // stands in for the site's puzzles folder
const PASSWORD = 'concrete slab 9'; // shared test password
const MIDNIGHT = Date.parse(`${FROST_LINE.start}T05:00:00Z`); // the start day's first instant, Eastern

const makeEnv = (extra = {}) => ({ DB: createD1(), PASSWORD_PEPPER: 'local test pepper', TEST_NOW: String(MIDNIGHT - 3600000), TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: BASE, TEST_REWARD_SEED: '4242', [FROST_LINE_SETTING]: 'auto', [FROST_PREVIEW_SETTING]: '#000-002\r\n', ...extra });
let addressCount = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.9.0.${++addressCount % 250}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    try {
      return new Response(readFileSync(new URL(String(url).slice(BASE.length), PUZZLES), 'utf8'));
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
async function players(env) {
  const tokens = [];
  for (const name of ['early_one', 'early_two', 'early_three']) tokens.push((await call(env, 'POST', '/signup', { body: { username: name, password: PASSWORD } })).body.token);
  return tokens;
}
function entryFor(id) {
  const puzzle = parsePuzzle(readFileSync(new URL(rungPath(id), PUZZLES), 'utf8'));
  const { points } = scorePuzzleLayout(puzzle, puzzle.par.layout).score;
  return { rung: id, layout: puzzle.par.layout, points, percent: percentOf(points, puzzle.par.points), happiness: Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5])) };
}

test('before the start only a listed account sees the event', async () => {
  const env = makeEnv();
  const [one, two] = await players(env);
  assert.deepEqual([(await call(env, 'GET', '/event')).body.phase, (await call(env, 'GET', '/event', { token: one })).body.phase], ['off', 'off']);
  const mine = (await call(env, 'GET', '/event', { token: two })).body;
  assert.deepEqual([mine.on, mine.phase, mine.preview, mine.date], [true, 'live', true, '2026-12-28']);
  for (const path of ['/ladder', '/exchange', '/gifts', '/frost/badge']) {
    assert.equal((await call(env, 'GET', path, { token: one })).status, 403, path);
    assert.equal((await call(env, 'GET', path, { token: two })).status, 200, path);
  }
});

test('a preview rung is real: one rung, stored once, with snowflakes and the badge', async () => {
  const env = makeEnv();
  const [one, two] = await players(env);
  const { states } = (await call(env, 'GET', '/ladder', { token: two })).body;
  assert.deepEqual(states.slice(0, 2).map((entry) => entry.state), ['open', 'locked']);
  const entry = entryFor(states[0].id);
  assert.equal((await call(env, 'POST', '/ladder/submit', { token: one, body: entry })).status, 403);
  const sent = await call(env, 'POST', '/ladder/submit', { token: two, body: entry });
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  assert.equal(env.DB.db.prepare('SELECT COUNT(*) AS n FROM ladder_results WHERE user_id = 2').get().n, 1);
  assert.equal((await call(env, 'GET', '/exchange', { token: two })).body.snowflakes, sent.body.flakes);
  assert.equal((await call(env, 'POST', '/frost/badge', { token: two })).status, 201);
  assert.equal((await call(env, 'POST', '/frost/badge', { token: one })).status, 403);
  const gift = await call(env, 'POST', '/gifts/send', { token: two, body: { to: 'early_one', kind: 'resident' } });
  assert.equal(gift.status, 201, JSON.stringify(gift.body));
  // The same rung is still done once the event opens for everyone
  env.TEST_NOW = String(MIDNIGHT);
  const after = await call(env, 'GET', '/ladder', { token: two });
  assert.deepEqual(after.body.states.slice(0, 2).map((state) => state.state), ['done', 'locked']);
  const told = (await call(env, 'GET', '/event', { token: two })).body;
  assert.deepEqual([told.phase, told.preview], ['live', undefined], 'no mark once it is open for everyone');
});

test('FROSTLINE26 works in a preview and nowhere else', async () => {
  const env = makeEnv();
  const [one, two] = await players(env);
  assert.equal((await call(env, 'POST', '/codes/redeem', { token: one, body: { code: 'FROSTLINE26' } })).body.error, 'code-early');
  assert.equal((await call(env, 'POST', '/codes/redeem', { token: two, body: { code: 'FROSTLINE26' } })).status, 200);
});

test('without the secret nothing changes, and a preview never touches the Makeover badge or the other settings', async () => {
  const env = makeEnv({ [FROST_PREVIEW_SETTING]: undefined });
  const [, two] = await players(env);
  assert.equal((await call(env, 'GET', '/event', { token: two })).body.phase, 'off');
  const listed = makeEnv({ MAKEOVER_BADGE: 'auto' });
  assert.equal(eventEnv(listed, { id: 1 }), listed);
  assert.equal(makeoverOpen(eventEnv(listed, { id: 2 })), true);
  assert.equal(listed[FROST_LINE_SETTING], 'auto');
  const open = makeEnv({ TEST_NOW: String(MIDNIGHT) });
  assert.equal(eventEnv(open, { id: 2 }), open);
});

test('the admin page hears who the preview is for and still counts down', async () => {
  const env = makeEnv();
  const [, two] = await players(env);
  const { event } = (await call(env, 'GET', '/admin/overview', { token: two })).body;
  assert.deepEqual([event.phase, event.preview, event.opensIn], ['off', ['#000-002'], 3600000]);
});
