import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePuzzle } from '../../js/core/daily.js';
import { parsePlayerId } from '../../js/core/playerid.js';
import { FROST_LINE_SETTING, FESTIVE_PERKS, LADDER, OWNED_CAPS, SANTA_VISIT } from '../../js/config.js';
import { ladderOrder, rungPath, indexPath } from '../../js/core/ladder.js';
import { ladderKey } from '../../js/core/ladderrewards.js';
import { rollVisit, visitChance, visitCounts, visitTasks, visitorOf } from '../../js/core/santavisit.js';
import { formNumber } from '../../js/core/application.js';
import { scorePuzzleLayout } from '../../js/core/puzzle.js';
import { percentOf } from '../../js/core/scoring.js';
import { santaPlan } from '../../tests/santaplan.js';
import { visitNow } from '../src/arcology.js';

const PUZZLES = new URL('../../puzzles/', import.meta.url); // files the Worker fetches
const BASE = 'http://127.0.0.1:1/'; // stands in for the site's puzzles folder
const DAY = '2027-01-02'; // the event is live
const ids = JSON.parse(readFileSync(new URL(indexPath(), PUZZLES), 'utf8')).rungs.map((rung) => rung.id);
const seedFor = (won, visit = visitChance('santa', visitCounts({}))) => Array.from({ length: 5000 }, (unused, index) => index + 1).find((seed) => rollVisit(visit, seed).won === won);

let calls = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.6.0.${++calls % 250}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => new Response(readFileSync(new URL(String(url).slice(BASE.length), PUZZLES), 'utf8'), { status: 200 });
  try {
    const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
    return { status: response.status, body: await response.json() };
  } finally {
    globalThis.fetch = real;
  }
}
async function climber(seed) {
  const env = { DB: createD1(), PASSWORD_PEPPER: 'local test pepper', TEST_DATE: DAY, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: BASE, RESCORE_SUBMITS: 'off', TEST_REWARD_SEED: String(seed), [FROST_LINE_SETTING]: 'on' };
  const made = (await call(env, 'POST', '/signup', { body: { username: `climb${++calls}`, password: 'concrete slab 9' } })).body;
  const id = parsePlayerId(made.user.playerId);
  const order = ladderOrder(id, ids);
  const finish = (step) => {
    const puzzle = parsePuzzle(readFileSync(new URL(rungPath(order[step]), PUZZLES), 'utf8'));
    const own = scorePuzzleLayout(puzzle, puzzle.par.layout);
    return call(env, 'POST', '/ladder/submit', { token: made.token, body: { rung: order[step], layout: puzzle.par.layout, points: own.score.points, percent: percentOf(own.score.points, puzzle.par.points), happiness: {} } });
  };
  return { env, token: made.token, id, order, finish };
}
const kinds = (env, id) => env.DB.db.prepare("SELECT json_extract(data, '$.festive') AS festive, status, origin FROM owned_residents WHERE user_id = ? ORDER BY id").all(id).map((row) => ({ ...row }));

test('the rows: each limit, perks by rarity with none, the Workshop by level, and the Humbug takes 1% a hate', () => {
  const perk = Object.keys(FESTIVE_PERKS)[0];
  const residents = Object.fromEntries(['common', 'rare', 'landmark', 'exotic'].flatMap((rarity, tier) => [0, 1, 2].map((index) => [`o${tier * 3 + index}`, { festive: index ? 'elf' : 'caroler', rarity, perks: { perks: [{ id: perk }] } }])));
  const plan = { pieces: [...Array.from({ length: 20 }, () => ({ key: 'light' })), { key: 'shop' }], residents: Object.fromEntries(Object.keys(residents).map((key) => [key, 1])) };
  const counts = visitCounts({ plan, residents, variants: { light: { fv: 'stringlights' }, shop: { fv: 'workshop' } }, level: 'running' });
  const santa = visitChance('santa', counts);
  assert.deepEqual(santa.rows.map((row) => row.value), [2, 10, 8, 3 * (0.5 + 0.75 + 1 + 1.5), 12]);
  assert.ok(Math.abs(santa.chance - 0.4325) < 1e-9);
  const humbug = visitChance('humbug', counts);
  assert.deepEqual(humbug.rows.slice(-2).map((row) => [row.id, row.value]), [['carolers', -4], ['stringlights', -20]]);
  assert.equal(visitChance('humbug', { ...counts, stringlights: 90 }).chance, SANTA_VISIT.base / 100, 'never under the base');
  assert.deepEqual(visitTasks(santa).map((task) => [task.id, task.done]), [['residents', true], ['modules', true], ['perks', true], ['workshop', true]]);
  assert.deepEqual([visitorOf([]), visitorOf(['santa']), visitorOf(['humbug']), visitorOf(['santa', 'humbug'])], ['santa', 'humbug', 'santa', null]);
});

test('the Worker reads the filed plan: Running gives 12%, a Workshop without power 4%', () => {
  const look = (made) => visitNow({ seed: 7, filed: JSON.stringify(made.plan), facts: null }, made.residents, made.pieces, {}, Date.now(), undefined, []);
  const shop = (visit) => visit.rows.find((row) => row.id === 'workshop');
  const made = santaPlan({ count: 6, leave: ['santa'] });
  assert.deepEqual([shop(look(made)).level, shop(look(made)).value], ['running', 12]);
  made.plan.wires = { connections: [], cuts: [] };
  assert.deepEqual([shop(look(made)).level, shop(look(made)).value], ['placed', 4]);
});

test('Santa joins at a first finish beside the one signing, once; then the Humbug is next, then nobody', async () => {
  const seed = seedFor(true);
  const { env, token, id, order, finish } = await climber(seed);
  assert.deepEqual((await call(env, 'GET', '/ladder', { token })).body.visit.kind, 'santa');
  const first = await finish(0);
  assert.equal(first.status, 201, JSON.stringify(first.body));
  const { reward } = first.body;
  assert.deepEqual([reward.visit.won, reward.visit.kind, reward.visit.chance, reward.visit.fresh], [true, 'santa', 0.02, true]);
  assert.ok(!('roll' in reward.visit) && !('resident' in reward.visit), 'the rolled number stays on the Worker');
  assert.equal(reward.picked, null);
  assert.ok(!reward.choices.includes('visit'));
  assert.deepEqual(kinds(env, id), [{ festive: 'santa', status: 'collection', origin: `visit:${ladderKey(LADDER.event, order[0])}` }]);
  // The form's header
  assert.equal(formNumber(reward, id), `TA-R01-${String(id).padStart(6, '0')}`);
  const again = (await call(env, 'GET', `/rewards?date=${ladderKey(LADDER.event, order[0])}`, { token })).body.reward;
  assert.deepEqual([again.rung, again.at, again.visit.fresh], [1, reward.at, undefined]);
  assert.equal(kinds(env, id).length, 1, 'reading it again grants nothing more');
  // A replay never rolls
  const replay = await finish(0);
  assert.deepEqual([replay.status, replay.body.reward], [200, undefined]);
  const second = await finish(1);
  assert.deepEqual([second.body.reward.visit.kind, second.body.reward.visit.won], ['humbug', true]);
  assert.equal((await finish(2)).body.reward.visit, undefined, 'both have joined');
  assert.equal((await call(env, 'GET', '/ladder', { token })).body.visit, undefined);
});

test('a missed roll keeps nothing; a Santa from elsewhere ends his visits; at a full Collection he is held', async () => {
  const missed = await climber(seedFor(false));
  assert.equal((await missed.finish(0)).body.reward.visit.won, false);
  assert.deepEqual(kinds(missed.env, missed.id), []);

  const full = await climber(seedFor(true));
  const insert = full.env.DB.db.prepare("INSERT INTO owned_residents (user_id, data, seed, rarity, source, temperament, status, acquired, origin) VALUES (?, ?, 1, 'common', 'daily', 'threshold', 'collection', 1, ?)");
  for (let index = 0; index < OWNED_CAPS.residents; index += 1) insert.run(full.id, JSON.stringify({ name: 'Filler', looks: index, wants: [], hates: [] }), `test:${index}`);
  assert.equal((await full.finish(0)).body.reward.visit.held, true);
  assert.equal((await full.finish(1)).body.reward.visit.kind, 'humbug', 'a held Santa counts as owned');

  const gifted = await climber(seedFor(true));
  gifted.env.DB.db.prepare("INSERT INTO owned_residents (user_id, data, seed, rarity, source, temperament, status, acquired, origin) VALUES (?, ?, 1, 'exotic', 'daily', 'threshold', 'collection', 1, 'gift:1')").run(gifted.id, JSON.stringify({ name: 'Santa', festive: 'santa', looks: 5, wants: [], hates: [] }));
  assert.equal((await gifted.finish(0)).body.reward.visit.kind, 'humbug');
});
