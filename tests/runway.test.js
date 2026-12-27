import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dailyRunway } from '../js/core/runway.js';
import { FROST_LINE, FROST_LINE_START, FROST_LINE_DAYS, SPECIAL_RUNG, DAILY_RUNWAY_LEAST } from '../js/config.js';
import { ladderLength, opensOn, softPar, flakeMarks, rungFlakes } from '../js/core/ladder.js';
import { COPY } from '../js/ui/copy.js';

const NOW = new Date('2026-12-27T17:00:00Z');

test('the runway counts generated days after today up to the first gap', async () => {
  const has = (...gaps) => async (path) => !gaps.some((gap) => path.includes(gap));
  assert.deepEqual(await dailyRunway(has('2026-12-28'), NOW), { days: 0, until: null });
  assert.deepEqual(await dailyRunway(has('2027-01-05', '2027-01-03'), NOW), { days: 6, until: '2027-01-02' });
  assert.deepEqual(await dailyRunway(has('2027-02-01'), NOW), { days: 35, until: '2027-01-31' });
  const real = await dailyRunway(async (path) => existsSync(new URL(`../${path}`, import.meta.url)), NOW);
  assert.ok(real.until >= '2027-02-28', real.until);
  const page = readFileSync(new URL('../js/ui/adminpage.js', import.meta.url), 'utf8');
  assert.match(page, /days < DAILY_RUNWAY_LEAST/);
  assert.equal(DAILY_RUNWAY_LEAST, 21);
  assert.match(COPY.admin.dailiesUntil, /\{date\}/);
});

test('every event date follows the one start date', () => {
  assert.equal(FROST_LINE.start, FROST_LINE_START);
  assert.equal(ladderLength(), FROST_LINE_DAYS.live);
  assert.equal(FROST_LINE.end, '2027-02-01');
  assert.equal(FROST_LINE.grace, '2027-02-08');
  assert.equal(opensOn(SPECIAL_RUNG.after), '2027-01-03');
});

test('a rung\'s par is 90% of the solver\'s best; snowflakes still ask for 100, 125 and 150% of the best', () => {
  const par = softPar({ layout: {}, points: 200 });
  assert.deepEqual(par, { layout: {}, points: 180, best: 200 });
  assert.equal(softPar(par), par, 'never softened twice');
  assert.deepEqual([180, 198, 199, 248, 249, 298, 299].map((points) => rungFlakes({ par }, points)), [0, 0, 1, 1, 2, 2, 3]);
  assert.deepEqual(flakeMarks(), [[111, 1], [139, 2], [167, 3]]);
});
