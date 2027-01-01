import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { createD1 } from './d1shim.js';
import { createCollection, makeEntry } from '../../js/core/collection.js';
import { createResidentStore, residentRecord } from '../../js/core/roster.js';
import { rollResident } from '../../js/core/residents.js';
import { createTombstones } from '../../js/core/sync.js';
import { setupSync } from '../../js/ui/sync.js';
import { SYNC_CAPS } from '../../js/config.js';

// Two devices on one account at the caps, through the real Worker and the page's own sync
const env = { DB: createD1(), PASSWORD_PEPPER: 'local test pepper', TEST_DATE: '2026-11-30' };
const memory = () => {
  const map = new Map();
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: (key) => map.delete(key) };
};
const ask = async (token, method, path, body) => {
  const response = await worker.fetch(new Request(`http://worker${path}`, { method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.0.1', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
  return { ok: response.ok, status: response.status, data: await response.json() };
};
const studio = (seed) => ({ family: 'studio', fp: '1x1', h: 1, seed, mask: 0, roof: false });
const visitor = (seed) => residentRecord(rollResident(seed, `s${seed}`, { amenities: [], others: [], names: [], start: null }), null);

// One browser: its own stores, tombstones and messages
async function device(token, user, { race = null } = {}) {
  const storage = memory();
  const told = [];
  const tombstones = createTombstones(storage);
  const collection = createCollection(storage, { removed: (key) => tombstones.add('collection', key), changed() {} });
  const residentStore = createResidentStore(storage, { removed: (record) => tombstones.add('residents', `${record.looks}:${record.name}`), changed() {} });
  // Signed in once the page is up, so no sync is running unasked
  let signedIn = null;
  const api = {
    user: () => signedIn, onChange() {},
    readSync: () => ask(token, 'GET', '/sync'),
    async writeSync(lists) {
      if (race) await race();
      return ask(token, 'POST', '/sync', lists);
    },
  };
  const sync = setupSync(api, { collection, residentStore, tombstones, onApplied() {}, onOver: (kind) => told.push(kind) });
  signedIn = user;
  await sync.run();
  return { collection, residentStore, sync, told };
}
const live = async (token, kind) => (await ask(token, 'GET', '/sync')).data[kind].filter((item) => !item.deleted).map((item) => item.id);

test('at the cap a second device still syncs: only the new item is refused, with a message, and nothing is lost', async () => {
  const made = (await ask(null, 'POST', '/signup', { username: 'two_devices', password: 'concrete slab 9' })).data;
  const first = await device(made.token, made.user);
  const second = await device(made.token, made.user);
  const now = Date.now() - 100000;
  for (let index = 0; index < SYNC_CAPS.collection; index++) first.collection.add(studio(index + 1), '', now + index);
  for (let index = 0; index < SYNC_CAPS.residents; index++) first.residentStore.add(visitor(index + 1), now + index, 'infinite');
  // The second device saved one of each before it heard of the rest
  second.collection.add(studio(9001), '', now + 5000);
  second.residentStore.add(visitor(9001), now + 5000, 'infinite');
  await first.sync.run();
  assert.equal((await live(made.token, 'collection')).length, SYNC_CAPS.collection);
  await second.sync.run();
  assert.deepEqual(second.told.sort(), ['collection', 'residents']);
  const extra = makeEntry(studio(9001), '', now).key;
  assert.ok(!(await live(made.token, 'collection')).includes(extra));
  assert.ok(second.collection.list().some((entry) => entry.key === extra), 'it stays on the device that saved it');
  assert.equal(second.collection.list().length, SYNC_CAPS.collection + 1);
  await second.sync.run();
  assert.equal(second.told.length, 2, 'told once');
  // Removing one of each there makes room in the same sync, and the deletion reaches the first device
  const gone = second.collection.list().find((entry) => entry.key !== extra).key;
  second.collection.remove(gone);
  second.residentStore.remove(second.residentStore.list()[0].looks);
  await second.sync.run();
  const after = await live(made.token, 'collection');
  assert.deepEqual([after.length, after.includes(extra), after.includes(gone)], [SYNC_CAPS.collection, true, false]);
  assert.equal((await live(made.token, 'residents')).length, SYNC_CAPS.residents);
  await first.sync.run();
  assert.ok(!first.collection.list().some((entry) => entry.key === gone) && first.collection.list().some((entry) => entry.key === extra));
});

test('a device filling the last place meanwhile: the server refuses only the new item and names it', async () => {
  const made = (await ask(null, 'POST', '/signup', { username: 'racing', password: 'concrete slab 9' })).data;
  const first = await device(made.token, made.user);
  const now = Date.now() - 100000;
  for (let index = 0; index < SYNC_CAPS.collection - 1; index++) first.collection.add(studio(index + 1), '', now + index);
  await first.sync.run();
  let raced = false;
  const second = await device(made.token, made.user, { race: async () => {
    if (raced) return;
    raced = true;
    first.collection.add(studio(7001), '', now + 4000);
    await first.sync.run();
  } });
  const gone = second.collection.list()[0].key;
  second.collection.add(studio(7002), '', now + 5000);
  const changed = second.collection.list().find((entry) => entry.key !== gone).key;
  await second.sync.run();
  const after = await live(made.token, 'collection');
  assert.deepEqual([after.length, after.includes(makeEntry(studio(7001), '', now).key), after.includes(makeEntry(studio(7002), '', now).key)], [SYNC_CAPS.collection, true, false]);
  assert.deepEqual(second.told, ['collection']);
  assert.ok(after.includes(changed) && after.includes(gone));
});
