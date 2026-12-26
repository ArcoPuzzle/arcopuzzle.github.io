import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEATHER_CARDS, LADDER, PUZZLE_WEEK, FESTIVE_RESIDENTS } from '../js/config.js';
import { parsePuzzle } from '../js/core/daily.js';
import { scorePuzzleLayout } from '../js/core/puzzle.js';
import { playScore } from '../js/core/puzzleplay.js';
import { weatherOf } from '../js/core/weather.js';
import { rungPath, indexPath, withoutWeather } from '../js/core/ladder.js';
import { rungCount } from '../js/core/rungmaker.js';
import { rescoreRung, poolIds, parseRung } from '../server/src/ladder.js';
import { withFestivePiece } from '../js/core/festivedaily.js';

const PUZZLES = new URL('../puzzles/', import.meta.url); // the site's puzzle files
const read = (path) => readFileSync(new URL(path, PUZZLES), 'utf8');
const index = JSON.parse(read(indexPath()));
const rungs = index.rungs.map((entry) => ({ entry, puzzle: parsePuzzle(read(rungPath(entry.id))) }));
// The rung with its card and the card's resident traits taken away
const withoutCard = (puzzle) => {
  const { weather, ...rest } = puzzle;
  return { ...rest, residents: rest.residents.map(withoutWeather) };
};

test('the pool: one rung per live day plus spares, each card the same number of times', () => {
  assert.equal(index.event, LADDER.event);
  assert.equal(index.rungs.length, rungCount());
  const perCard = Object.fromEntries(WEATHER_CARDS.map((card) => [card, index.rungs.filter((rung) => rung.weather === card).length]));
  assert.deepEqual(Object.values(perCard), WEATHER_CARDS.map(() => rungCount() / WEATHER_CARDS.length));
  assert.deepEqual(poolIds(read(indexPath())).ids, index.rungs.map((rung) => rung.id));
});

test('every rung file is a puzzle under its card, with festive residents and more residents than a Daily', () => {
  const dailyMost = Math.max(...PUZZLE_WEEK.map((row) => row.residents));
  for (const { entry, puzzle } of rungs) {
    assert.ok(puzzle, entry.id);
    assert.equal(weatherOf(puzzle), entry.weather, entry.id);
    assert.equal(puzzle.ladder.rung, entry.id);
    assert.ok(parseRung(read(rungPath(entry.id)), entry.id), `${entry.id} reads on the Worker`);
    assert.ok(puzzle.residents.length > dailyMost, `${entry.id} has ${puzzle.residents.length} residents`);
    const festive = puzzle.residents.filter((resident) => resident.festive);
    assert.ok(festive.length >= 1, `${entry.id} has a festive resident`);
    assert.ok(festive.every((resident) => FESTIVE_RESIDENTS[resident.festive] && !FESTIVE_RESIDENTS[resident.festive].unique), 'never Santa on a rung');
    assert.deepEqual(withFestivePiece(puzzle, true), puzzle, 'no milk or cookies on a rung');
  }
});

test('par is the rung\'s own score under its card, the same in the browser, the par search and the Worker', () => {
  for (const { entry, puzzle } of rungs) {
    const solver = scorePuzzleLayout(puzzle, puzzle.par.layout);
    assert.ok(solver.valid, entry.id);
    assert.equal(solver.score.points, puzzle.par.points, `${entry.id} par`);
    assert.equal(entry.par, puzzle.par.points);
    const browser = playScore(puzzle, puzzle.par.layout);
    assert.equal(browser.score.points, solver.score.points, `${entry.id} browser`);
    const worker = rescoreRung(puzzle, puzzle.par.layout, { points: browser.score.points, percent: browser.score.percent });
    assert.ok(worker.valid && !worker.differs, `${entry.id} Worker`);
  }
});

test('on every rung the card changes the score of the best layout found without it', () => {
  for (const { entry, puzzle } of rungs) {
    assert.ok(puzzle.plain && puzzle.plain.layout, `${entry.id} keeps its plain layout`);
    const plain = scorePuzzleLayout(withoutCard(puzzle), puzzle.plain.layout).score.points;
    assert.equal(plain, puzzle.plain.points, `${entry.id} plain points`);
    assert.notEqual(scorePuzzleLayout(puzzle, puzzle.plain.layout).score.points, plain, `${entry.id} card changes nothing`);
  }
});
