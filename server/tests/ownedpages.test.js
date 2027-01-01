import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { parsePlayerId } from '../../js/core/playerid.js';
import { rollResident } from '../../js/core/residents.js';
import { residentRecord } from '../../js/core/roster.js';
import { rollFestiveResident } from '../../js/core/festiveresidents.js';
import { rollPerks } from '../../js/core/perks.js';
import { rollLike } from '../../js/core/likes.js';
import { UNIQUE_OWNED_SQL, WRAPPERS_SQL, FORMER_PAGE_SQL } from '../src/owned.js';
import { basicById } from '../../js/core/arcology.js';
import { FROST_LINE_SETTING, OWNED_CAPS, OWNED_PAGE, PIECE_ID_BASE } from '../../js/config.js';

// The Collection in pages: a short list of everyone, full records by id, former residents a page at a time
const makeEnv = () => ({ DB: createD1(), PASSWORD_PEPPER: 'local test pepper', TEST_DATE: '2027-01-02', [FROST_LINE_SETTING]: 'on' });
let calls = 0;
async function call(env, method, path, { body, token } = {}) {
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.8.0.${++calls % 250}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, body: await response.json() };
}
async function player(env) {
  const made = (await call(env, 'POST', '/signup', { body: { username: `pages${++calls}`, password: 'concrete slab 9' } })).body;
  return { token: made.token, id: parsePlayerId(made.user.playerId) };
}
const rarities = ['common', 'rare', 'landmark'];
// Rows of one status; every fifth is festive, perks as rolled unless given
function residents(env, userId, count, status, { from = 0, perks = null, notice = null } = {}) {
  const insert = env.DB.db.prepare('INSERT INTO owned_residents (user_id, data, seed, rarity, source, perk, temperament, status, acquired, origin, perks, likes, left_at, notice_at, leaves_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  return Array.from({ length: count }, (unused, index) => {
    const at = from + index + 1;
    const festive = index % 5 === 4;
    const rolled = festive ? rollFestiveResident(at * 7919, `f${at}`, { owned: ['santa', 'humbug'] }) : rollResident(at * 104729, `r${at}`, { amenities: ['shop'], others: [], names: [], start: null });
    const rarity = festive ? rolled.rarity : rarities[index % 3];
    const record = { ...residentRecord(rolled, null), start: null, home: null, rarity, source: 'daily', collected: at };
    const text = JSON.stringify(perks || rollPerks(record.looks, rarity, null, undefined));
    return Number(insert.run(userId, JSON.stringify(record), record.looks, rarity, 'daily', 'threshold', status, at, `test:${status}:${at}`, text, rollLike(record.looks), status === 'former' ? at : null, notice, notice ? notice * 2 : null).lastInsertRowid);
  });
}
const short = (entry) => ({ id: entry.id, name: entry.record.name, looks: entry.record.looks, rarity: entry.rarity, source: entry.source, status: entry.status, acquired: entry.acquired, perks: entry.perks, likes: entry.likes, notice: entry.notice, ...Object.fromEntries(['exotic', 'event', 'festive'].filter((field) => entry.record[field] !== undefined && entry.record[field] !== null).map((field) => [field, entry.record[field]])) });

test('the short list names everyone the full list does, in the same order, with the 300 cap and a former count', async () => {
  const env = makeEnv();
  const { token, id } = await player(env);
  residents(env, id, 70, 'collection');
  residents(env, id, 10, 'arcology', { from: 70 });
  residents(env, id, 130, 'former', { from: 80 });
  const full = (await call(env, 'GET', '/owned', { token })).body;
  const list = (await call(env, 'GET', '/owned/list', { token })).body;
  assert.deepEqual(list.residents, JSON.parse(JSON.stringify(full.residents.map(short))));
  assert.deepEqual([list.residents.length, list.formerCount, list.caps.residents, list.caps.former], [80, 130, 300, undefined]);
  assert.deepEqual([list.pieces, list.deliveries, list.held], [full.pieces, full.deliveries, []]);
  // Former residents: nobody past the old cap of 100 is lost, each once, oldest first
  const seen = [];
  for (let after = 0, more = true; more; after = seen.at(-1).id) {
    const page = (await call(env, 'GET', `/owned/former?after=${after}`, { token })).body;
    assert.ok(page.former.length <= OWNED_PAGE);
    seen.push(...page.former);
    more = page.more;
  }
  assert.deepEqual(seen, full.former);
});

test('a page gives full records by id, only the account\'s own, a limited number at a time', async () => {
  const env = makeEnv();
  const { token, id } = await player(env);
  const other = await player(env);
  const mine = residents(env, id, 8, 'collection');
  const theirs = residents(env, other.id, 2, 'collection', { from: 50 });
  const full = (await call(env, 'GET', '/owned', { token })).body.residents;
  const page = await call(env, 'GET', `/owned/page?ids=${[mine[6], theirs[0], mine[1]].join(',')}`, { token });
  assert.deepEqual(page.body.residents, full.filter((entry) => [mine[1], mine[6]].includes(entry.id)));
  const tooMany = Array.from({ length: OWNED_PAGE + 1 }, (unused, index) => index + 1).join(',');
  for (const ids of ['', 'x', '1,2;3', '-1', tooMany]) assert.equal((await call(env, 'GET', `/owned/page?ids=${ids}`, { token })).status, 400, ids);
  assert.equal((await call(env, 'GET', '/owned/former?after=x', { token })).status, 400);
  for (const path of ['/owned/list', '/owned/page?ids=1', '/owned/former']) assert.equal((await call(env, 'GET', path)).status, 401, path);
});

test('the Arcology request: housed, drafted and on notice in full, everyone else in short, the plans as before', async () => {
  const env = makeEnv();
  const { token, id } = await player(env);
  const spare = residents(env, id, 12, 'collection');
  const housed = residents(env, id, 3, 'arcology', { from: 20 });
  const leaving = residents(env, id, 1, 'collection', { from: 40, notice: Date.parse('2027-01-02T00:00:00Z') });
  await call(env, 'GET', '/arcology', { token });
  const plan = (keys) => JSON.stringify({ pieces: [{ key: basicById('studio').key, cell: [0, 0, 0], rot: 0 }], residents: Object.fromEntries(keys.map((key) => [`o${key}`, PIECE_ID_BASE])) });
  env.DB.db.prepare('UPDATE arcologies SET filed = ?, draft = ? WHERE user_id = ?').run(plan(housed), plan([...housed, spare[4]]), id);
  const full = (await call(env, 'GET', '/arcology', { token })).body;
  const light = (await call(env, 'GET', '/arcology?list=short', { token })).body;
  assert.ok(Object.hasOwn(light.arcology.draft.residents, `o${spare[4]}`), 'the draft keeps its resident');
  assert.deepEqual(light.arcology, full.arcology);
  const inFull = new Set([...housed, ...leaving, spare[4]]);
  assert.deepEqual(light.residents, JSON.parse(JSON.stringify(full.residents.map((entry) => (inFull.has(entry.id) ? entry : short(entry))))));
  assert.deepEqual([light.pieces, light.crops], [full.pieces, full.crops]);
});

test('gift tags: living Gift Wrappers count once each, found through the index, never by reading everyone', async () => {
  const env = makeEnv();
  const { token, id } = await player(env);
  const wrapper = { v: 1, perks: [{ id: 'giftwrapper', values: { tags: 1 } }], prefers: null };
  const tags = async () => (await call(env, 'GET', '/gifts', { token })).body.tags.parts.wrappers;
  residents(env, id, 20, 'collection', { perks: { v: 1, perks: [], prefers: null } });
  assert.equal(await tags(), 0);
  residents(env, id, 2, 'collection', { from: 30, perks: wrapper });
  residents(env, id, 1, 'arcology', { from: 40, perks: wrapper });
  residents(env, id, 1, 'former', { from: 50, perks: wrapper });
  residents(env, id, 1, 'held', { from: 60, perks: wrapper });
  env.DB.db.prepare("UPDATE owned_residents SET status = 'former' WHERE origin = 'test:held:61'").run();
  assert.equal(await tags(), 3);
  const plan = (sql) => env.DB.db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((row) => row.detail).join(' ');
  assert.match(plan(WRAPPERS_SQL), /owned_residents_wrappers/);
  assert.match(plan(UNIQUE_OWNED_SQL), /owned_residents_festive/);
  assert.match(plan(FORMER_PAGE_SQL), /owned_residents_user \(user_id=\? AND status=\? AND rowid>\?\)/);
});

test('300 residents live in the Collection; the next one waits and moves in when there is room', async () => {
  const env = makeEnv();
  const { token, id } = await player(env);
  residents(env, id, OWNED_CAPS.residents - 1, 'collection');
  residents(env, id, 2, 'held', { from: 1000 });
  let list = (await call(env, 'GET', '/owned/list', { token })).body;
  assert.deepEqual([list.residents.length, list.held.length, list.held[0].status], [300, 1, 'held']);
  env.DB.db.prepare("UPDATE owned_residents SET status = 'former' WHERE origin = 'test:collection:1'").run();
  list = (await call(env, 'GET', '/owned/list', { token })).body;
  assert.deepEqual([list.residents.length, list.held.length, list.formerCount], [300, 0, 1]);
});
