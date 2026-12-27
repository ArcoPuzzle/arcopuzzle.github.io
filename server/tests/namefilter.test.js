import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { newNameProblem } from '../../js/core/username.js';
import { REFUSED, ALLOWED } from '../../tests/fixtures/usernames.js';

// The Worker enforces the same username filter the browser checks (Run M14)
const TEST_DATE = '2026-12-27'; // pinned Eastern today
const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password

const makeEnv = () => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, TEST_DATE, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: 'http://127.0.0.1:1/' });

let addressCount = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.9.${Math.floor(addressCount / 250) % 250}.${++addressCount % 250}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, body: await response.json() };
}

test('sign up: the Worker refuses exactly the names the browser refuses, and lets the ordinary ones through', async () => {
  const env = makeEnv();
  for (const name of [...REFUSED, ...ALLOWED]) {
    const answer = await call(env, 'POST', '/signup', { body: { username: name, password: PASSWORD } });
    const browser = newNameProblem(name);
    if (browser) assert.deepEqual([answer.status, answer.body.error], [400, browser], name);
    else assert.equal(answer.status, 201, name);
  }
  assert.equal(newNameProblem('Sh1t_Lord'), 'blocked-username');
});

test('rename: a filtered name is refused and the old name stays', async () => {
  const env = makeEnv();
  const made = (await call(env, 'POST', '/signup', { body: { username: 'slab_fan', password: PASSWORD } })).body;
  for (const name of ['p0rn_star', 'n1gga', 'k_y_s']) {
    const answer = await call(env, 'POST', '/account/username', { token: made.token, body: { username: name } });
    assert.deepEqual([answer.status, answer.body.error], [400, 'blocked-username'], name);
  }
  const row = env.DB.db.prepare('SELECT username FROM users WHERE id = ?').get(1);
  assert.equal(row.username, 'slab_fan');
  const fine = await call(env, 'POST', '/account/username', { token: made.token, body: { username: 'Scunthorpe' } });
  assert.equal(fine.status, 200);
});

test('an existing name the filter would now refuse can still sign in', async () => {
  const env = makeEnv();
  await call(env, 'POST', '/signup', { body: { username: 'old_name', password: PASSWORD } });
  env.DB.db.prepare("UPDATE users SET username = 'sh1t_old', username_key = 'sh1t_old' WHERE id = 1").run();
  const signed = await call(env, 'POST', '/signin', { body: { username: 'sh1t_old', password: PASSWORD } });
  assert.equal(signed.status, 200);
});
