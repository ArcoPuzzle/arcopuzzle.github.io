import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeVariant } from '../js/core/catalog.js';
import { analyze } from '../js/core/analysis.js';
import { walkingNetwork } from '../js/core/walking.js';
import { evaluateResidents } from '../js/core/residents.js';
import { scorePuzzleLayout, layoutModules } from '../js/core/puzzle.js';
import { towersOf } from '../js/core/buildings.js';
import { makeRng } from '../js/core/rng.js';

// Which building a piece belongs to follows only from what holds it up
const SHUFFLES = 12; // placement orders tried per layout
const part = (id, family, fp, x, y, z, h = 1, rot = 0) => ({ ...normalizeVariant({ family, fp, h, seed: 3, mask: 15, roof: false }), id, x, y, z, rot });
// Two towers two floors high and a 2 by 3 bridge over both; its middle row is over the gap
const TOWERS = [part(1, 'housing', '1x1', 0, 0, 0, 2), part(2, 'housing', '1x1', 2, 0, 0, 2), part(3, 'walkway', '1x3', 0, 0, 2)];
const market = (x) => part(4, 'market', '1x1', x, 0, 3);

// Buildings of every piece, each named by its lowest member so indexes do not matter
function belonging(modules) {
  const { towers, of } = towersOf(modules, analyze(modules));
  const nameOf = (index) => Math.min(...towers[index].members.filter((instance) => instance.z === 0).map((instance) => instance.id));
  return Object.fromEntries(modules.map(({ id }) => [id, of(id).map(nameOf).sort((first, second) => first - second)]));
}
function shuffled(items, seed) {
  const rng = makeRng(seed);
  const list = [...items];
  for (let index = list.length - 1; index > 0; index--) {
    const other = Math.floor(rng.next() * (index + 1));
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}
const dreamMet = (modules, dream, home) => {
  const resident = { id: 'a', name: 'Test', looks: 1, needs: [], wants: [], hates: [], dream, start: null };
  return evaluateResidents(modules, { analysis: analyze(modules), walking: walkingNetwork(modules), services: {}, lights: { sources: [], cells: [] } }, [resident], { a: home })[0].dream.met;
};
const tall = (floors) => ({ kind: 'dream', id: 'tall', floors });

test('span cells and what stands on them belong to both towers, resting cells to one', () => {
  assert.deepEqual(belonging([...TOWERS, market(1)]), { 1: [1], 2: [2], 3: [1, 2], 4: [1, 2] });
  assert.deepEqual(belonging([...TOWERS, market(0)])[4], [1]);
  assert.deepEqual(belonging([...TOWERS, market(2)])[4], [2]);
  for (const home of [1, 2]) assert.equal(dreamMet([...TOWERS, market(1)], { id: 'market' }, home), true, `home ${home}`);
  assert.equal(dreamMet([...TOWERS, market(0)], { id: 'market' }, 2), false, 'the other tower is its own building');
});

test('a home on the span has both towers, one on a resting cell only its own', () => {
  const ground = [...TOWERS, part(5, 'market', '1x1', 2, 1, 0)];
  assert.equal(dreamMet([...ground, part(6, 'housing', '1x1', 1, 0, 3)], { id: 'market' }, 6), true);
  assert.equal(dreamMet([...ground, part(6, 'housing', '1x1', 2, 0, 3)], { id: 'market' }, 6), true);
  assert.equal(dreamMet([...ground, part(6, 'housing', '1x1', 0, 0, 3)], { id: 'market' }, 6), false);
});

test('a span adds its floors to both towers', () => {
  for (const home of [1, 2]) {
    assert.equal(dreamMet(TOWERS, tall(3), home), true);
    assert.equal(dreamMet([...TOWERS, part(4, 'core', '1x1', 1, 0, 3, 2)], tall(5), home), true);
  }
  assert.equal(dreamMet([...TOWERS, part(4, 'core', '1x1', 0, 0, 3, 2)], tall(5), 2), false);
});

test('the towers stay two buildings for the bridge dream', () => {
  for (const home of [1, 2]) assert.equal(dreamMet(TOWERS, { id: 'bridge' }, home), true);
  const lone = TOWERS.filter((instance) => instance.id !== 2);
  assert.equal(dreamMet(lone, { id: 'bridge' }, 1), false);
  assert.equal(dreamMet([...lone, market(0)], { id: 'bridge' }, 1), false, 'a market on the bridge is not another building');
});

test('a second bridge on the first belongs to what holds each cell', () => {
  const modules = [...TOWERS, part(4, 'walkway', '1x3', -2, 0, 3), part(5, 'core', '1x1', -2, 0, 4)];
  assert.deepEqual(belonging(modules)[5], [1]);
});

test('membership is the same in every placement order', () => {
  const layouts = [
    [...TOWERS, market(1), part(5, 'raincatcher', '1x1', 0, 0, 3), part(6, 'housing', '1x1', 2, 0, 3)],
    [...TOWERS, part(4, 'walkway', '1x3', 1, 0, 3), part(5, 'housing', '1x1', 3, 0, 4), part(6, 'market', '1x1', 0, 1, 0)],
  ];
  for (const rung of ['r06', 'r13', 'r39']) {
    const puzzle = JSON.parse(readFileSync(new URL(`../puzzles/frostline/${rung}.json`, import.meta.url)));
    const laid = layoutModules(puzzle, puzzle.par.layout);
    layouts.push(laid.modules || laid);
  }
  for (const layout of layouts) {
    const expected = belonging(layout);
    for (let seed = 1; seed <= SHUFFLES; seed++) assert.deepEqual(belonging(shuffled(layout, seed)), expected, `order ${seed}`);
  }
});

test('moving a water catcher changes no other piece', () => {
  const layout = [part(1, 'housing', '1x1', 0, 0, 0, 2), part(2, 'housing', '1x1', 0, 1, 0, 2), part(7, 'housing', '1x1', 2, 0, 0, 2), part(8, 'housing', '1x1', 2, 1, 0, 2), part(3, 'bridge', '2x3', 0, 0, 2), part(4, 'market', '1x1', 2, 0, 3), part(5, 'housing', '1x1', 0, 0, 3)];
  const others = (modules) => { const found = belonging(modules); delete found[9]; return found; };
  const expected = others(layout);
  assert.deepEqual([expected[4], expected[5]], [[7], [1]]);
  for (const [x, y] of [[1, 0], [1, 1], [0, 1], [2, 1]]) assert.deepEqual(others([...layout, part(9, 'raincatcher', '1x1', x, y, 3)]), expected, `catcher at ${x},${y}`);
  // On one tower, against the side of another
  const pair = [part(1, 'housing', '1x1', 0, 0, 0, 3), part(2, 'housing', '1x1', 1, 1, 0, 1), part(3, 'housing', '1x1', 2, 1, 0, 3)];
  assert.deepEqual(others([...pair, part(9, 'raincatcher', '1x1', 1, 1, 1)]), others(pair));
  const gap = [part(1, 'housing', '1x1', 0, 0, 0), part(2, 'housing', '1x1', 2, 0, 0)];
  assert.deepEqual(others([...gap, part(9, 'raincatcher', '1x1', 1, 0, 0)]), others(gap), 'between two towers');
});

test('Ladder rung 6: moving only the catcher never changes whether a Caroler has the market', () => {
  const puzzle = JSON.parse(readFileSync(new URL('../puzzles/frostline/r06.json', import.meta.url)));
  // The home stands on the bridge over one tower
  const layout = (market, catcher) => ({
    pieces: [{ key: 'market:1x1:1:2072321844:15:1', cell: market, rot: 0 }],
    site: { 5: { cell: [-1, -1, 5], rot: 0 }, 11: null, 12: null, 14: { cell: catcher, rot: 0 } },
    residents: { r1: null, r2: null, r3: null, r4: 5, r5: null, r6: null },
    wires: { connections: [], cuts: [] },
  });
  const index = puzzle.residents.findIndex((resident) => resident.id === 'r4');
  const cases = [
    { market: [-1, 0, 5], catchers: [[-1, 1, 5], [-2, -1, 5], [-2, 0, 5], [-2, 1, 5]], met: true, where: 'over the gap' },
    { market: [-1, 1, 5], catchers: [[-1, 0, 5], [-2, -1, 5], [-2, 0, 5], [-2, 1, 5]], met: false, where: 'over the other tower' },
  ];
  for (const { market, catchers, met, where } of cases) for (const catcher of catchers) {
    const scored = scorePuzzleLayout(puzzle, layout(market, catcher));
    assert.equal(scored.valid, true, `${where}, catcher at ${catcher}`);
    assert.equal(scored.evaluations[index].dream.met, met, `${where}, catcher at ${catcher}`);
  }
});
