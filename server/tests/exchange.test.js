import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { FROST_LINE_SETTING, LADDER, EXCHANGE_PRICES, GIFT_TAGS, SNOW_MACHINE } from '../../js/config.js';
import { exchangeLines, lineOf } from '../../js/core/exchange.js';
import { parsePlayerId } from '../../js/core/playerid.js';

const PEPPER = 'local test pepper'; // never the production secret
const PASSWORD = 'concrete slab 9'; // shared test password
const LIVE = '2026-12-29'; // a live event day
const GRACE = '2027-02-05'; // inside the grace week
const AFTER = '2027-02-11'; // the day after the grace end

const makeEnv = (date, on = true, db = createD1()) => ({ DB: db, PASSWORD_PEPPER: PEPPER, TEST_DATE: date, TEST_RELEASE_UNTIL: '2026-01-01', ...(on ? { [FROST_LINE_SETTING]: 'on' } : {}) });

let addressCount = 0;
async function call(env, method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.9.0.${++addressCount % 250}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  return { status: response.status, body: await response.json() };
}

async function player(env, flakes = 0) {
  const name = `gifter${++addressCount}`;
  const made = (await call(env, 'POST', '/signup', { body: { username: name, password: PASSWORD } })).body;
  const id = parsePlayerId(made.user.playerId);
  if (flakes > 0) env.DB.db.prepare('INSERT INTO snowflakes (user_id, event, earned) VALUES (?, ?, ?)').run(id, LADDER.event, flakes);
  return { token: made.token, id, name, playerId: made.user.playerId };
}

const countOf = (env, sql, ...params) => Object.values(env.DB.db.prepare(sql).get(...params))[0];
const owned = (env, id) => ({
  pieces: countOf(env, 'SELECT COUNT(*) FROM owned_pieces WHERE user_id = ?', id),
  residents: countOf(env, 'SELECT COUNT(*) FROM owned_residents WHERE user_id = ?', id),
  deliveries: countOf(env, 'SELECT COUNT(*) FROM deliveries WHERE user_id = ?', id),
  earned: countOf(env, 'SELECT COALESCE(SUM(earned), 0) FROM snowflakes WHERE user_id = ?', id),
});

test('every price comes from the one config table', () => {
  const lines = exchangeLines();
  assert.equal(lineOf(SNOW_MACHINE.fv).price, EXCHANGE_PRICES.snowmachine);
  assert.equal(lineOf('workshop').price, EXCHANGE_PRICES.workshop);
  assert.equal(lineOf('tag').price, EXCHANGE_PRICES.tag);
  const doubled = exchangeLines(Object.fromEntries(Object.entries(EXCHANGE_PRICES).map(([key, value]) => [key, typeof value === 'number' ? value * 2 : Object.fromEntries(Object.entries(value).map(([rarity, price]) => [rarity, price * 2]))])));
  assert.deepEqual(doubled.map((line) => line.price), lines.map((line) => line.price * 2));
});

test('with the switch off the Exchange and sending gifts are closed and nothing is stored', async () => {
  const env = makeEnv(LIVE, false);
  const one = await player(env, 60);
  const two = await player(env);
  assert.equal((await call(env, 'GET', '/exchange', { token: one.token })).status, 403);
  const order = await call(env, 'POST', '/exchange/order', { token: one.token, body: { item: SNOW_MACHINE.fv } });
  assert.deepEqual([order.status, order.body.error], [403, 'event-closed']);
  assert.equal((await call(env, 'GET', '/gifts', { token: one.token })).status, 200, 'wrapped gifts stay readable');
  assert.equal((await call(env, 'POST', '/gifts/send', { token: one.token, body: { to: two.name, kind: 'resident' } })).status, 403);
  assert.equal(countOf(env, 'SELECT COUNT(*) FROM exchange_orders'), 0);
  assert.equal(countOf(env, 'SELECT COUNT(*) FROM gifts'), 0);
  assert.equal(countOf(env, 'SELECT spent FROM snowflakes WHERE user_id = ?', one.id), 0);
});

test('an order spends only snowflakes, checked against the balance', async () => {
  const env = makeEnv(LIVE);
  const buyer = await player(env, 50);
  const before = owned(env, buyer.id);
  const shown = await call(env, 'GET', '/exchange', { token: buyer.token });
  assert.deepEqual([shown.status, shown.body.snowflakes, shown.body.snowMachine], [200, 50, false]);
  const workshop = await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'workshop' } });
  assert.deepEqual([workshop.status, workshop.body.error], [409, 'short']);
  const machine = await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: SNOW_MACHINE.fv } });
  assert.equal(machine.status, 201);
  assert.equal(machine.body.snowflakes, 50 - EXCHANGE_PRICES.snowmachine);
  assert.equal(machine.body.piece.fv, SNOW_MACHINE.fv);
  const after = owned(env, buyer.id);
  assert.deepEqual(after, { ...before, pieces: before.pieces + 1 });
  assert.equal(countOf(env, 'SELECT spent FROM snowflakes WHERE user_id = ?', buyer.id), EXCHANGE_PRICES.snowmachine);
  const again = await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: SNOW_MACHINE.fv } });
  assert.deepEqual([again.status, again.body.error], [409, 'owned']);
  const seed = await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'seed:holly' } });
  assert.deepEqual([seed.status, seed.body.seed, seed.body.snowflakes], [201, 'holly', 50 - EXCHANGE_PRICES.snowmachine - EXCHANGE_PRICES.seed]);
  const known = await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'seed:holly' } });
  assert.deepEqual([known.status, known.body.error], [409, 'known']);
  const broke = await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'tag' } });
  assert.deepEqual([broke.status, broke.body.error], [409, 'short']);
  assert.equal(countOf(env, 'SELECT spent FROM snowflakes WHERE user_id = ?', buyer.id), EXCHANGE_PRICES.snowmachine + EXCHANGE_PRICES.seed);
  assert.equal((await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'milk' } })).body.error, 'bad-item');
});

test('a player with no snowflakes row is refused and nothing is granted', async () => {
  const env = makeEnv(LIVE);
  const buyer = await player(env);
  const before = owned(env, buyer.id);
  const order = await call(env, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'stringlights' } });
  assert.deepEqual([order.status, order.body.error], [409, 'short']);
  assert.deepEqual(owned(env, buyer.id), before);
  assert.equal(countOf(env, 'SELECT COUNT(*) FROM exchange_orders'), 0);
});

test('ordering stays open through the grace week and closes after its end', async () => {
  const db = createD1();
  const grace = makeEnv(GRACE, true, db);
  const buyer = await player(grace, 20);
  assert.equal((await call(grace, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'hearth' } })).status, 201);
  const after = makeEnv(AFTER, true, db);
  const closed = await call(after, 'POST', '/exchange/order', { token: buyer.token, body: { item: 'hearth' } });
  assert.deepEqual([closed.status, closed.body.error], [403, 'event-closed']);
  assert.equal((await call(after, 'GET', '/exchange', { token: buyer.token })).status, 403);
  assert.equal(countOf(after, 'SELECT spent FROM snowflakes WHERE user_id = ?', buyer.id), EXCHANGE_PRICES.companion.common);
});

test('gifts: three tags, never yourself, once per receiver, opened once into the Collection', async () => {
  const env = makeEnv(LIVE);
  const sender = await player(env, 20);
  const others = [await player(env), await player(env), await player(env), await player(env)];
  const read = await call(env, 'GET', '/gifts', { token: sender.token });
  assert.deepEqual([read.body.tags.total, read.body.tags.used], [GIFT_TAGS.base, 0]);
  assert.equal((await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: sender.name, kind: 'resident' } })).body.error, 'gift-self');
  assert.equal((await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: 'nobody-here', kind: 'resident' } })).body.error, 'no-player');
  assert.equal((await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: others[0].name, kind: 'sweets' } })).body.error, 'bad-kind');
  const first = await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: others[0].name, kind: 'resident' } });
  assert.deepEqual([first.status, first.body.to], [201, others[0].name]);
  assert.equal((await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: others[0].playerId, kind: 'delivery' } })).body.error, 'already-sent');
  assert.equal((await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: others[1].playerId, kind: 'delivery' } })).status, 201);
  assert.equal((await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: others[2].name, kind: 'delivery' } })).status, 201);
  const fourth = await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: others[3].name, kind: 'resident' } });
  assert.deepEqual([fourth.status, fourth.body.error], [409, 'no-tags']);
  // A bought tag sends one more
  assert.equal((await call(env, 'POST', '/exchange/order', { token: sender.token, body: { item: 'tag' } })).status, 201);
  assert.equal((await call(env, 'GET', '/gifts', { token: sender.token })).body.tags.total, GIFT_TAGS.base + 1);
  assert.equal((await call(env, 'POST', '/gifts/send', { token: sender.token, body: { to: others[3].name, kind: 'resident' } })).status, 201);
  // Another sender may still gift the same receiver
  const friend = await player(env);
  assert.equal((await call(env, 'POST', '/gifts/send', { token: friend.token, body: { to: others[0].name, kind: 'delivery' } })).status, 201);

  const box = await call(env, 'GET', '/gifts', { token: others[0].token });
  assert.equal(box.body.received.length, 2);
  assert.ok(box.body.received.every((gift) => gift.fresh && gift.opened === null && gift.result === null));
  assert.equal(box.body.received[0].from, sender.name);
  assert.equal((await call(env, 'POST', '/gifts/seen', { token: others[0].token })).status, 200);
  assert.ok((await call(env, 'GET', '/gifts', { token: others[0].token })).body.received.every((gift) => !gift.fresh));

  const before = owned(env, others[0].id);
  const resident = await call(env, 'POST', '/gifts/open', { token: others[0].token, body: { id: box.body.received[0].id } });
  assert.equal(resident.status, 200);
  assert.ok(resident.body.result.resident.festive);
  const delivery = await call(env, 'POST', '/gifts/open', { token: others[0].token, body: { id: box.body.received[1].id } });
  assert.ok(Number.isInteger(delivery.body.result.delivery));
  assert.deepEqual(owned(env, others[0].id), { ...before, residents: before.residents + 1, deliveries: before.deliveries + 1 });
  assert.equal((await call(env, 'POST', '/gifts/open', { token: others[0].token, body: { id: box.body.received[0].id } })).body.error, 'already-opened');
  // Only the receiver may open it
  assert.equal((await call(env, 'POST', '/gifts/open', { token: sender.token, body: { id: box.body.received[1].id } })).body.error, 'no-gift');
  const opened = (await call(env, 'GET', '/gifts', { token: others[0].token })).body.received;
  assert.deepEqual(opened.map((gift) => !!gift.result), [true, true]);
});

test('Santa, a Gift wrapper and a placed Post office each add a tag', async () => {
  const env = makeEnv(LIVE);
  const host = await player(env);
  const perks = JSON.stringify({ v: 1, perks: [{ id: 'giftwrapper', values: { tags: 1 } }], prefers: null });
  const insert = env.DB.db.prepare("INSERT INTO owned_residents (user_id, data, seed, rarity, source, perk, temperament, status, acquired, origin, perks) VALUES (?, ?, 1, 'rare', 'daily', NULL, 'easy', 'collection', 1, ?, ?)");
  insert.run(host.id, JSON.stringify({ name: 'Elf Ana', festive: 'elf', looks: 1 }), 'test:1', perks);
  insert.run(host.id, JSON.stringify({ name: 'Santa', festive: 'santa', looks: 2 }), 'test:2', null);
  await call(env, 'GET', '/arcology', { token: host.token });
  env.DB.db.prepare('UPDATE arcologies SET filed = ? WHERE user_id = ?').run(JSON.stringify({ pieces: [{ key: 'courier:1x2:1:5:15:0:fpostoffice', cell: [0, 0, 0], rot: 0 }], residents: {} }), host.id);
  const tags = (await call(env, 'GET', '/gifts', { token: host.token })).body.tags;
  assert.deepEqual(tags.parts, { santa: true, wrappers: 1, postOffice: true, bought: 0 });
  assert.equal(tags.total, GIFT_TAGS.base + GIFT_TAGS.santa + 1 + GIFT_TAGS.postoffice);
});

test('account delete clears orders and gifts both ways', async () => {
  const env = makeEnv(LIVE);
  const leaving = await player(env, 10);
  const staying = await player(env);
  await call(env, 'POST', '/exchange/order', { token: leaving.token, body: { item: 'stringlights' } });
  await call(env, 'POST', '/gifts/send', { token: leaving.token, body: { to: staying.name, kind: 'delivery' } });
  await call(env, 'POST', '/gifts/send', { token: staying.token, body: { to: leaving.name, kind: 'delivery' } });
  assert.equal((await call(env, 'POST', '/account/delete', { token: leaving.token, body: { password: PASSWORD } })).status, 200);
  assert.equal(countOf(env, 'SELECT COUNT(*) FROM exchange_orders'), 0);
  assert.equal(countOf(env, 'SELECT COUNT(*) FROM gifts'), 0);
});
