import test from 'node:test';
import assert from 'node:assert/strict';
import { createDraftKeeper, newerUnsent, readUnsent } from '../js/core/draftkeeper.js';

// Arcology changes are never lost to a failed save or a reload
const memory = () => {
  const map = new Map();
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) };
};
const plan = (name) => ({ pieces: [name] });
const setup = (t, answers) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const storage = memory();
  const sent = [];
  const states = [];
  const keeper = createDraftKeeper({ storage, quietMs: 1500, now: () => 100, allowed: () => true, onState: (...state) => states.push(state), send: async (given) => { sent.push(given.pieces[0]); return answers.shift() || { ok: true, data: {} }; } });
  const pass = async (ms) => { t.mock.timers.tick(ms); for (let turn = 0; turn < 8; turn++) await Promise.resolve(); };
  return { storage, sent, states, keeper, pass };
};

test('a change is kept in the browser at once and cleared when the server has it', async (t) => {
  const { storage, sent, keeper, pass } = setup(t, []);
  keeper.queue(7, plan('one'));
  assert.deepEqual(readUnsent(storage, 7).plan, plan('one'));
  assert.equal(readUnsent(storage, 8), null, 'one copy to an account');
  await pass(1500);
  assert.deepEqual(sent, ['one']);
  assert.equal(readUnsent(storage, 7), null);
  keeper.queue(7, plan('one'));
  await pass(5000);
  assert.deepEqual(sent, ['one'], 'the same plan is not sent twice');
});

test('a failed save says why, stays kept, and is tried again', async (t) => {
  const { storage, sent, states, keeper, pass } = setup(t, [{ ok: false, error: 'offline' }]);
  keeper.queue(7, plan('one'));
  await pass(1500);
  assert.deepEqual(states.at(-1), ['failed', 'offline']);
  assert.deepEqual(newerUnsent(storage, 7), plan('one'), 'a reload finds it');
  await pass(3000);
  assert.deepEqual(sent, ['one', 'one']);
  assert.deepEqual(states.at(-1), ['saved', null]);
  assert.equal(newerUnsent(storage, 7), null);
});

test('sends go one at a time, so an older plan never lands last', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sent = [];
  let land;
  const keeper = createDraftKeeper({ storage: memory(), quietMs: 10, allowed: () => true, send: (given) => new Promise((resolve) => { sent.push(given.pieces[0]); land = resolve; }) });
  const settle = async () => { for (let turn = 0; turn < 8; turn++) await Promise.resolve(); };
  keeper.queue(7, plan('one'));
  t.mock.timers.tick(10);
  keeper.queue(7, plan('two'));
  t.mock.timers.tick(1000);
  assert.deepEqual(sent, ['one']);
  land({ ok: true, data: {} });
  await settle();
  t.mock.timers.tick(10);
  assert.deepEqual(sent, ['one', 'two']);
});

test('a newer draft on the server wins over an old copy', async (t) => {
  const { storage, keeper } = setup(t, []);
  keeper.queue(7, plan('one'));
  assert.equal(newerUnsent(storage, 7, 101), null);
  assert.deepEqual(newerUnsent(storage, 7, 99), plan('one'));
});
