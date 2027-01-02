import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FROST_LINE, POINTS } from '../js/config.js';
import { frostDailyPiece, frostDailyShare, withFestivePiece, treatSupplied, festivePlaced, frostRolls, FROST_RESIDENT_ID } from '../js/core/festivedaily.js';
import { parsePuzzle } from '../js/core/daily.js';
import { scorePuzzleLayout, unusedTrayPieces } from '../js/core/puzzle.js';
import { DAILY_FESTIVE_IDS, TRAY_FESTIVE_IDS } from '../js/core/festive.js';
import { rewardView, rollRewards } from '../js/core/rewards.js';
import { playScore } from '../js/core/puzzleplay.js';

const PUZZLES = new URL('../puzzles/', import.meta.url);
const read = (date) => parsePuzzle(readFileSync(new URL(`${date}.json`, PUZZLES), 'utf8'));
const datesOf = (start, end) => {
  const dates = [];
  for (let time = Date.parse(`${start}T12:00:00Z`); time <= Date.parse(`${end}T12:00:00Z`); time += 86400000) dates.push(new Date(time).toISOString().slice(0, 10));
  return dates;
};
const firstWith = (fv) => datesOf(FROST_LINE.start, FROST_LINE.end).find((date) => frostDailyPiece(date) === fv);

// The par layout plus the festive piece on the first free ground cell that keeps it valid
function withPiecePlaced(puzzle) {
  const entry = puzzle.tray.find((item) => item.festive);
  for (let x = -6; x <= 6; x++) {
    for (let y = -6; y <= 6; y++) {
      const layout = { ...puzzle.par.layout, pieces: [...puzzle.par.layout.pieces, { key: entry.key, cell: [x, y, 0], rot: 0 }] };
      if (scorePuzzleLayout(puzzle, layout).valid) return layout;
    }
  }
  return null;
}

test('only Dailies inside the event offer milk or cookies, about one in three, fixed by the date', () => {
  assert.equal(frostDailyPiece('2026-12-20'), null, 'before the event');
  assert.equal(frostDailyPiece('2027-02-04'), null, 'after the last live day');
  const dates = datesOf(FROST_LINE.start, FROST_LINE.end);
  for (const date of dates) {
    const piece = frostDailyPiece(date);
    assert.ok(piece === null || DAILY_FESTIVE_IDS.includes(piece));
    assert.equal(frostDailyPiece(date), piece, 'the same every time');
  }
  const { days, offered } = frostDailyShare();
  assert.equal(days, dates.length);
  assert.ok(offered / days > 0.2 && offered / days < 0.5, `${offered} of ${days}`);
  assert.ok(firstWith('milk') && firstWith('cookies'), 'both pieces turn up');
});

test('the festive piece joins the tray only with the switch on; the Daily file itself never changes', () => {
  const date = firstWith('cookies');
  const text = readFileSync(new URL(`${date}.json`, PUZZLES), 'utf8');
  const puzzle = read(date);
  assert.equal(withFestivePiece(puzzle, false), puzzle, 'switch off: exactly as now');
  const festive = withFestivePiece(puzzle, true);
  assert.equal(festive.tray.length, puzzle.tray.length + 1);
  assert.equal(festive.tray.at(-1).festive, 'cookies');
  assert.equal(festive.tray.at(-1).count, 1);
  assert.equal(withFestivePiece(festive, true), festive, 'added once');
  assert.equal(withFestivePiece({ ...puzzle, effects: { arcology: true } }, true).tray.length, puzzle.tray.length, 'never in the Arcology or Infinite');
  assert.ok(!text.includes('"festive"'), 'the file has no festive piece');
  const quiet = read(datesOf(FROST_LINE.start, FROST_LINE.end).find((day) => !frostDailyPiece(day)));
  assert.equal(withFestivePiece(quiet, true).tray.length, quiet.tray.length, 'a Daily without a piece keeps its tray');
});

test('par includes not placing it; placing costs only its points, never counts as unused', () => {
  for (const fv of DAILY_FESTIVE_IDS) {
    const puzzle = withFestivePiece(read(firstWith(fv)), true);
    const plain = scorePuzzleLayout(puzzle, puzzle.par.layout);
    assert.equal(plain.score.points, puzzle.par.points, 'the stated par is the layout without it');
    assert.equal(unusedTrayPieces(puzzle, puzzle.par.layout), unusedTrayPieces(read(firstWith(fv)), puzzle.par.layout), 'not placing it is not an unused piece');
    const layout = withPiecePlaced(puzzle);
    assert.ok(layout, `${fv} finds a spot`);
    assert.equal(festivePlaced(puzzle, layout), fv);
    assert.equal(festivePlaced(puzzle, puzzle.par.layout), null);
    const placed = scorePuzzleLayout(puzzle, layout);
    const line = placed.score.contributions.find((item) => item.kind === 'festive');
    assert.deepEqual([line.count, line.points], [1, POINTS.festivePiece]);
    assert.equal(unusedTrayPieces(puzzle, layout), unusedTrayPieces(puzzle, puzzle.par.layout));
    assert.ok(placed.score.points <= plain.score.points, 'placing never raises the score');
  }
});

test('cookies roll a festive resident, milk a festive module Delivery, from the stored seed', () => {
  const cookies = frostRolls('cookies', 1234);
  assert.equal(cookies.resident.id, FROST_RESIDENT_ID);
  assert.ok(cookies.resident.festive);
  assert.deepEqual(frostRolls('cookies', 1234), cookies, 'the seed replays it');
  const milk = frostRolls('milk', 1234);
  assert.ok(TRAY_FESTIVE_IDS.includes(milk.delivery.fv), 'never milk or cookies themselves');
  assert.equal(frostRolls('hearth', 1234), null);
  for (let seed = 1; seed < 200; seed++) assert.notEqual(frostRolls('cookies', seed, { santaOwned: true }).resident.festive, 'santa', 'Santa comes once');
  const puzzle = read(firstWith('milk'));
  const rolls = { ...rollRewards({ residents: puzzle.residents, happiness: {}, percent: 100, seed: 5 }), frost: milk };
  const view = rewardView(rolls, { date: '2027-01-01', expires: 1, now: 0, frost: { delivery: 7 } });
  assert.deepEqual(view.frost, { piece: 'milk', delivery: true, granted: true, full: false });
  assert.ok(!JSON.stringify(view).includes(milk.delivery.fv), 'Delivery contents stay hidden');
});

test('the browser report says whether the cookies had their power', () => {
  const puzzle = withFestivePiece(read(firstWith('cookies')), true);
  assert.deepEqual(playScore(puzzle, withPiecePlaced(puzzle)).treat, { piece: 'cookies', supplied: false });
  assert.equal(playScore(puzzle, puzzle.par.layout).treat, undefined);
});

test('milk needs all its water and cookies all their power to count as supplied', () => {
  const report = (need, status) => ({ [need]: { consumers: { 4: { status } } } });
  for (const [fv, need] of [['milk', 'water'], ['cookies', 'power']]) {
    const piece = { id: 4, fv };
    assert.equal(treatSupplied(piece, report(need, 'full')), true, fv);
    assert.equal(treatSupplied(piece, report(need, 'partial')), false, fv);
    assert.equal(treatSupplied(piece, {}), false, fv);
    assert.equal(treatSupplied(piece, null), false, fv);
  }
});
