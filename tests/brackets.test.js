import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { getSolids } from './helpers.js';
import { meshStats } from '../js/core/meshtools.js';
import { CELL_MM, DELIVERY_FAMILIES, STORY_MM } from '../js/config.js';
import { basicById, arcologyPuzzle, planLayout, cleanPlan, planModules, starterPlan, skinnableBasic } from '../js/core/arcology.js';
import { BRACKET_HALF_REASON, BRACKET_LEVEL_REASON, BRACKET_WALL_REASON, carriedShape } from '../js/core/brackets.js';
import { createBuild } from '../js/core/build.js';
import { categoryOn, normalizeVariant } from '../js/core/catalog.js';
import { CATEGORIES } from '../js/core/catalog.js';
import { toBody, worldFromModules } from '../js/core/grid.js';
import { checkPlacement, validateStructure } from '../js/core/placement.js';
import { validateLayout } from '../js/core/puzzle.js';
import { sandboxPieces, sandboxTray } from '../js/core/sandboxtray.js';
import { checkStability } from '../js/core/stability.js';
import { savedLook, withLooks } from '../js/core/basiclooks.js';
import { variantKey } from '../js/core/grid.js';

// Ken, 0.5.42: the Bracket, one cell and one level of overhang, Arcology only
const RULES = { arcology: true, freeBuild: true };
const LEVEL = 'Brackets must hang off something that stands on its own.';
const at = (id, family, x, y, z, extra = {}) => ({ ...normalizeVariant({ family, fp: extra.fp || '1x1', h: extra.h || 1, seed: 5, mask: 15, roof: false }), id, x, y, z, rot: extra.rot || 0 });
const tower = (id, x, y, floors) => Array.from({ length: floors }, (unused, z) => at(id + z, 'studio', x, y, z));
const check = (modules, instance, rules = RULES) => checkPlacement(worldFromModules(modules), instance, rules);
const sound = (modules) => {
  assert.deepEqual(validateStructure(worldFromModules(modules), RULES), []);
  assert.equal(checkStability(modules.map(toBody)).status, 'pass');
};
const TOWER = tower(1, 0, 0, 3);
const BRACKET = at(20, 'bracket', 1, 0, 1);

test('a bracket on a wall carries the cell over it, and nothing floats without one', () => {
  assert.ok(check(TOWER, BRACKET).ok);
  assert.ok(check([...TOWER, BRACKET], at(21, 'studio', 1, 0, 2)).ok);
  assert.ok(!check(TOWER, at(21, 'studio', 1, 0, 2)).ok);
  sound([...TOWER, BRACKET, at(21, 'studio', 1, 0, 2)]);
});

test('a bracket needs a wall on its own side', () => {
  assert.equal(check(TOWER, { ...BRACKET, rot: 1 }).reason, BRACKET_WALL_REASON);
  assert.equal(check(TOWER, at(20, 'bracket', 3, 0, 1)).reason, BRACKET_WALL_REASON);
  for (const [x, y, rot] of [[1, 0, 0], [0, 1, 1], [-1, 0, 2], [0, -1, 3]]) assert.ok(check(TOWER, at(20, 'bracket', x, y, 1, { rot })).ok, `side ${rot}`);
});

test('a tall stack above a bracket is accepted and stands', () => {
  const stack = Array.from({ length: 8 }, (unused, step) => at(30 + step, 'studio', 1, 0, 2 + step));
  let modules = [...TOWER, BRACKET];
  for (const piece of stack) {
    assert.ok(check(modules, piece).ok, `floor ${piece.z}`);
    modules = [...modules, piece];
  }
  sound(modules);
});

test('a bracket off a bracketed stack is refused, at any height and side', () => {
  const carried = [...TOWER, BRACKET, at(21, 'studio', 1, 0, 2), at(22, 'studio', 1, 0, 3)];
  for (const z of [2, 3]) assert.equal(check(carried, at(40, 'bracket', 2, 0, z)).reason, LEVEL, `floor ${z}`);
  assert.equal(check(carried, at(40, 'bracket', 1, 1, 2, { rot: 1 })).reason, LEVEL);
  assert.equal(BRACKET_LEVEL_REASON, LEVEL);
  // The tower itself still takes another
  assert.ok(check(carried, at(40, 'bracket', -1, 0, 1, { rot: 2 })).ok);
});

test('a 2x2 steps out with half its cells on real support, and no further', () => {
  const wide = at(50, 'studio', 0, 0, 2, { fp: '2x2' });
  const two = [...tower(1, 0, 0, 2), ...tower(5, 0, 1, 2), at(20, 'bracket', 1, 0, 1), at(21, 'bracket', 1, 1, 1)];
  assert.ok(check(two, wide).ok);
  sound([...two, wide]);
  // One cell on support, three on brackets
  const one = [...tower(1, 0, 0, 2), at(8, 'studio', 0, 2, 0), at(9, 'studio', 0, 2, 1), ...tower(11, 2, 1, 2), at(20, 'bracket', 1, 0, 1), at(21, 'bracket', 1, 1, 1, { rot: 2 }), at(22, 'bracket', 0, 1, 1, { rot: 1 })];
  assert.deepEqual(validateStructure(worldFromModules(one), RULES), []);
  assert.equal(check(one, wide).reason, BRACKET_HALF_REASON);
});

test('a span or an arch the game accepts counts as real support; a bracketed one does not', () => {
  const ends = [...tower(1, 0, 0, 2), ...tower(5, 2, 0, 2)];
  const arch = at(9, 'archway', 1, 0, 1);
  const over = at(10, 'studio', 1, 0, 2);
  const bridged = [...ends, arch, over];
  assert.deepEqual(validateStructure(worldFromModules(bridged), RULES), []);
  assert.ok(check(bridged, at(20, 'bracket', 1, 1, 2, { rot: 1 })).ok, 'off a room over an arch');
  // One end wall of the arch hangs off a bracket
  const hung = [...tower(1, 0, 0, 3), ...tower(5, 3, 0, 3), at(20, 'bracket', 1, 0, 1), at(21, 'studio', 1, 0, 2), at(22, 'archway', 2, 0, 2), at(23, 'studio', 2, 0, 3)];
  assert.deepEqual(validateStructure(worldFromModules(hung), RULES), []);
  assert.equal(check(hung, at(40, 'bracket', 2, 1, 3, { rot: 1 })).reason, LEVEL);
});

test('a later piece may not turn a bracket\'s own wall into an overhang', () => {
  // The upper bracket goes in first, off a room on two walls\' worth of support
  const room = at(50, 'studio', 0, 0, 2, { fp: '1x2' });
  const base = [...tower(1, 0, 0, 2), at(20, 'bracket', 1, 0, 1), room];
  assert.ok(check([...tower(1, 0, 0, 2), at(20, 'bracket', 1, 0, 1)], room).ok);
  assert.equal(check(base, at(40, 'bracket', 2, 0, 2)).reason, LEVEL);
  const free = [...tower(1, 0, 0, 2), room, at(40, 'bracket', 2, 0, 2)];
  assert.equal(check(free, at(20, 'bracket', 1, 0, 1)).reason, LEVEL);
});

test('the editor turns a bracket to its wall, takes an empty one along and keeps a loaded one', () => {
  const build = createBuild(tower(1, 0, 0, 3));
  build.setRules({ arcology: true });
  const variant = basicById('bracket').variant;
  const ghost = build.ghostCell(variant, 0, 1, 0, { level: 1 });
  assert.ok(ghost.ok, ghost.reason);
  assert.equal(ghost.instance.rot, 1);
  const { id } = build.place(ghost.instance);
  assert.ok(build.modules.some((instance) => instance.id === id));
  assert.deepEqual(carriedShape(ghost.instance), { type: 'box', min: [0, CELL_MM, 2 * STORY_MM], max: [CELL_MM, 2 * CELL_MM, 3 * STORY_MM] });
  const top = build.place({ ...basicById('studio').variant, x: 0, y: 1, z: 2, rot: 0 });
  assert.ok(top.ok, top.reason);
  assert.ok(!build.remove([id]).ok, 'it carries a room');
  assert.ok(build.remove([top.id]).ok);
  assert.ok(build.remove([3, 2]).ok);
  assert.ok(!build.modules.some((instance) => instance.id === id), 'an empty bracket goes with its wall');
});

// A filed plan with an overhang, through the saved form
test('a plan with brackets saves, loads and files the same', () => {
  const plan = starterPlan(7);
  const block = basicById('block');
  const bracket = basicById('bracket');
  const spot = [[-5, 0], [5, 0], [0, 5], [0, -5], [-6, 2]].find(([x, y]) => !planModules(plan).some((instance) => Math.abs(instance.x - x) < 3 && Math.abs(instance.y - y) < 3));
  const [x, y] = spot;
  const pieces = [...plan.pieces, { key: block.key, cell: [x, y, 0], rot: 0 }];
  const level = block.variant.h;
  pieces.push({ key: block.key, cell: [x, y, level], rot: 0 }, { key: bracket.key, cell: [x + 1, y, level], rot: 0, look: 2 }, { key: block.key, cell: [x + 1, y, level + 1], rot: 0 });
  const saved = cleanPlan(JSON.parse(JSON.stringify({ ...plan, pieces })));
  assert.ok(saved);
  assert.deepEqual(saved.pieces.find((piece) => piece.key === bracket.key), pieces.find((piece) => piece.key === bracket.key));
  const puzzle = arcologyPuzzle({ seed: 7, groups: [], residents: [], ...(plan.core ? { core: plan.core } : {}) });
  const layout = { ...planLayout(saved), residents: {} };
  const verdict = validateLayout(puzzle, layout);
  assert.deepEqual(verdict.problems, []);
  // The same plan with the bracket taken out does not stand
  const without = { ...layout, pieces: layout.pieces.filter((piece) => piece.key !== bracket.key) };
  assert.ok(!validateLayout(puzzle, without).ok);
});

test('no puzzle tray, generator, Delivery or Sandbox ever offers a bracket', () => {
  assert.ok(!categoryOn('bracket', CATEGORIES));
  assert.ok(!DELIVERY_FAMILIES.includes('bracket'));
  const folder = new URL('./fixtures/puzzles/', import.meta.url);
  for (const name of readdirSync(folder)) assert.ok(!readFileSync(new URL(name, folder), 'utf8').includes('bracket'), name);
  assert.ok(!sandboxPieces().some((entry) => entry.variant.family === 'bracket'));
  const { variant, key } = basicById('bracket');
  assert.ok(!sandboxTray({ saved: [{ key, variant }] }).some((entry) => entry.variant.family === 'bracket'));
  assert.ok(!check(TOWER, BRACKET, {}).ok, 'refused under the puzzle rules');
});

test('it costs what the other small Decor pieces do, and its four looks are solid and can be saved', async () => {
  const entry = basicById('bracket');
  assert.equal(entry.bricks, basicById('fins').bricks);
  assert.ok(skinnableBasic(entry.key));
  const solids = await getSolids();
  const shapes = new Map();
  for (let look = 1; look <= 24; look++) {
    const placed = { ...entry.variant, id: 1, x: 0, y: 0, z: 1, rot: 0, look };
    const { render, solid } = solids.buildVariant(withLooks([placed])[0], { connectors: false });
    const stats = meshStats({ positions: solid.positions, index: solid.index });
    const drawn = meshStats({ positions: render.positions, index: render.index });
    assert.ok(drawn.min[0] <= 0.11 && Math.abs(drawn.max[2] - STORY_MM) < 0.01, 'meets the wall and the floor above');
    // Printed upside down, its top on the bed
    assert.ok(stats.watertight && Math.abs(stats.min[2]) < 0.01, 'prints solid, flat on the bed');
    shapes.set(solid.positions.length, look);
    const design = savedLook(placed);
    assert.equal(design.seed, look);
    assert.notEqual(variantKey(design), entry.key);
    assert.ok(render.positions.length > 0);
  }
  assert.equal(shapes.size, 4);
});
