import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { ADMIN_PLAYER_ID, ADMIN_PAGE_SIZE, LAST_SEEN_STEP_MS } from '../src/config.js';

// Admin stats routes (Run M14): only #000-002, read only, nothing private
const TEST_DATE = '2026-12-29'; // pinned Eastern today, first Frost Line day
const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password
const ROUTES = ['/admin/overview', '/admin/players', '/admin/players?q=slab', '/admin/player?id=1', '/admin/player?id=%23000-003'];
const PRIVATE_KEYS = /salt|password|hash|token|recovery|email|session|pepper|signature|settings|layout/i;
const CPU_BUDGET_MS = 10; // free plan CPU per request
const ROUNDS = 9; // timed requests per route

const makeEnv = (extra = {}) => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, TEST_DATE, TEST_RELEASE_UNTIL: '2026-01-01', PUZZLE_BASE: 'http://127.0.0.1:1/', ...extra });

let addressCount = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.8.${Math.floor(addressCount / 250) % 250}.${++addressCount % 250}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, text: await response.text() };
}
const json = (answer) => JSON.parse(answer.text);

// Four accounts; #000-002 is the admin
async function seeded(extra) {
  const env = makeEnv(extra);
  const sessions = [];
  for (const name of ['slab_fan', 'ken_admin', 'slab_two', 'plain_tower']) sessions.push(json(await call(env, 'POST', '/signup', { body: { username: name, password: PASSWORD } })));
  const db = env.DB.db;
  const addResult = db.prepare("INSERT INTO results (user_id, puzzle_id, puzzle_date, points, percent, layout, submitted, verified, ranked) VALUES (?, ?, ?, ?, ?, '{}', ?, 0, 1)");
  addResult.run(1, 'daily-2026-12-28', '2026-12-28', 900, 90, Date.parse('2026-12-28T18:00:00Z'));
  addResult.run(1, 'daily-2026-12-29', '2026-12-29', 1100, 110, Date.parse('2026-12-29T18:00:00Z'));
  addResult.run(3, 'daily-2026-12-29', '2026-12-29', 700, 70, Date.parse('2026-12-29T18:00:00Z'));
  // Account 1 joined Dec 20 and came back the next day; account 3 joined Dec 18 and never came back
  const day = db.prepare('INSERT OR IGNORE INTO activity_days (user_id, day) VALUES (?, ?)');
  db.prepare("DELETE FROM activity_days WHERE user_id IN (1, 3)").run();
  for (const [user, date] of [[1, '2026-12-22'], [1, '2026-12-23'], [1, '2026-12-28'], [1, '2026-12-29'], [3, '2026-12-20']]) day.run(user, date);
  const resident = db.prepare("INSERT INTO owned_residents (user_id, data, seed, rarity, source, temperament, status, acquired, origin) VALUES (?, '{}', 1, ?, 'daily', 'calm', ?, 1, ?)");
  resident.run(1, 'common', 'collection', 'a');
  resident.run(1, 'rare', 'collection', 'b');
  resident.run(1, 'common', 'former', 'c');
  resident.run(3, 'exotic', 'collection', 'd');
  db.prepare("INSERT INTO owned_pieces (user_id, family, fp, rarity, seed, acquired) VALUES (1, 'slab', '1x1', 'rare', 5, 1)").run();
  db.prepare("INSERT INTO arcologies (user_id, seed, started, created, filed, facts, filed_at) VALUES (3, 1, '2026-12-22', 1, NULL, NULL, NULL)").run();
  db.prepare("INSERT INTO ladder_results (user_id, event, rung, puzzle_id, first_points, first_percent, points, percent, flakes, layout, finished, updated) VALUES (1, 'frostline', '1', 'r1', 100, 120, 100, 120, 2, '{}', 5, 5)").run();
  db.prepare("INSERT INTO snowflakes (user_id, event, earned, spent) VALUES (1, 'frostline', 7, 3)").run();
  db.prepare("INSERT INTO exchange_orders (token, user_id, event, item, price, ordered) VALUES ('o1', 1, 'frostline', 'tin', 3, 5)").run();
  db.prepare("INSERT INTO gifts (event, sender_id, receiver_id, kind, seed, sent) VALUES ('frostline', 1, 3, 'piece', 9, 5)").run();
  return { env, sessions, admin: sessions[ADMIN_PLAYER_ID - 1].token };
}

test('every admin route refuses signed-out callers and every account but #000-002', async () => {
  const { env, sessions } = await seeded();
  for (const path of ROUTES) {
    assert.equal((await call(env, 'GET', path)).status, 401, path);
    for (const [index, session] of sessions.entries()) {
      const answer = await call(env, 'GET', path, { token: session.token });
      if (index + 1 === ADMIN_PLAYER_ID) assert.equal(answer.status, 200, path);
      else assert.deepEqual([answer.status, json(answer)], [403, { error: 'not-admin' }], `${path} as #${index + 1}`);
    }
    assert.equal((await call(env, 'GET', path, { token: 'not-a-real-token' })).status, 401, path);
  }
  // Read only: no admin route takes a POST
  for (const path of ['/admin/overview', '/admin/players', '/admin/player']) assert.equal((await call(env, 'POST', path, { token: sessions[1].token, body: {} })).status, 404);
});

test('no admin answer carries a password, hash, salt, token, recovery code or email', async () => {
  const { env, sessions, admin } = await seeded({ FROST_LINE: 'on' });
  const rows = env.DB.db.prepare('SELECT salt, password_hash FROM users').all();
  const secrets = [...rows.flatMap((row) => [row.salt, row.password_hash]), ...sessions.map((session) => session.token), PEPPER, ...sessions.map((session) => session.recoveryTicket).filter(Boolean)];
  const keysOf = (value) => (value && typeof value === 'object' ? Object.entries(value).flatMap(([key, inner]) => [key, ...keysOf(inner)]) : []);
  for (const path of [...ROUTES, '/admin/player?id=2', '/admin/player?id=4']) {
    const answer = await call(env, 'GET', path, { token: admin });
    assert.equal(answer.status, 200, path);
    for (const secret of secrets) assert.ok(!answer.text.includes(secret), `${path} leaks a secret`);
    for (const key of keysOf(json(answer))) assert.ok(!PRIVATE_KEYS.test(key), `${path} has key ${key}`);
  }
});

test('overview counts accounts, activity, Dailies, returning players, rarities and the Frost Line', async () => {
  const { env, admin } = await seeded({ FROST_LINE: 'on' });
  const body = json(await call(env, 'GET', '/admin/overview', { token: admin }));
  assert.equal(body.accounts, 4);
  assert.equal(body.activeToday, 3);
  assert.equal(body.activeWeek, 3);
  assert.equal(body.dailiesPlayed, 3);
  assert.equal(body.averagePercent, 90);
  assert.deepEqual(body.returning, { nextAsked: 2, nextBack: 1, weekAsked: 2, weekBack: 1 });
  assert.deepEqual(body.residents, { common: 2, rare: 1, exotic: 1 });
  assert.equal(body.arcologiesFiled, 0);
  assert.equal(body.days.length, 30);
  assert.deepEqual(body.days[0], { day: '2026-12-29', signups: 2, active: 3, dailies: 2, average: 90 });
  assert.deepEqual(body.days[1], { day: '2026-12-28', signups: 0, active: 1, dailies: 1, average: 90 });
  assert.equal(body.days.find((entry) => entry.day === '2026-12-22').signups, 1);
  assert.deepEqual(body.frost, { event: 'frostline', rungs: 1, climbers: 1, snowflakesEarned: 7, snowflakesSpent: 3, orders: 1, gifts: 1 });
  const quiet = await seeded();
  assert.equal(json(await call(quiet.env, 'GET', '/admin/overview', { token: quiet.admin })).frost, null);
});

test('player list searches by name part or id and pages', async () => {
  const { env, admin } = await seeded();
  const all = json(await call(env, 'GET', '/admin/players', { token: admin }));
  assert.deepEqual(all.players.map((row) => row.playerId), ['#000-001', '#000-002', '#000-003', '#000-004']);
  assert.equal(all.next, null);
  assert.deepEqual(json(await call(env, 'GET', '/admin/players?q=SLAB', { token: admin })).players.map((row) => row.username), ['slab_fan', 'slab_two']);
  assert.deepEqual(json(await call(env, 'GET', '/admin/players?q=%23000-004', { token: admin })).players.map((row) => row.id), [4]);
  assert.deepEqual(json(await call(env, 'GET', '/admin/players?q=3', { token: admin })).players.map((row) => row.id), [3]);
  const db = env.DB.db;
  for (let index = 0; index < ADMIN_PAGE_SIZE; index += 1) db.prepare("INSERT INTO users (username, username_key, salt, password_hash, created) VALUES (?, ?, 's', 'h', 1)").run(`extra${index}`, `extra${index}`);
  const first = json(await call(env, 'GET', '/admin/players', { token: admin }));
  assert.equal(first.players.length, ADMIN_PAGE_SIZE);
  assert.equal(first.next, ADMIN_PAGE_SIZE);
  const second = json(await call(env, 'GET', `/admin/players?offset=${first.next}`, { token: admin }));
  assert.equal(second.players.length, 4);
  assert.equal(second.next, null);
});

test('player page shows Dailies, streak, rarities, badges and Ladder progress', async () => {
  const { env, admin } = await seeded();
  const { player } = json(await call(env, 'GET', '/admin/player?id=1', { token: admin }));
  assert.equal(player.playerId, '#000-001');
  assert.equal(player.username, 'slab_fan');
  assert.deepEqual(player.dailies.map((row) => [row.date, row.percent]), [['2026-12-29', 110], ['2026-12-28', 90]]);
  assert.deepEqual(player.residents, { common: 1, rare: 1 });
  assert.deepEqual(player.residentsGone, { common: 1 });
  assert.deepEqual(player.pieces, { rare: 1 });
  assert.equal(player.daysActive, 4);
  assert.deepEqual(player.ladder.rungs.map((row) => [row.rung, row.percent, row.flakes]), [['1', 120, 2]]);
  assert.deepEqual(player.ladder.snowflakes, { earned: 7, spent: 3 });
  assert.equal(player.arcology, null);
  const three = json(await call(env, 'GET', '/admin/player?id=3', { token: admin })).player;
  assert.deepEqual(three.arcology, { filed: false, pieces: 0, housed: 0, rent: 0, capacity: three.arcology.capacity, filedAt: null, draftSaved: null });
  assert.equal((await call(env, 'GET', '/admin/player?id=999', { token: admin })).status, 404);
  assert.equal((await call(env, 'GET', '/admin/player?id=nope', { token: admin })).status, 400);
});

test('last seen is written at sign in and at most once per step after', async () => {
  const { env, sessions } = await seeded();
  const db = env.DB.db;
  const seen = () => db.prepare('SELECT last_seen FROM users WHERE id = 1').get().last_seen;
  const first = seen();
  assert.ok(first > 0);
  db.prepare('UPDATE users SET last_seen = ? WHERE id = 1').run(first - LAST_SEEN_STEP_MS + 1000);
  await call(env, 'GET', '/me', { token: sessions[0].token });
  assert.equal(seen(), first - LAST_SEEN_STEP_MS + 1000);
  db.prepare('UPDATE users SET last_seen = ? WHERE id = 1').run(first - LAST_SEEN_STEP_MS);
  await call(env, 'GET', '/me', { token: sessions[0].token });
  assert.equal(seen(), first);
});

test('the heaviest admin request stays well inside the free plan CPU budget here', async () => {
  const { env, admin } = await seeded({ FROST_LINE: 'on' });
  const timings = {};
  for (const path of ['/admin/overview', '/admin/players', '/admin/player?id=1']) {
    await call(env, 'GET', path, { token: admin });
    // Fastest of several rounds, so other suites running at once do not count
    const rounds = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const start = performance.now();
      await call(env, 'GET', path, { token: admin });
      rounds.push(performance.now() - start);
    }
    timings[path] = Math.min(...rounds);
  }
  const heaviest = Math.max(...Object.values(timings));
  console.log(`admin ms (fastest round): ${JSON.stringify(Object.fromEntries(Object.entries(timings).map(([key, value]) => [key, Number(value.toFixed(2))])))}`);
  assert.ok(heaviest < CPU_BUDGET_MS, `heaviest ${heaviest} ms`);
});

test('a filed Arcology shows its pieces, housed residents and resident rent', async () => {
  const { capacityOf, rentOf } = await import('../../js/core/arcology.js');
  const { arcologySummary } = await import('../src/admin.js');
  const plan = { pieces: [{ key: 'a', cell: [0, 0, 0], rot: 0 }, { key: 'b', cell: [1, 0, 0], rot: 0 }], residents: { o1: 1000, o2: 1000, o9: 1001 } };
  const facts = { o1: { needs: true }, o2: { needs: false } };
  const live = [{ id: 1, rarity: 'rare', perk: null }, { id: 2, rarity: 'common', perk: null }];
  const summary = arcologySummary({ filed: JSON.stringify(plan), facts: JSON.stringify(facts), filed_at: 5, draft_saved: 6 }, live);
  // o9 has left, o2's water or power was not met, so only o1 pays
  assert.deepEqual(summary, { filed: true, pieces: 2, housed: 2, rent: rentOf('rare'), capacity: capacityOf(['rare']).total, filedAt: 5, draftSaved: 6 });
});

test('the admin page hears when the event opens, and its phase from then on', async () => {
  const { env, admin } = await seeded();
  const start = Date.parse('2026-12-29T05:00:00Z'); // Eastern midnight on the start day
  const told = async (time, value) => json(await call({ ...env, TEST_NOW: String(time), FROST_LINE: value }, 'GET', '/admin/overview', { token: admin })).event;
  assert.deepEqual(await told(start - (13 * 60 + 20) * 60000, 'auto'), { mode: 'auto', phase: 'off', opensIn: (13 * 60 + 20) * 60000 });
  assert.deepEqual(await told(start - 1, 'on'), { mode: 'on', phase: 'off', opensIn: 1 });
  assert.deepEqual(await told(start, 'auto'), { mode: 'auto', phase: 'live', opensIn: null });
  assert.deepEqual(await told(start - 1, 'off'), { mode: 'off', phase: 'off', opensIn: null });
});
