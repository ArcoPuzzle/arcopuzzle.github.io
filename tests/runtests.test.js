import test from 'node:test';
import assert from 'node:assert/strict';
import { runFiles } from '../tools/run-tests.js';

const OUT_OF_MEMORY = 134; // exit code of a process killed for memory

// A stand-in for one file's process, with its results in order
const fake = (script) => {
  const calls = [];
  return { calls, one: async (cwd, file) => { calls.push(file); return { file, tests: 3, failed: 0, text: '', ...script[file].shift() }; } };
};
const quiet = { say: () => {}, pause: 0, room: () => 2 };

test('a file whose process died runs again alone; one that keeps dying fails the run', async () => {
  const back = fake({ a: [{ code: 0 }], b: [{ code: OUT_OF_MEMORY, tests: 0 }, { code: 0 }] });
  assert.equal(await runFiles('.', ['a', 'b'], { ...quiet, one: back.one }), true);
  assert.deepEqual(back.calls, ['a', 'b', 'b']);
  const always = fake({ b: [{ code: OUT_OF_MEMORY }, { code: OUT_OF_MEMORY }, { code: OUT_OF_MEMORY }] });
  assert.equal(await runFiles('.', ['b'], { ...quiet, one: always.one }), false);
  assert.equal(always.calls.length, 3);
});

test('a failed check is never run again', async () => {
  for (const result of [{ code: 1, failed: 1 }, { code: 1, failed: 0 }, { code: OUT_OF_MEMORY, failed: 1 }]) {
    const once = fake({ a: [result] });
    assert.equal(await runFiles('.', ['a'], { ...quiet, one: once.one }), false);
    assert.equal(once.calls.length, 1);
  }
});

test('one file at a time while memory is short', async () => {
  let open = 0;
  let most = 0;
  const one = async (cwd, file) => {
    most = Math.max(most, ++open);
    await new Promise((done) => setTimeout(done, 1));
    open -= 1;
    return { file, code: 0, text: '', tests: 1, failed: 0 };
  };
  assert.equal(await runFiles('.', ['a', 'b', 'c', 'd'], { ...quiet, one, room: () => 1 }), true);
  assert.equal(most, 1);
});
