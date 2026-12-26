import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { frostOn, frostLiveToday } from '../src/index.js';
import { createD1 } from './d1shim.js';
import { FROST_LINE, FROST_LINE_SETTING } from '../../js/config.js';

const PEPPER = 'local test pepper'; // never the production secret
const freshEnv = (extra = {}) => ({ DB: createD1(), PASSWORD_PEPPER: PEPPER, PUZZLE_BASE: 'http://127.0.0.1:1/', ...extra });
async function call(env, path) {
  const response = await worker.fetch(new Request(`http://worker${path}`, { method: 'GET', headers: { 'CF-Connecting-IP': '10.8.0.1' } }), env);
  return { status: response.status, body: await response.json() };
}

test('the event is off unless the Worker setting says on, and only inside its dates', async () => {
  const off = freshEnv({ TEST_DATE: FROST_LINE.start });
  assert.equal(frostOn(off), false);
  assert.equal(frostLiveToday(off), false);
  const told = await call(off, '/event');
  assert.equal(told.status, 200);
  assert.deepEqual([told.body.on, told.body.phase], [false, 'off']);
  const on = freshEnv({ TEST_DATE: FROST_LINE.start, [FROST_LINE_SETTING]: 'on' });
  assert.equal(frostLiveToday(on), true);
  assert.equal((await call(on, '/event')).body.phase, 'live');
  const early = freshEnv({ TEST_DATE: '2026-12-20', [FROST_LINE_SETTING]: 'on' });
  assert.equal((await call(early, '/event')).body.phase, 'off', 'before the start date');
  const late = freshEnv({ TEST_DATE: FROST_LINE.grace, [FROST_LINE_SETTING]: 'on' });
  assert.equal((await call(late, '/event')).body.phase, 'grace');
});
