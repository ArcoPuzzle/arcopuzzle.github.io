import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleRewards } from '../js/core/ladderrewards.js';
import { applicationRows, pickState } from '../js/core/application.js';
import { COPY } from '../js/ui/copy.js';

// Puzzle screen (Run FL1): no Advanced drawer, the Frost Line tab, the results buttons and the test page's samples
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/arco.css', import.meta.url), 'utf8');

test('the puzzle panel has no Advanced drawer', () => {
  const panel = page.slice(page.indexOf('id="puzzlePanel"'), page.indexOf('id="generateDrawer"'));
  assert.doesNotMatch(panel, /puzzleAdvanced|data-copy="advanced"/);
  assert.match(panel, /id="puzzleKindSwitch"/);
});

test('the Frost Line tab sits between Puzzle and Drawing, hidden until the event opens', () => {
  const at = (text) => page.indexOf(text);
  assert.ok(at('data-mode="puzzle"') < at('id="frostTab"') && at('id="frostTab"') < at('data-mode="drawing"'));
  assert.match(page, /<button type="button" class="tab-event" id="frostTab" data-copy="tabFrost" hidden>/);
  assert.equal(COPY.tabFrost, 'Frost Line');
});

test('results: Share across the sheet, then Copy result and Show par side by side', () => {
  const row = page.slice(page.indexOf('results-actions'), page.indexOf('id="resultsStatus"'));
  const order = ['resultsShareButton', 'resultsCopy', 'resultsPar'].map((id) => row.indexOf(`id="${id}"`));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(css, /\.results-actions #resultsShareButton \{ grid-column: 1 \/ -1; \}/);
});

test('test page sample rewards: one resident to sign, a Delivery and a seed packet, marked as a sample', () => {
  const residents = [{ id: 'r1', name: 'Ada Stone', looks: 3 }, { id: 'r2', name: 'Bo Lin', looks: 4 }, { id: 'r3', name: 'Santa', looks: 5, visit: true }];
  const sample = sampleRewards({ residents, percent: 110, date: '2027-01-05', now: 0 });
  assert.equal(sample.test, true);
  assert.deepEqual(sample.residents.map((row) => row.id), ['r1', 'r2'], 'a visitor never applies');
  assert.deepEqual(pickState(sample, 0).acceptable, ['r1']);
  assert.equal(applicationRows(sample).delivery.approved, true);
  assert.ok(typeof sample.seedPacket === 'string' && sample.seedPacket);
  assert.ok(sample.residents.every((row) => row.spirit === undefined), 'no Holiday spirit outside the event');
  const festive = sampleRewards({ residents, percent: 110, date: '2027-01-05', now: 0, holiday: true });
  assert.ok([...festive.residents, festive.delivery].every((row) => row.spirit === 0.05));
  const treated = sampleRewards({ residents, percent: 110, date: '2027-01-05', now: 0, treat: 'milk' });
  assert.ok(treated.festive.piece.fv, 'the milk piece opens on the page');
  assert.ok(sampleRewards({ residents, percent: 110, date: '2027-01-05', now: 0, treat: 'cookies' }).festive.record.festive);
  const rung = sampleRewards({ residents, percent: 110, date: '2027-01-05', now: 0, rung: true });
  assert.ok(rung.residents.every((row) => row.spirit === 0.05));
  assert.equal(COPY.testRewardsNote, 'Test page: sample rewards, nothing was saved.');
});
