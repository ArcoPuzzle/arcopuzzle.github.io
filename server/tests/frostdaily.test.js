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

// Dec 31 cookies fed by a cable from the power room beside them (Run P1)
const FED = { date: '2026-12-31', cell: [-4, -2, 0], rot: 3, cable: { a: { module: 5, index: 8 }, b: { module: 1002, index: 0 }, type: 'power', pivots: [] } };
function withFedCookies(puzzle) {
  const { layout } = puzzle.par;
  const entry = puzzle.tray.find((item) => item.festive);
  return { ...layout, pieces: [...layout.pieces, { key: entry.key, cell: FED.cell, rot: FED.rot }], wires: { ...layout.wires, connections: [...layout.wires.connections, FED.cable] } };
}

// A submit as the browser makes it, with its own score of the layout
async function submitAs(env, date, layout, puzzle, extra = {}) {
  const player = (await call(env, 'POST', '/signup', { body: { username: `frost${++addressCount}`, password: PASSWORD } })).body;
  const own = scorePuzzleLayout(puzzle, layout);
  const happiness = Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5]));
  const body = { puzzleId: puzzle.id, layout, points: own.score.points, percent: percentOf(own.score.points, puzzle.par.points), happiness, ...extra };
  return { token: player.token, result: await servePuzzles(() => call(env, 'POST', '/submit', { token: player.token, body })), own };
}

const count = (env, sql) => env.DB.db.prepare(sql).get().count;

test('cookies placed: the Worker scores it as the browser does and grants one festive resident on top', async () => {
  const { date } = FED;
  const puzzle = withFestivePiece(read(date), true);
  const layout = withFedCookies(puzzle);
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

test('from Dec 31 dry cookies bring no roll and the reward says why; the Worker looks for itself', async () => {
  const { date } = FED;
  assert.equal(firstWith('cookies'), date);
  const puzzle = withFestivePiece(read(date), true);
  const env = makeEnv(date, true);
  const layout = withPiecePlaced(puzzle);
  assert.equal(scorePuzzleLayout(puzzle, layout).treat.supplied, false);
  const { token, result } = await submitAs(env, date, layout, puzzle);
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.deepEqual([result.body.reward.dry, result.body.reward.frost], ['cookies', undefined]);
  assert.equal(count(env, "SELECT COUNT(*) AS count FROM owned_residents WHERE origin LIKE 'frost:%'"), 0);
  const again = (await servePuzzles(() => call(env, 'GET', `/rewards?date=${date}`, { token }))).body.reward;
  assert.equal(again.dry, 'cookies', 'the note stays when read again');
});

// Ken, 0.5.33: the full scorer on this one check outran the live Worker's CPU
test('with re-scoring off the page says whether cookies were supplied; otherwise the Worker looks', async () => {
  const { date } = FED;
  const puzzle = withFestivePiece(read(date), true);
  const layout = withPiecePlaced(puzzle); // dry
  const off = { RESCORE_SUBMITS: 'off' };
  const dryOf = async (env, extra) => (await submitAs(env, date, layout, puzzle, extra)).result.body.reward.dry;
  assert.equal(await dryOf(makeEnv(date, true, off), { supplied: true }), undefined, 'taken at its word, so no scorer ran');
  assert.equal(await dryOf(makeEnv(date, true, off), { supplied: false }), 'cookies');
  assert.equal(await dryOf(makeEnv(date, true, off), {}), 'cookies', 'an older page is still checked');
  assert.equal(await dryOf(makeEnv(date, true), { supplied: true }), 'cookies', 're-scoring on trusts nobody');
});

test('milk placed: one festive module Delivery that opens into a festive piece', async () => {
  const date = firstWith('milk');
  const puzzle = withFestivePiece(read(date), true);
  const layout = withPiecePlaced(puzzle);
  assert.ok(date < FED.date && !scorePuzzleLayout(puzzle, layout).treat.supplied, 'dry, before the supply rule');
  const env = makeEnv(date, true);
  const { token, result } = await submitAs(env, date, layout, puzzle);
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.equal(result.body.verified, true);
  assert.deepEqual(result.body.reward.frost, { piece: 'milk', delivery: true, granted: true, full: false });
  const delivery = env.DB.db.prepare(`SELECT contents FROM deliveries WHERE origin = 'frost:${date}'`).get();
  assert.equal(JSON.parse(delivery.contents).fv, frostRolls('milk', SEED).delivery.fv);
  // The envelope on the results: which Delivery, and opened or not, also when read again
  const { festive } = result.body.reward;
  assert.equal(festive.opened, false);
  const readFestive = async () => (await servePuzzles(() => call(env, 'GET', `/rewards?date=${date}`, { token }))).body.reward.festive;
  assert.deepEqual(await readFestive(), festive);
  env.DB.db.prepare('UPDATE deliveries SET opened = 1 WHERE id = ?').run(festive.delivery);
  assert.deepEqual(await readFestive(), { ...festive, opened: true });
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

test('the Frost Line badge: claimed on the desk by anyone who played a Daily while the event runs, once (Run FL2)', async () => {
  const badges = (env) => count(env, "SELECT COUNT(*) AS count FROM user_badges WHERE badge_id = 'frost-line'");
  const date = firstWith('cookies');
  const plain = read(date);
  const on = makeEnv(date, true);
  const idle = (await call(on, 'POST', '/signup', { body: { username: 'idleplayer', password: PASSWORD } })).body.token;
  assert.deepEqual((await call(on, 'GET', '/frost/badge', { token: idle })).body, { claimed: false, ready: false });
  const early = await call(on, 'POST', '/frost/badge', { token: idle, body: {} });
  assert.deepEqual([early.status, early.body.error], [409, 'not-earned']);
  assert.equal((await call(on, 'POST', '/frost/badge', { body: {} })).status, 401, 'signed out');
  const { token } = await submitAs(on, date, plain.par.layout, withFestivePiece(plain, true));
  assert.equal(badges(on), 0, 'a Daily alone grants nothing now');
  assert.deepEqual((await call(on, 'GET', '/frost/badge', { token })).body, { claimed: false, ready: true });
  assert.equal((await call(on, 'POST', '/frost/badge', { token, body: {} })).status, 201);
  assert.equal((await call(on, 'POST', '/frost/badge', { token, body: {} })).status, 200, 'a second claim changes nothing');
  assert.equal(badges(on), 1);
  assert.deepEqual((await call(on, 'GET', '/frost/badge', { token })).body, { claimed: true, ready: true });
  const style = on.DB.db.prepare("SELECT style, art FROM badges WHERE id = 'frost-line'").get();
  assert.deepEqual([style.style, style.art], ['pin', 'frost-line']);
  const off = makeEnv(date, false);
  const played = await submitAs(off, date, plain.par.layout, plain);
  assert.equal((await call(off, 'POST', '/frost/badge', { token: played.token, body: {} })).body.error, 'event-closed', 'switch off');
  const before = '2026-12-26';
  const ahead = makeEnv(before, true);
  const own = await submitAs(ahead, before, read(before).par.layout, read(before));
  assert.equal((await call(ahead, 'POST', '/frost/badge', { token: own.token, body: {} })).body.error, 'not-earned', 'a Daily before the event');
});

test('the Beta file counts players and ranked Dailies; the desk keeps its unwrapped items on the account', async () => {
  const date = firstWith('cookies');
  const plain = read(date);
  const env = makeEnv(date, true);
  const { token } = await submitAs(env, date, plain.par.layout, withFestivePiece(plain, true));
  assert.equal((await call(makeEnv(date, true), 'GET', '/beta', {})).body.best, null, 'no Daily yet');
  const { percent } = env.DB.db.prepare('SELECT percent FROM results').get();
  assert.ok(percent > 0);
  // A better rung never counts as a Daily
  env.DB.db.prepare("INSERT INTO ladder_results (user_id, event, rung, puzzle_id, first_points, first_percent, points, percent, flakes, layout, finished, updated) SELECT id, 'frostline', 'r01', 'r01', 1, 900, 1, 900, 0, '{}', 1, 1 FROM users").run();
  assert.deepEqual((await call(env, 'GET', '/beta', {})).body, { players: 1, dailies: 1, best: percent });
  const kept = await call(env, 'POST', '/account/settings', { token, body: { settings: { 'desk.ladder': true, 'desk.tin': true } } });
  assert.equal(kept.status, 200);
  assert.deepEqual(kept.body.user.settings, { 'desk.ladder': true, 'desk.tin': true });
  assert.equal((await call(env, 'POST', '/account/settings', { token, body: { settings: { 'desk.lamp': true } } })).status, 400, 'known items only');
});
