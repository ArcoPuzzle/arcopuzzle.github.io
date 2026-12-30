import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEATHER_CARDS, LADDER, FESTIVE_RESIDENTS, SPECIAL_RUNG, RUNG_PAR_SHARE } from '../js/config.js';
import { parsePuzzle } from '../js/core/daily.js';
import { scorePuzzleLayout } from '../js/core/puzzle.js';
import { playScore } from '../js/core/puzzleplay.js';
import { weatherOf } from '../js/core/weather.js';
import { rungPath, indexPath, withoutWeather } from '../js/core/ladder.js';
import { rungCount, rungResidents } from '../js/core/rungmaker.js';
import { specialRungCount, specialOfRung, SPECIAL_CARD } from '../js/core/specialrungs.js';
import { SPECIAL_IDS } from '../js/core/festive.js';
import { rescoreRung, poolIds, parseRung } from '../server/src/ladder.js';
import { withFestivePiece } from '../js/core/festivedaily.js';

const PUZZLES = new URL('../puzzles/', import.meta.url); // the site's puzzle files
const read = (path) => readFileSync(new URL(path, PUZZLES), 'utf8');
const index = JSON.parse(read(indexPath()));
const rungs = index.rungs.map((entry) => ({ entry, puzzle: parsePuzzle(read(rungPath(entry.id))) }));
// Weather rungs (Run E2) and Special build rungs (Run E3)
const weatherRungs = rungs.filter(({ entry }) => entry.weather !== SPECIAL_CARD);
const specialRungs = rungs.filter(({ entry }) => entry.weather === SPECIAL_CARD);
// The rung with its card and the card's resident traits taken away
const withoutCard = (puzzle) => {
  const { weather, ...rest } = puzzle;
  return { ...rest, residents: rest.residents.map(withoutWeather) };
};

// Pars were set before bridge cells counted as their tower (Run S1), so par layouts score by that rule
const byParRule = (puzzle) => ({ ...puzzle, parSearch: true });

test('the pool: one rung per live day plus spares, each card the same number of times', () => {
  assert.equal(index.event, LADDER.event);
  assert.equal(index.rungs.length, rungCount() + specialRungCount());
  assert.equal(weatherRungs.length, rungCount());
  const perCard = Object.fromEntries(WEATHER_CARDS.map((card) => [card, weatherRungs.filter(({ entry }) => entry.weather === card).length]));
  assert.deepEqual(Object.values(perCard), WEATHER_CARDS.map(() => rungCount() / WEATHER_CARDS.length));
  assert.deepEqual(poolIds(read(indexPath())).ids, index.rungs.map((rung) => rung.id));
});

// Rungs no seed builds at their drawn size step down (Run FL2)
const STEPPED_DOWN = { r09: 5, r16: 7, r27: 4, r38: 4, r39: 6 };

test('every weather rung file is a puzzle under its card, with festive residents and its drawn size of 4 to 8', () => {
  for (const { entry, puzzle } of weatherRungs) {
    assert.ok(puzzle, entry.id);
    assert.equal(weatherOf(puzzle), entry.weather, entry.id);
    assert.equal(puzzle.ladder.rung, entry.id);
    assert.ok(parseRung(read(rungPath(entry.id)), entry.id), `${entry.id} reads on the Worker`);
    assert.equal(puzzle.residents.length, STEPPED_DOWN[entry.id] || rungResidents(entry.id), `${entry.id} has ${puzzle.residents.length} residents`);
    const festive = puzzle.residents.filter((resident) => resident.festive);
    assert.ok(festive.length >= 1, `${entry.id} has a festive resident`);
    assert.ok(festive.every((resident) => FESTIVE_RESIDENTS[resident.festive] && !FESTIVE_RESIDENTS[resident.festive].unique), 'never Santa on a rung');
    assert.deepEqual(withFestivePiece(puzzle, true), puzzle, 'no milk or cookies on a rung');
  }
});

test('par is the rung\'s own score under its card, the same in the browser, the par search and the Worker', () => {
  for (const { entry, puzzle } of rungs) {
    const solver = scorePuzzleLayout(byParRule(puzzle), puzzle.par.layout);
    assert.ok(solver.valid, entry.id);
    assert.equal(solver.score.points, puzzle.par.best, `${entry.id} solver's best`);
    assert.equal(puzzle.par.points, Math.round(puzzle.par.best * RUNG_PAR_SHARE), `${entry.id} par is 90% of it`);
    assert.equal(entry.par, puzzle.par.points);
    assert.equal(playScore(byParRule(puzzle), puzzle.par.layout).score.points, solver.score.points, `${entry.id} browser, par rule`);
    // Players score by today's rule, which never takes points away
    const browser = playScore(puzzle, puzzle.par.layout);
    assert.equal(browser.score.points, scorePuzzleLayout(puzzle, puzzle.par.layout).score.points, `${entry.id} browser`);
    assert.ok(browser.score.points >= solver.score.points, `${entry.id} today's rule`);
    const worker = rescoreRung(puzzle, puzzle.par.layout, { points: browser.score.points, percent: browser.score.percent });
    assert.ok(worker.valid && !worker.differs, `${entry.id} Worker`);
  }
});

test('on every weather rung the card changes the score of the best layout found without it', () => {
  for (const { entry, puzzle } of weatherRungs) {
    assert.ok(puzzle.plain && puzzle.plain.layout, `${entry.id} keeps its plain layout`);
    const plain = scorePuzzleLayout(withoutCard(byParRule(puzzle)), puzzle.plain.layout).score.points;
    assert.equal(plain, puzzle.plain.points, `${entry.id} plain points`);
    assert.notEqual(scorePuzzleLayout(byParRule(puzzle), puzzle.plain.layout).score.points, plain, `${entry.id} card changes nothing`);
  }
});

test('one Special build rung per special module, each with its piece in the tray and at most the set number of residents', () => {
  assert.deepEqual(specialRungs.map(({ entry }) => entry.special), SPECIAL_IDS);
  for (const { entry, puzzle } of specialRungs) {
    assert.equal(specialOfRung(index.rungs.indexOf(entry)), entry.special, entry.id);
    assert.equal(puzzle.special.fv, entry.special);
    assert.ok(puzzle.tray.some((item) => item.variant && item.variant.fv === entry.special), `${entry.id} offers its special`);
    assert.ok(parseRung(read(rungPath(entry.id)), entry.id), `${entry.id} reads on the Worker`);
    assert.ok(puzzle.residents.length <= SPECIAL_RUNG.residents, `${entry.id} has ${puzzle.residents.length} residents`);
    assert.deepEqual(withFestivePiece(puzzle, true), puzzle, 'no milk or cookies on a rung');
    const santa = puzzle.residents.filter((resident) => resident.festive && FESTIVE_RESIDENTS[resident.festive].unique);
    // A kind of one only visits its own module's rung, and never applies (Santa, the Humbug since Run FL1)
    const HOMES = { santa: 'workshop', humbug: 'humbugcave' };
    assert.ok(santa.every((resident) => resident.visit && entry.special === HOMES[resident.festive]), `${entry.id} Santa`);
  }
});

test('a Special build rung\'s par counts its special module\'s level', () => {
  for (const { entry, puzzle } of specialRungs) {
    const solver = scorePuzzleLayout(puzzle, puzzle.par.layout);
    const own = (solver.specials || []).find((special) => special.fv === entry.special);
    assert.ok(own, `${entry.id} par places its special`);
    assert.equal(own.level, puzzle.special.level, `${entry.id} level`);
    const counted = solver.score.contributions.filter((row) => row.kind === 'special').reduce((sum, row) => sum + row.points, 0);
    assert.equal(counted, { placed: 0, running: 10, full: 25 }[own.level], `${entry.id} special points`);
  }
});

test('rung sizes run 4 to 8, most 5 or 6, fixed by the rung id (Run FL1)', () => {
  const sizes = Array.from({ length: 400 }, (_, index) => rungResidents(`t${index}`));
  assert.ok(sizes.every((size) => size >= 4 && size <= 8));
  assert.ok(sizes.filter((size) => size === 5 || size === 6).length > sizes.length / 2, 'most are 5 or 6');
  for (const size of [4, 7, 8]) assert.ok(sizes.includes(size), `${size} turns up`);
  assert.equal(rungResidents('r3'), rungResidents('r3'));
});
