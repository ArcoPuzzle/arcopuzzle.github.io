import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { SANDBOX_SLOTS, SANDBOX_SAVE_BYTES } from '../../js/config.js';

const PASSWORD = 'concrete slab 9'; // shared test password
const makeEnv = () => ({ DB: createD1(), PASSWORD_PEPPER: 'local test pepper', TEST_DATE: '2027-01-02', TEST_RELEASE_UNTIL: '2026-01-01' });
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.5.0.1', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, body: await response.json() };
}
const signUp = async (env, username) => (await call(env, 'POST', '/signup', { body: { username, password: PASSWORD } })).body.token;
const buildOf = (count, more = {}) => ({ v: 1, modules: Array.from({ length: count }, (unused, id) => ({ id: id + 1, family: 'housing' })), wiring: { connections: [], cuts: [] }, stream: null, residents: [], ...more });

test('a player keeps builds in their own slots, saves over one and clears it', async () => {
  const env = makeEnv();
  const [ken, other] = [await signUp(env, 'Ken'), await signUp(env, 'Tobias')];
  assert.deepEqual((await call(env, 'GET', '/sandbox', { token: ken })).body.slots, []);
  for (const [slot, count] of [[1, 2], [SANDBOX_SLOTS, 4], [1, 3]]) assert.equal((await call(env, 'POST', '/sandbox/save', { token: ken, body: { slot, build: buildOf(count) } })).status, 200);
  const { slots } = (await call(env, 'GET', '/sandbox', { token: ken })).body;
  assert.deepEqual(slots.map(({ slot, modules }) => [slot, modules]), [[1, 3], [SANDBOX_SLOTS, 4]]);
  assert.deepEqual((await call(env, 'GET', '/sandbox/build?slot=1', { token: ken })).body.build, buildOf(3));
  assert.equal((await call(env, 'GET', '/sandbox/build?slot=1', { token: other })).status, 404, 'nobody else sees it');
  await call(env, 'POST', '/sandbox/clear', { token: other, body: { slot: 1 } });
  assert.equal((await call(env, 'GET', '/sandbox/build?slot=1', { token: ken })).status, 200, 'nor clears it');
  await call(env, 'POST', '/sandbox/clear', { token: ken, body: { slot: 1 } });
  assert.equal((await call(env, 'GET', '/sandbox/build?slot=1', { token: ken })).body.error, 'no-build');
});

test('a build the size of a whole plinth fits; a slot past the last, an empty or a huge build is refused', async () => {
  const env = makeEnv();
  const token = await signUp(env, 'Ken');
  const save = (slot, build) => call(env, 'POST', '/sandbox/save', { token, body: { slot, build } });
  assert.equal((await save(1, buildOf(400, { note: 'x'.repeat(200000) }))).status, 200);
  for (const slot of [0, SANDBOX_SLOTS + 1, 1.5, null, 'x']) assert.equal((await save(slot, buildOf(1))).body.error, 'bad-slot', String(slot));
  assert.equal((await save(1, buildOf(0))).body.error, 'bad-build');
  assert.equal((await save(1, buildOf(401))).body.error, 'too-large');
  assert.equal((await save(1, buildOf(1, { note: 'x'.repeat(SANDBOX_SAVE_BYTES) }))).body.error, 'too-large');
  assert.equal((await call(env, 'GET', '/sandbox')).status, 401);
});

test('deleting the account takes its builds along', async () => {
  const env = makeEnv();
  const token = await signUp(env, 'Ken');
  await call(env, 'POST', '/sandbox/save', { token, body: { slot: 2, build: buildOf(1) } });
  assert.equal((await call(env, 'POST', '/account/delete', { token, body: { password: PASSWORD } })).status, 200);
  assert.equal(env.DB.db.prepare('SELECT COUNT(*) AS count FROM sandbox_saves').get().count, 0);
});
