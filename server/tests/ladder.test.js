import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { FROST_LINE, FROST_LINE_SETTING, LADDER } from '../../js/config.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';
import { ladderOrder, opensOn, isSpecialRung, rungPath, indexPath, rungFlakes } from '../../js/core/ladder.js';
import { ladderKey, ladderRolls, seedRoll } from '../../js/core/ladderrewards.js';
import { rungSpecials } from '../src/ladder.js';
import { offerRecords } from '../src/owned.js';
import { parsePlayerId } from '../../js/core/playerid.js';

const PUZZLES = new URL('../../puzzles/', import.meta.url); // the files the Worker fetches
const BASE = 'http://127.0.0.1:1/'; // stands in for the site's puzzles folder
const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password
const SEED = 4242; // stored reward seed for these tests
const DAY3 = '2026-12-31'; // three rungs open

const ids = JSON.parse(readFileSync(new URL(indexPath(), PUZZLES), 'utf8')).rungs.map((rung) => rung.id);
const readRung = (id) => parsePuzzle(readFileSync(new URL(rungPath(id), PUZZLES), 'utf8'));
const makeEnv = (date, on, extra = {}) => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, TEST_DATE: date, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: BASE, TEST_REWARD_SEED: String(SEED), ...(on ? { [FROST_LINE_SETTING]: 'on' } : {}), ...extra });

let addressCount = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.8.0.${++addressCount % 250}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, body: await response.json() };
}

// Site files by their path under puzzles/
async function serveFiles(work) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    try {
      return new Response(readFileSync(new URL(String(url).slice(BASE.length), PUZZLES), 'utf8'), { status: 200 });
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

async function player(env) {
  const made = (await call(env, 'POST', '/signup', { body: { username: `ladder${++addressCount}`, password: PASSWORD } })).body;
  return { token: made.token, id: parsePlayerId(made.user.playerId) };
}

// A rung submit as the browser makes it: the par layout with its own score
function entryFor(id, layout = null) {
  const puzzle = readRung(id);
  const used = layout || puzzle.par.layout;
  const own = scorePuzzleLayout(puzzle, used);
  return { rung: id, layout: used, points: own.score.points, percent: percentOf(own.score.points, puzzle.par.points), happiness: Object.fromEntries(puzzle.residents.map((resident) => [resident.id, 5])) };
}

const count = (env, sql, ...values) => env.DB.db.prepare(sql).get(...values).count;

test('with the switch off the Ladder is closed and nothing is stored', async () => {
  const env = makeEnv(DAY3, false);
  const { token, id } = await player(env);
  const read = await serveFiles(() => call(env, 'GET', '/ladder', { token }));
  assert.equal(read.status, 403);
  assert.equal(read.body.error, 'event-closed');
  const order = ladderOrder(id, ids);
  const sent = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: entryFor(order[0]) }));
  assert.equal(sent.status, 403);
  assert.equal(count(env, 'SELECT COUNT(*) AS count FROM ladder_results'), 0);
  assert.equal(count(env, 'SELECT COUNT(*) AS count FROM snowflakes'), 0);
});

test('the clipboard: the account\'s own order, one open rung, the rest waiting or locked by date', async () => {
  const env = makeEnv(DAY3, true);
  const { token, id } = await player(env);
  const read = await serveFiles(() => call(env, 'GET', '/ladder', { token }));
  assert.equal(read.status, 200, JSON.stringify(read.body));
  assert.deepEqual(read.body.states.slice(0, 3).map((entry) => entry.id), ladderOrder(id, ids).slice(0, 3));
  assert.ok(read.body.states.slice(0, 3).every((entry) => entry.weather));
  assert.ok(read.body.states.slice(3).every((entry) => entry.id === null && entry.weather === null), 'later rungs are not given away');
  assert.equal(read.body.order, undefined);
  assert.deepEqual(read.body.states.slice(0, 5).map((entry) => entry.state), ['open', 'waiting', 'waiting', 'locked', 'locked']);
  assert.equal(read.body.states[3].opens, '2027-01-01');
  assert.equal(read.body.snowflakes, 0);
  assert.equal(read.body.states.length, 37);
});

test('a rung says whether its seed was already known, and a failed cross does not count', async () => {
  const seed = Array.from({ length: 500 }, (unused, index) => index + 1).find((value) => seedRoll(value, 100).won);
  const { crop } = seedRoll(seed, 100);
  for (const [found, expected] of [[undefined, false], [null, false], [5, true]]) {
    const env = makeEnv(DAY3, true, { TEST_REWARD_SEED: String(seed) });
    const { token, id } = await player(env);
    if (found !== undefined) env.DB.db.prepare('INSERT INTO crop_discoveries (user_id, crop, found_at, tries, last_try) VALUES (?, ?, ?, 1, 1)').run(id, crop, found);
    const sent = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: entryFor(ladderOrder(id, ids)[0]) }));
    assert.equal(sent.status, 201, JSON.stringify(sent.body));
    assert.equal(sent.body.seed, crop);
    assert.equal(sent.body.seedKnown, expected);
  }
});

test('a rung out of order is refused; the open one rewards once, pays snowflakes and opens the next', async () => {
  const env = makeEnv(DAY3, true);
  const { token, id } = await player(env);
  const order = ladderOrder(id, ids);
  const early = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: entryFor(order[1]) }));
  assert.equal(early.status, 403);
  assert.equal(early.body.error, 'rung-locked');
  const entry = entryFor(order[0]);
  const first = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: entry }));
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal(first.body.first, true);
  assert.equal(first.body.percent, entry.percent);
  assert.equal(first.body.flakes, rungFlakes(readRung(order[0]), entry.points));
  assert.ok(first.body.flakes >= 1, 'par pays at least one');
  assert.equal(first.body.reward.date, ladderKey(LADDER.event, order[0]));
  assert.equal(count(env, 'SELECT COUNT(*) AS count FROM daily_rewards WHERE puzzle_date = ?', ladderKey(LADDER.event, order[0])), 1);
  const after = await serveFiles(() => call(env, 'GET', '/ladder', { token }));
  assert.deepEqual(after.body.states.slice(0, 3).map((state) => state.state), ['done', 'open', 'waiting']);
  assert.equal(after.body.snowflakes, first.body.flakes);
  // A replay keeps the best score; no second reward, no more snowflakes
  const again = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: entry }));
  assert.equal(again.status, 200, JSON.stringify(again.body));
  assert.equal(again.body.first, false);
  assert.equal(again.body.reward, undefined);
  assert.equal(count(env, 'SELECT COUNT(*) AS count FROM daily_rewards WHERE puzzle_date = ?', ladderKey(LADDER.event, order[0])), 1);
  assert.equal(env.DB.db.prepare('SELECT earned FROM snowflakes WHERE user_id = ?').get(id).earned, first.body.flakes);
  // The rung's application is picked by its key; its origin is the rung
  const choice = first.body.reward.choices[0];
  if (choice) {
    const picked = await serveFiles(() => call(env, 'POST', '/rewards/pick', { token, body: { date: ladderKey(LADDER.event, order[0]), choice } }));
    assert.equal(picked.status, 201, JSON.stringify(picked.body));
    const row = env.DB.db.prepare('SELECT origin, data FROM owned_residents WHERE user_id = ?').get(id);
    assert.equal(row.origin, ladderKey(LADDER.event, order[0]));
    assert.ok(!JSON.parse(row.data).wants.some((want) => want.wx), 'weather traits stay on the rung');
  }
  // The newest Daily reward never turns into a rung's
  const newest = await call(env, 'GET', '/rewards', { token });
  assert.equal(newest.body.reward, null);
});

test('a score that disagrees with the Worker is refused; the Worker\'s own score is stored', async () => {
  const env = makeEnv(DAY3, true);
  const { token, id } = await player(env);
  const order = ladderOrder(id, ids);
  const entry = entryFor(order[0]);
  const wrong = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: { ...entry, points: entry.points + 5, percent: percentOf(entry.points + 5, readRung(order[0]).par.points) } }));
  assert.equal(wrong.status, 201);
  assert.equal(wrong.body.points, entry.points, 'stored as the Worker scores it');
});

test('during the grace week the Ladder stays open, and after it closes to a read-only list of finished rungs', async () => {
  const grace = makeEnv('2027-02-05', true);
  const { token } = await player(grace);
  assert.equal((await serveFiles(() => call(grace, 'GET', '/ladder', { token }))).status, 200);
  const over = makeEnv('2027-02-11', true);
  const late = await player(over);
  const order = ladderOrder(late.id, ids);
  over.DB.db.prepare('INSERT INTO ladder_results (user_id, event, rung, puzzle_id, first_points, first_percent, points, percent, flakes, layout, finished, updated) VALUES (?, ?, ?, ?, 120, 110, 120, 110, 1, ?, ?, ?)').run(late.id, LADDER.event, order[0], order[0], '{}', Date.parse('2027-01-02'), Date.parse('2027-01-02'));
  const ended = await serveFiles(() => call(over, 'GET', '/ladder', { token: late.token }));
  assert.equal(ended.status, 200);
  assert.equal(ended.body.closed, true);
  assert.deepEqual(ended.body.states.map((entry) => [entry.id, entry.state, entry.result.points]), [[order[0], 'done', 120]], 'only finished rungs, with their scores');
  const submit = await serveFiles(() => call(over, 'POST', '/ladder/submit', { token: late.token, body: entryFor(order[1]) }));
  assert.equal(submit.status, 403, 'nothing can be climbed after the grace week');
  assert.ok(FROST_LINE.grace < '2027-02-11');
});

test('after the event, /event says whether the signed-in player took part', async () => {
  const over = makeEnv('2027-02-11', true);
  const climber = await player(over);
  const idle = await player(over);
  over.DB.db.prepare('INSERT INTO ladder_results (user_id, event, rung, puzzle_id, first_points, first_percent, points, percent, flakes, layout, finished, updated) VALUES (?, ?, ?, ?, 120, 110, 120, 110, 1, ?, ?, ?)').run(climber.id, LADDER.event, 'r01', 'r01', '{}', Date.parse('2027-01-02'), Date.parse('2027-01-02'));
  const took = await call(over, 'GET', '/event', { token: climber.token });
  assert.deepEqual([took.body.phase, took.body.tookPart], ['ended', true]);
  assert.equal((await call(over, 'GET', '/event', { token: idle.token })).body.tookPart, undefined);
  assert.equal((await call(over, 'GET', '/event', {})).body.tookPart, undefined, 'signed out');
  const live = makeEnv('2027-01-10', true);
  assert.equal((await call(live, 'GET', '/event', {})).body.phase, 'live');
});

// A stored rung reward with a signed special module, as a submit writes it (Run E3)
function signedSpecial(env, userId, rung, fv, level) {
  for (let seed = 1; seed < 2000; seed += 1) {
    const rolls = ladderRolls({ residents: [], happiness: {}, percent: 100, seed, specials: [{ id: 'm1', fv, level }] });
    if (!rolls.specials[0].offered) continue;
    const key = ladderKey(LADDER.event, rung);
    env.DB.db.prepare('INSERT INTO daily_rewards (user_id, puzzle_date, puzzle_id, seed, percent, happiness, rolls, offers, granted, expires) VALUES (?, ?, ?, ?, 100, ?, ?, ?, ?, ?)')
      .run(userId, key, rung, seed, '{}', JSON.stringify(rolls), '{}', Date.parse('2027-01-10'), Date.parse('2027-03-01'));
    return key;
  }
  throw new Error('no seed signs the special');
}

test('a signed special module joins the Collection with its starter kit, once per rung', async () => {
  const env = makeEnv('2027-01-10', true);
  const { token, id } = await player(env);
  const key = signedSpecial(env, id, 'r52', 'workshop', 'full');
  const picked = await call(env, 'POST', '/rewards/pick', { token, body: { date: key, choice: 'special:workshop' } });
  assert.equal(picked.status, 201, JSON.stringify(picked.body));
  const pieces = env.DB.db.prepare('SELECT festive, family, fp FROM owned_pieces WHERE user_id = ? ORDER BY id').all(id);
  assert.deepEqual(pieces.map((row) => row.festive), ['workshop', 'reindeerstable']);
  const again = await call(env, 'POST', '/rewards/pick', { token, body: { date: key, choice: 'special:workshop' } });
  assert.equal(again.status, 409);
  assert.equal(count(env, 'SELECT COUNT(*) AS count FROM owned_pieces WHERE user_id = ?', id), 2);
  // A seed packet kit makes its crop known
  const seedKey = signedSpecial(env, id, 'r45', 'candycane', 'running');
  const seeded = await call(env, 'POST', '/rewards/pick', { token, body: { date: seedKey, choice: 'special:candycane' } });
  assert.equal(seeded.status, 201, JSON.stringify(seeded.body));
  assert.equal(seeded.body.kit.seed, 'candycane');
  assert.equal(count(env, "SELECT COUNT(*) AS count FROM crop_discoveries WHERE user_id = ? AND crop = 'candycane' AND found_at IS NOT NULL", id), 1);
  // A special that never signed cannot be picked
  const unsigned = await call(env, 'POST', '/rewards/pick', { token, body: { date: key, choice: 'special:icepalace' } });
  assert.ok(unsigned.status >= 400);
});

// A rung with one approved resident beside the approved module; older: the module was signed under the old single pick
async function bothSigned(older, first) {
  const env = makeEnv('2027-01-10', true);
  const { token, id } = await player(env);
  const puzzle = readRung('r01');
  const resident = puzzle.residents[0];
  let rolls = null;
  for (let seed = 1; seed < 4000 && !rolls; seed += 1) {
    const made = ladderRolls({ residents: [resident], happiness: {}, percent: 100, seed, specials: [{ id: 'm1', fv: 'workshop', level: 'full' }] });
    if (made.specials[0].offered && made.residents[0].offered) rolls = made;
  }
  const key = ladderKey(LADDER.event, 'r52');
  const offers = offerRecords(puzzle, rolls, puzzle.par.layout);
  env.DB.db.prepare('INSERT INTO daily_rewards (user_id, puzzle_date, puzzle_id, seed, percent, happiness, rolls, offers, granted, expires) VALUES (?, ?, ?, ?, 100, ?, ?, ?, ?, ?)')
    .run(id, key, 'r52', rolls.seed, '{}', JSON.stringify(rolls), JSON.stringify(offers), Date.parse('2027-01-10'), Date.parse('2027-03-01'));
  if (older) env.DB.db.prepare("INSERT INTO reward_picks (user_id, puzzle_date, choice, picked) VALUES (?, ?, 'special:workshop', 1)").run(id, key);
  const pick = (choice) => call(env, 'POST', '/rewards/pick', { token, body: { date: key, choice } });
  const read = async () => (await call(env, 'GET', `/rewards?date=${key}`, { token })).body.reward;
  const choices = { resident: resident.id, special: 'special:workshop' };
  for (const name of first) assert.equal((await pick(choices[name])).status, 201, name);
  const reward = await read();
  assert.deepEqual([reward.picked, reward.specialsPicked], [resident.id, ['special:workshop']]);
  for (const choice of Object.values(choices)) assert.equal((await pick(choice)).status, 409, 'each signs once');
  assert.equal(count(env, 'SELECT COUNT(*) AS count FROM owned_residents WHERE user_id = ?', id), 1);
  assert.equal(count(env, 'SELECT COUNT(*) AS count FROM owned_pieces WHERE user_id = ?', id), older ? 0 : 2);
}

test('a resident and the special module are both signed from one rung, in either order', async () => {
  await bothSigned(false, ['resident', 'special']);
  await bothSigned(false, ['special', 'resident']);
});

test('a module signed before it had its own signing leaves the resident open', () => bothSigned(true, ['resident']));

test('the Worker works out a special module\'s level from the rung\'s own scoring', () => {
  const index = JSON.parse(readFileSync(new URL(indexPath(), PUZZLES), 'utf8'));
  const entry = index.rungs.find((rung) => rung.special === 'workshop');
  const puzzle = readRung(entry.id);
  const specials = rungSpecials(puzzle, puzzle.par.layout);
  assert.deepEqual(specials.map((row) => [row.fv, row.level]), [['workshop', puzzle.special.level]]);
  assert.deepEqual(rungSpecials(readRung(ids.find((rid) => !index.rungs.find((rung) => rung.id === rid).special)), puzzle.par.layout), []);
});

test('a Special build rung is refused until 3 ordinary rungs are finished', async () => {
  const env = makeEnv(DAY3, true);
  const { token, id } = await player(env);
  const order = ladderOrder(id, ids);
  const at = order.findIndex((rung) => isSpecialRung(rung));
  assert.ok(at >= 3, 'an ordinary start');
  env.TEST_DATE = opensOn(at);
  const finish = (rung) => env.DB.db.prepare('INSERT INTO ladder_results (user_id, event, rung, puzzle_id, first_points, first_percent, points, percent, flakes, layout, finished, updated) VALUES (?, ?, ?, ?, 1, 100, 1, 100, 1, ?, 0, 0)').run(id, LADDER.event, rung, rung, '{}');
  finish(order[0]);
  finish(order[1]);
  const read = await serveFiles(() => call(env, 'GET', '/ladder', { token }));
  assert.equal(read.body.states[at].state, 'held');
  const entry = entryFor(order[at]);
  const early = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: entry }));
  assert.equal(early.status, 403);
  assert.equal(early.body.error, 'rung-locked');
  // Every rung before it done: the hold lifts and it is the next one
  for (const rung of order.slice(2, at)) finish(rung);
  const sent = await serveFiles(() => call(env, 'POST', '/ladder/submit', { token, body: entry }));
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
});
