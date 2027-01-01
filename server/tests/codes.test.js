import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { FROST_LINE, FROST_LINE_SETTING, OWNED_CAPS, NEW_YEAR } from '../../js/config.js';
import { RATE_LIMITS, EXCLUSIVE_BADGES } from '../src/config.js';
import { parsePlayerId } from '../../js/core/playerid.js';
import { TRAY_FESTIVE_IDS } from '../../js/core/festive.js';
import { cleanPlan } from '../../js/core/arcology.js';
import { planOf, skinsOwed, giveSkinsSql } from '../../tools/codes.js';
import { AWARDS, grantSql, awardProblem } from '../../tools/first-landmark.js';
import { NEW_BADGES } from '../../js/ui/copy.js';
import { pieceVariant } from '../../js/core/owned.js';
import { variantKey } from '../../js/core/grid.js';
import { badgeAllowed } from '../src/stats.js';

const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password
const CODE = 'FROSTLINE26'; // the first code, from the migration
const PLAIN_REWARD = ['--reward', 'skin:frostline']; // a small reward for test codes

const makeEnv = (date = FROST_LINE.start, { on = true, seed = 7 } = {}) => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, TEST_DATE: date, TEST_REWARD_SEED: String(seed), TEST_RELEASE_UNTIL: '2026-01-01', ...(on ? { [FROST_LINE_SETTING]: 'on' } : {}) });

let count = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.8.0.${++count % 250}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, body: await response.json() };
}
async function player(env) {
  const made = (await call(env, 'POST', '/signup', { body: { username: `coder${++count}`, password: PASSWORD } })).body;
  return { token: made.token, id: parsePlayerId(made.user.playerId) };
}
const redeem = (env, who, code) => call(env, 'POST', '/codes/redeem', { token: who.token, body: { code } });
const refused = async (env, who, code) => {
  const { status, body } = await redeem(env, who, code);
  return [status, body.error];
};
const countOf = (env, sql, ...params) => Object.values(env.DB.db.prepare(sql).get(...params))[0];
const held = (env, id) => ['owned_pieces', 'owned_residents', 'owned_core_skins', 'promo_claims'].map((table) => countOf(env, `SELECT COUNT(*) FROM ${table} WHERE user_id = ?`, id));
const addCode = (env, ...args) => env.DB.db.prepare(planOf(['add', ...args]).sql).all();

test('the first code gives a festive module, a festive resident and the Core skin, once per account', async () => {
  const env = makeEnv();
  const who = await player(env);
  const { status, body } = await redeem(env, who, '  frostline 26 ');
  assert.equal(status, 200, JSON.stringify(body));
  assert.ok(TRAY_FESTIVE_IDS.includes(body.piece.fv));
  assert.equal(body.piece.from, 'promo');
  assert.equal(body.resident.source, 'promo');
  assert.equal(body.resident.record.source, 'promo');
  assert.equal(body.resident.record.event, FROST_LINE.id);
  assert.equal(body.resident.record.edition, FROST_LINE.edition);
  assert.equal(body.skin, 'frostline');
  assert.deepEqual(held(env, who.id), [1, 1, 1, 1]);
  assert.deepEqual(await refused(env, who, CODE), [409, 'code-used']);
  assert.deepEqual(held(env, who.id), [1, 1, 1, 1], 'a repeat gives nothing');
  const other = await player(env);
  assert.equal((await redeem(env, other, CODE)).status, 200, 'another account still can');
  const owned = (await call(env, 'GET', '/owned', { token: who.token })).body;
  assert.deepEqual(owned.coreSkins.map((entry) => [entry.skin, entry.from]), [['frostline', 'promo']]);
  assert.equal(owned.pieces[0].from, 'promo');
});

test('two requests at once give one reward', async () => {
  const env = makeEnv();
  const who = await player(env);
  const answers = await Promise.all([redeem(env, who, CODE), redeem(env, who, CODE)]);
  assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409]);
  assert.deepEqual(held(env, who.id), [1, 1, 1, 1]);
});

test('signed out, a wrong code and a code switched off give nothing', async () => {
  const env = makeEnv();
  assert.equal((await call(env, 'POST', '/codes/redeem', { body: { code: CODE } })).status, 401);
  const who = await player(env);
  for (const code of ['FROSTLINE27', '', "' OR 1=1 --", 26, null]) assert.deepEqual(await refused(env, who, code), [404, 'code-wrong']);
  env.DB.db.prepare(planOf(['off', CODE]).sql).all();
  assert.deepEqual(await refused(env, who, CODE), [409, 'code-ended']);
  env.DB.db.prepare(planOf(['on', CODE]).sql).all();
  assert.equal((await redeem(env, who, CODE)).status, 200);
});

test('the first code follows the event: its first to its last live day, and only with the event on', async () => {
  const dayAfter = (date, days) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
  for (const [date, on, expected] of [
    [dayAfter(FROST_LINE.start, -1), true, 'code-early'], [FROST_LINE.start, false, 'code-early'], [FROST_LINE.start, true, null],
    [FROST_LINE.end, true, null], [dayAfter(FROST_LINE.end, 1), true, 'code-ended'], [dayAfter(FROST_LINE.grace, 1), true, 'code-ended'],
  ]) {
    const env = makeEnv(date, { on });
    const { body } = await redeem(env, await player(env), CODE);
    assert.equal(body.error ?? null, expected, `${date} ${on}`);
  }
});

test('a code with its own dates opens on the first and closes after the last', async () => {
  for (const [date, expected] of [['2027-03-01', 'code-early'], ['2027-03-02', null], ['2027-03-04', null], ['2027-03-05', 'code-ended']]) {
    const env = makeEnv(date);
    addCode(env, 'SPRING-1', ...PLAIN_REWARD, '--from', '2027-03-02', '--to', '2027-03-04');
    assert.equal((await redeem(env, await player(env), 'spring-1')).body.error ?? null, expected, date);
  }
});

test('guessing is slowed per account', async () => {
  const env = makeEnv();
  const who = await player(env);
  for (let step = 0; step < RATE_LIMITS.code.count; step++) assert.deepEqual(await refused(env, who, `GUESS${step}`), [404, 'code-wrong']);
  assert.deepEqual(await refused(env, who, CODE), [429, 'code-slow']);
  assert.equal((await redeem(env, await player(env), CODE)).status, 200, 'others are not slowed');
});

test('a full Collection keeps the code unused', async () => {
  const env = makeEnv();
  const who = await player(env);
  const insert = env.DB.db.prepare("INSERT INTO owned_pieces (user_id, family, fp, rarity, seed, acquired) VALUES (?, 'studio', '1x1', 'common', 1, 1)");
  for (let step = 0; step < OWNED_CAPS.pieces; step++) insert.run(who.id);
  assert.deepEqual(await refused(env, who, CODE), [409, 'code-full']);
  assert.deepEqual(held(env, who.id), [OWNED_CAPS.pieces, 0, 0, 0]);
});

test('a plan keeps a Core skin only while the account owns it, and filing leaves the Core as it was', async () => {
  const env = makeEnv();
  const who = await player(env);
  const start = (await call(env, 'GET', '/arcology', { token: who.token })).body;
  assert.deepEqual(start.coreSkins, []);
  const plan = { pieces: [], residents: {}, wires: undefined, core: [0, 0], ports: 3, coreSkin: 'frostline' };
  const save = async (sent) => {
    const { status, body } = await call(env, 'POST', '/arcology/draft', { token: who.token, body: { plan: sent } });
    assert.equal(status, 200, JSON.stringify(body));
    return (await call(env, 'GET', '/arcology', { token: who.token })).body.arcology.draft;
  };
  assert.equal((await save(plan)).coreSkin, undefined, 'not owned yet');
  assert.equal((await redeem(env, who, CODE)).status, 200);
  assert.equal((await save(plan)).coreSkin, 'frostline');
  assert.equal((await save({ ...plan, coreSkin: 'gold' })).coreSkin, undefined, 'an unknown skin is dropped');
  assert.equal((await save({ ...plan, coreSkin: undefined })).coreSkin, undefined, 'back to Default');
  const filed = await call(env, 'POST', '/arcology/file', { token: who.token, body: { plan, facts: {} } });
  assert.equal(filed.status, 200, JSON.stringify(filed.body));
  const stored = JSON.parse(countOf(env, 'SELECT filed FROM arcologies WHERE user_id = ?', who.id));
  assert.equal(stored.coreSkin, 'frostline');
  assert.deepEqual(cleanPlan(stored).core, [0, 0]);
});

test('deleting an account takes its claims and Core skins with it', async () => {
  const env = makeEnv();
  const who = await player(env);
  await redeem(env, who, CODE);
  assert.equal((await call(env, 'POST', '/account/delete', { token: who.token, body: { password: PASSWORD } })).status, 200);
  assert.deepEqual(held(env, who.id), [0, 0, 0, 0]);
});

const NEW_YEAR_OLD = `badge:${NEW_YEAR.badge},newyear-stall,newyear-resident`; // before its skins
const NEW_YEAR_NOW = `badge:${NEW_YEAR.badge},newyear-stall,skin:newyear27,skin:newyear,newyear-resident`;
const NEW_YEAR_ADD = [NEW_YEAR.code, '--reward', NEW_YEAR_NOW, '--to', NEW_YEAR.lastDay];
const badgesOf = (env, id) => env.DB.db.prepare('SELECT badge_id FROM user_badges WHERE user_id = ? ORDER BY badge_id').all(id).map((row) => row.badge_id);

test('the New Year code gives the ticket, a New Year market stall, two stall skins and a Reveller, once, with no event needed', async () => {
  const env = makeEnv('2027-01-02', { on: false });
  const who = await player(env);
  assert.deepEqual(await refused(env, who, NEW_YEAR.code), [404, 'code-wrong'], 'not before Ken adds it');
  addCode(env, ...NEW_YEAR_ADD);
  const { status, body } = await redeem(env, who, 'hny2027');
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual([body.piece.family, body.piece.es, body.piece.from, body.piece.fv], ['market', NEW_YEAR.skin, 'promo', undefined]);
  assert.deepEqual([body.badge.id, body.badge.style, body.skin], [NEW_YEAR.badge, 'ticket', undefined]);
  const { record, perks } = body.resident;
  assert.deepEqual([record.festive, record.event, record.edition, record.source], ['reveller', NEW_YEAR.id, NEW_YEAR.edition, 'promo']);
  assert.match(record.name, /^Reveller /);
  assert.ok(perks.perks.some((perk) => perk.id === 'freshstart'));
  assert.deepEqual(badgesOf(env, who.id), [NEW_YEAR.badge]);
  assert.deepEqual(await refused(env, who, NEW_YEAR.code), [409, 'code-used']);
  assert.deepEqual(body.skins, NEW_YEAR.skins);
  assert.deepEqual(held(env, who.id), [1, 1, 2, 1]);
  assert.deepEqual(env.DB.db.prepare('SELECT family, look, festive FROM owned_pieces').all().map((row) => ({ ...row })), [{ family: 'market', look: NEW_YEAR.skin, festive: null }]);
});

test('the New Year code is open to the end of Jan 3 and no longer', async () => {
  for (const [date, expected] of [['2027-01-01', null], ['2027-01-03', null], ['2027-01-04', 'code-ended']]) {
    const env = makeEnv(date);
    addCode(env, ...NEW_YEAR_ADD);
    assert.equal((await redeem(env, await player(env), NEW_YEAR.code)).body.error ?? null, expected, date);
  }
});

test('the ticket goes only to a player who used the code', async () => {
  const env = makeEnv('2027-01-02');
  const who = await player(env);
  addCode(env, ...NEW_YEAR_ADD);
  const give = () => env.DB.db.prepare('INSERT INTO user_badges (user_id, badge_id, granted) VALUES (?, ?, 1)').run(who.id, NEW_YEAR.badge);
  assert.throws(give, /exclusive-badge/);
});

test('each First Landmark plaque goes to its own player only', async () => {
  const env = makeEnv();
  const people = [];
  for (let step = 0; step < 6; step++) people.push((await player(env)).id);
  for (const [badge, [owner]] of ['first-landmark-module', 'first-landmark-resident'].map((id) => [id, EXCLUSIVE_BADGES[id]])) {
    for (const id of people) {
      const give = () => env.DB.db.prepare(grantSql(badge, id, 5)).all();
      if (id === owner) assert.equal(give().length, 1);
      else assert.throws(give, /exclusive-badge/);
      assert.equal(badgeAllowed(badge, id), id === owner);
    }
    assert.deepEqual(env.DB.db.prepare(grantSql(badge, owner, 9)).all(), [], 'a second award changes nothing');
  }
});

test('the earliest Landmark record decides, former residents included, and the tool refuses anyone else', async () => {
  const env = makeEnv();
  const [first, second] = [await player(env), await player(env)];
  const piece = env.DB.db.prepare("INSERT INTO owned_pieces (user_id, family, fp, rarity, seed, acquired) VALUES (?, 'studio', '1x1', ?, 1, ?)");
  piece.run(first.id, 'rare', 1);
  piece.run(first.id, 'landmark', 9);
  piece.run(second.id, 'landmark', 4);
  const rows = env.DB.db.prepare(AWARDS.module.sql).all();
  assert.deepEqual(rows.map((row) => row.user_id), [second.id, first.id]);
  assert.match(awardProblem('module', rows[0], { 'first-landmark-module': [first.id] }), /not #000-002/);
  assert.equal(awardProblem('module', rows[0], { 'first-landmark-module': [second.id] }), null);
  assert.match(awardProblem('resident', undefined), /No Landmark resident/);
  assert.doesNotMatch(AWARDS.resident.sql, /status/);
});

test('the badges table says the same as the drafts the test page shows', () => {
  const rows = makeEnv().DB.db.prepare('SELECT id, name, description, art, colour, style FROM badges').all();
  for (const badge of NEW_BADGES) assert.deepEqual({ ...rows.find((row) => row.id === badge.id) }, badge);
});

test('the New Year stall stays in the Collection with its look, and its plan saves', async () => {
  const env = makeEnv('2027-01-02');
  const who = await player(env);
  addCode(env, ...NEW_YEAR_ADD);
  const { piece } = (await redeem(env, who, NEW_YEAR.code)).body;
  const { body } = await call(env, 'GET', '/arcology', { token: who.token });
  assert.deepEqual(body.pieces.map((entry) => [entry.id, entry.es]), [[piece.id, NEW_YEAR.skin]]);
  const plan = { pieces: [{ key: variantKey(pieceVariant(piece)), cell: [2, 2, 0], rot: 0 }], residents: {}, core: [0, 0], ports: 3 };
  const answer = await call(env, 'POST', '/arcology/draft', { token: who.token, body: { plan } });
  assert.equal(answer.status, 200, JSON.stringify(answer.body));
});

test('players who used the code before its skins get both, once; others get nothing', async () => {
  const env = makeEnv('2027-01-02');
  const [early, late, never] = [await player(env), await player(env), await player(env)];
  addCode(env, NEW_YEAR.code, '--reward', NEW_YEAR_OLD, '--to', NEW_YEAR.lastDay);
  assert.equal((await redeem(env, early, NEW_YEAR.code)).body.skins, undefined);
  const run = (sql) => env.DB.db.prepare(sql).all();
  const owed = () => skinsOwed(run(planOf(['skins', NEW_YEAR.code]).sql));
  assert.deepEqual(owed(), [], 'the code gives no skins yet');
  assert.equal(run(planOf(['reward', NEW_YEAR.code, '--reward', NEW_YEAR_NOW]).sql).length, 1);
  assert.equal((await redeem(env, late, NEW_YEAR.code)).status, 200);
  assert.deepEqual(owed(), NEW_YEAR.skins.map((skin) => ({ userId: early.id, skin })));
  assert.equal(run(giveSkinsSql(NEW_YEAR.code, owed())).length, 2);
  assert.deepEqual(owed(), []);
  assert.deepEqual([early, late, never].map((who) => held(env, who.id)[2]), [2, 2, 0]);
  const { body } = await call(env, 'GET', '/owned', { token: early.token });
  assert.deepEqual(body.coreSkins.map((entry) => [entry.skin, entry.from]).sort(), [['newyear', 'promo'], ['newyear27', 'promo']]);
});

test('a plan keeps a stall skin only while the account owns it', async () => {
  const env = makeEnv('2027-01-02');
  const who = await player(env);
  addCode(env, ...NEW_YEAR_ADD);
  const { piece } = (await redeem(env, who, NEW_YEAR.code)).body;
  const save = async () => {
    const plan = { pieces: [{ key: variantKey(pieceVariant(piece)), cell: [2, 2, 0], rot: 0, ek: 'newyear' }], residents: {}, core: [0, 0], ports: 3 };
    assert.equal((await call(env, 'POST', '/arcology/draft', { token: who.token, body: { plan } })).status, 200);
    return (await call(env, 'GET', '/arcology', { token: who.token })).body.arcology.draft.pieces[0].ek;
  };
  await call(env, 'GET', '/arcology', { token: who.token });
  assert.equal(await save(), 'newyear');
  env.DB.db.prepare("DELETE FROM owned_core_skins WHERE skin = 'newyear'").run();
  assert.equal(await save(), undefined);
});
