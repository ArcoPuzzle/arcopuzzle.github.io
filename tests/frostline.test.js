import test from 'node:test';
import assert from 'node:assert/strict';
import { FROST_LINE, FROST_TEST_HASH, MODULE_TEST_HASH } from '../js/config.js';
import { frostSwitch, frostMode, hoursAndMinutes, frostPhase, eventView, cleanEventState, offState, testState, frostLive, frostOpen, frostShelfShown, PHASES } from '../js/core/frostline.js';
import { cutOffApi, memoryStore } from '../js/ui/moduletest.js';

test('only the word on switches the event on', () => {
  assert.equal(frostSwitch('on'), true);
  assert.equal(frostSwitch(' ON '), true);
  for (const value of [undefined, null, '', 'off', 'yes', '1', 'true']) assert.equal(frostSwitch(value), false, String(value));
});

test('auto is off before the start day and on from it; on and off keep working', () => {
  assert.equal(frostSwitch('auto', '2026-12-28'), false);
  assert.equal(frostSwitch(' Auto\n', FROST_LINE.start), true, 'read loosely, as a piped value arrives');
  assert.equal(frostSwitch('auto', FROST_LINE.grace), true);
  assert.equal(frostSwitch('auto'), false, 'no date, no start');
  assert.equal(frostSwitch('on', '2026-12-28'), true);
  assert.equal(frostSwitch('off', FROST_LINE.start), false);
  assert.deepEqual(['on', 'AUTO', 'off', 'later', undefined].map(frostMode), ['on', 'auto', 'off', 'off', 'off']);
  assert.equal(FROST_LINE.start, '2026-12-29');
});

test('time left reads in hours and minutes, a started minute counted whole', () => {
  assert.deepEqual(hoursAndMinutes((13 * 60 + 20) * 60000), { hours: 13, minutes: 20 });
  assert.deepEqual(hoursAndMinutes(1), { hours: 0, minutes: 1 });
  assert.deepEqual(hoursAndMinutes(-5), { hours: 0, minutes: 0 });
  assert.deepEqual(hoursAndMinutes(59 * 60000 + 59001), { hours: 1, minutes: 0 });
});

test('the phase follows the switch and the dates in config', () => {
  assert.equal(frostPhase(FROST_LINE.start, false), PHASES.off, 'switch off: off on every date');
  assert.equal(frostPhase(FROST_LINE.end, false), PHASES.off);
  assert.equal(frostPhase('2026-12-01', true), PHASES.off, 'before the start');
  assert.equal(frostPhase(FROST_LINE.start, true), PHASES.live);
  assert.equal(frostPhase(FROST_LINE.end, true), PHASES.live);
  assert.equal(frostPhase(FROST_LINE.grace, true), PHASES.grace);
  assert.equal(frostPhase('2027-03-01', true), PHASES.ended, 'after the grace week the shelf stays, read only');
  assert.ok(FROST_LINE.start < FROST_LINE.end && FROST_LINE.end < FROST_LINE.grace);
});

test('a missing or odd answer reads as off; the test state is on and marked as a test', () => {
  assert.deepEqual(cleanEventState(null), offState());
  assert.deepEqual(cleanEventState({ phase: 'party' }), offState());
  assert.equal(cleanEventState(eventView(true, FROST_LINE.start)).phase, PHASES.live);
  assert.equal(frostLive(offState()), false);
  assert.equal(frostOpen(offState()), false);
  assert.equal(frostLive(testState()), true);
  assert.equal(testState().test, true);
  assert.equal(frostOpen({ phase: PHASES.grace }), true);
  assert.equal(frostLive({ phase: PHASES.grace }), false, 'grace: no new event rolls');
});

test('after the event the shelf stays on the menu only for players who took part, and nothing is open', () => {
  const ended = cleanEventState({ ...eventView(true, '2027-03-01'), tookPart: true });
  assert.deepEqual([ended.phase, ended.tookPart], [PHASES.ended, true]);
  assert.equal(frostShelfShown(ended), true);
  assert.equal(frostOpen(ended), false, 'the Ladder, Exchange and gifts stay closed');
  assert.equal(frostLive(ended), false);
  assert.equal(frostShelfShown(cleanEventState(eventView(true, '2027-03-01'))), false, 'never took part');
  assert.equal(frostShelfShown({ phase: PHASES.grace }), true);
  assert.equal(frostShelfShown(offState()), false);
});

test('the test page has its own route and sends nothing to the Worker, the event call included', async () => {
  assert.notEqual(FROST_TEST_HASH, MODULE_TEST_HASH);
  let sent = 0;
  const api = { event: async () => { sent++; return { ok: true }; }, submit: async () => { sent++; }, saveArcologyDraft: async () => { sent++; }, filePlans: async () => { sent++; }, onChange: () => {} };
  cutOffApi(api, { frost: true });
  assert.equal((await api.event()).ok, false);
  await api.submit({});
  await api.filePlans({});
  const saved = await api.saveArcologyDraft({});
  assert.equal(saved.ok, true, 'saves answer here and go nowhere');
  assert.equal(sent, 0);
  const store = memoryStore();
  store.setItem('a', 1);
  assert.equal(memoryStore().getItem('a'), null, 'a new page starts empty');
});
