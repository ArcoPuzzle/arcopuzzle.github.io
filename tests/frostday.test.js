import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { loadFrostState, watchFrostDay, frostReady, frostState, frostDailyOn, onFrostChange } from '../js/ui/frostevent.js';
import { eventView } from '../js/core/frostline.js';

installFakeDom();
const MIDNIGHT = Date.parse('2026-12-29T05:00:00Z'); // Eastern midnight, the start day
const settle = async () => { for (let turn = 0; turn < 10; turn++) await Promise.resolve(); };

test('a page left open follows the Worker over midnight; a missed answer changes nothing', async () => {
  mock.timers.enable({ apis: ['Date'], now: MIDNIGHT - 600000 });
  let answer = () => ({ ok: true, data: eventView(false, '2026-12-28') });
  let asked = 0;
  const api = { event: async () => { asked++; return answer(); } };
  const waits = [];
  const phases = [];
  onFrostChange((state) => phases.push(state.phase));
  await loadFrostState(api);
  watchFrostDay(api, (work, ms) => waits.push({ work, ms }));
  await settle();
  assert.deepEqual(waits.map((entry) => entry.ms), [605000], 'just after midnight');
  await frostReady();
  assert.equal(asked, 1, 'the same day is not asked twice');
  // The Worker's clock is still a moment behind
  mock.timers.setTime(MIDNIGHT + 5000);
  await waits[0].work();
  assert.equal(frostState().phase, 'off');
  assert.equal(waits[1].ms, 60000, 'asked again soon');
  // A Daily loading now asks first
  answer = () => ({ ok: true, data: eventView(true, '2026-12-29') });
  assert.equal(frostDailyOn(await frostReady()), true);
  assert.equal(phases.at(-1), 'live');
  answer = () => ({ ok: false, data: {} });
  await waits[1].work();
  assert.equal(frostState().phase, 'live', 'no answer keeps the event open');
  assert.equal(waits[2].ms, MIDNIGHT + 86400000 - Date.now() + 5000, 'then the next midnight');
  mock.timers.reset();
});
