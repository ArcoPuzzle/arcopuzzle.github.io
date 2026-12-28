import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { frostOn, frostLiveToday } from '../src/index.js';
import { createD1 } from './d1shim.js';
import { makeoverOpen } from '../src/index.js';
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

const MIDNIGHT = Date.parse(`${FROST_LINE.start}T05:00:00Z`); // the start day's first instant, Eastern
const at = (time, extra) => freshEnv({ TEST_NOW: String(time), ...extra });

test('FROST_LINE auto opens the event at Eastern midnight on the start day, checked on every request', async () => {
  const told = async (time, value) => (await call(at(time, { [FROST_LINE_SETTING]: value }), '/event')).body;
  const before = await told(MIDNIGHT - 1, 'auto');
  assert.deepEqual([before.on, before.phase, before.date], [false, 'off', '2026-12-28']);
  const after = await told(MIDNIGHT, 'auto');
  assert.deepEqual([after.on, after.phase, after.date], [true, 'live', '2026-12-29']);
  assert.equal(frostOn(at(MIDNIGHT - 1, { [FROST_LINE_SETTING]: 'auto' })), false);
  assert.equal(frostLiveToday(at(MIDNIGHT, { [FROST_LINE_SETTING]: ' Auto\r\n' })), true, 'as a piped value arrives');
  assert.equal((await told(MIDNIGHT, 'off')).phase, 'off', 'off stays off');
  assert.equal((await told(MIDNIGHT, 'on')).phase, 'live');
  assert.equal((await told(Date.parse('2027-02-04T05:00:00Z'), 'auto')).phase, 'grace', 'auto ends by the dates too');
  assert.equal((await told(Date.parse('2027-02-11T05:00:00Z'), 'auto')).phase, 'ended');
});

test('MAKEOVER_BADGE auto is open until the start and closed from it', () => {
  const open = (time, value) => makeoverOpen(at(time, value === undefined ? {} : { MAKEOVER_BADGE: value }));
  assert.equal(open(MIDNIGHT - 1, 'auto'), true);
  assert.equal(open(MIDNIGHT, 'auto'), false);
  assert.equal(open(MIDNIGHT, 'auto\n'), false);
  assert.equal(open(MIDNIGHT, undefined), true, 'unset stays open');
  assert.equal(open(MIDNIGHT - 1, 'closed'), false);
});
