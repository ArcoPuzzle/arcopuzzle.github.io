import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { getSolids } from './helpers.js';
import { ARCOLOGY_DECOR_BRICKS, CELL_MM, PIVOT_OFF_MM, SIDE_CLEAR_MM, SERVICE_PASS_BENDS, STORY_MM, WIRE_PIVOT_OFF_MM } from '../js/config.js';
import { arcologyPuzzle, basicById, cleanPlan, planLayout, skinnableBasic } from '../js/core/arcology.js';
import { savedLook, withLooks } from '../js/core/basiclooks.js';
import { createBuild } from '../js/core/build.js';
import { ARCOLOGY_ONLY_FAMILIES, CATEGORIES, categoryOn, normalizeVariant } from '../js/core/catalog.js';
import { checkLine, checkSegment, measureLine } from '../js/core/drawn.js';
import { toBody, variantKey, worldFromModules } from '../js/core/grid.js';
import { meshStats } from '../js/core/meshtools.js';
import { variantMounts } from '../js/core/mounts.js';
import { checkPlacement, validateStructure } from '../js/core/placement.js';
import { layoutModules } from '../js/core/puzzle.js';
import { layoutDiff, layoutOf } from '../js/core/puzzleplay.js';
import { emptyWiring } from '../js/core/wiring.js';
import { buildRecipe } from '../js/core/recipes.js';
import { sandboxPieces } from '../js/core/sandboxtray.js';
import { openingChoices, openingOnRay, openingPoint, passPoint } from '../js/core/servicepass.js';
import { FLOOR_FACES_MM, SERVICE_SKINS, WALL_FACES_MM, designPick, openingsOf, serviceSkinOf } from '../js/core/servicepieces.js';
import { skinProblem, wornShape } from '../js/core/skinfit.js';
import { checkStability } from '../js/core/stability.js';
import { stringContext } from '../js/core/strings.js';

const RULES = { arcology: true, freeBuild: true };
const at = (id, family, x, y, z, extra = {}) => ({ ...normalizeVariant({ family, fp: extra.fp || '1x1', h: extra.h || 1, seed: 5, mask: 15, roof: false }), id, x, y, z, rot: extra.rot || 0 });
const piece = (id, basic, x, y, z, { lg = 0, rot = 0 } = {}) => ({ ...basicById(basic).variant, id, x, y, z, rot, ...(lg ? { lg } : {}) });
const check = (modules, instance, rules = RULES) => checkPlacement(worldFromModules(modules), instance, rules);
const PIECES = Object.keys(SERVICE_SKINS);
const LOOKS = PIECES.flatMap((id) => [0, 1, 2, 3, 4].map((lg) => [id, lg]));
const TYPES = [['water', PIVOT_OFF_MM], ['power', WIRE_PIVOT_OFF_MM]];
const middleOf = ({ rect: [low, base, high, top] }) => [(low + high) / 2, (base + top) / 2];
// A line through an opening: out in front, the two clicks, out behind
function through(instance, opening, off, reach = 2) {
  const point = (face, past = 0) => openingPoint(instance, face, middleOf(opening), opening, off + past);
  return [point(0, reach), point(0), point(1), point(1, reach)];
}

test('lines go through every opening of every look, from either side', () => {
  for (const [id, lg] of LOOKS) {
    for (const rot of [0, 1, 2, 3]) {
      const instance = piece(1, id, 1, 0, 2, { lg, rot });
      const context = stringContext([instance]);
      for (const opening of openingsOf(instance)) {
        for (const [type, off] of TYPES) {
          const points = through(instance, opening, off);
          for (const line of [points, [...points].reverse()]) {
            const result = checkLine(context, type, line, { head: 99 });
            assert.ok(result.ok, `${id} ${lg} turn ${rot} ${type}: ${result.reason}`);
            assert.equal(result.totals.bends, SERVICE_PASS_BENDS, `${id} ${lg}`);
            assert.ok(Math.abs(result.totals.length - measureLine(line).length) < 1e-9);
          }
        }
      }
    }
  }
});

test('a line through with no clicks on the opening still pays for it, and other bends count as before', () => {
  const wall = piece(1, 'servicewall', 0, 0, 0);
  const context = stringContext([wall]);
  const points = through(wall, openingsOf(wall)[0], PIVOT_OFF_MM);
  assert.equal(measureLine([points[0], points[3]], context).bends, SERVICE_PASS_BENDS);
  const turned = [[points[0][0] + 3, points[0][1], points[0][2]], ...points];
  assert.equal(measureLine(turned, context).bends, SERVICE_PASS_BENDS + 1);
  assert.equal(measureLine(points.slice(0, 3).map((point) => [point[0] + 200, point[1], point[2]]), context).bends, 1);
});

test('solid parts refuse a line with the message', () => {
  for (const [id, lg] of LOOKS) {
    const instance = piece(1, id, 0, 0, 2, { lg });
    const context = stringContext([instance]);
    const wall = id === 'servicewall';
    // The piece's outer rim is solid in every look
    const line = wall ? [[1, 4, 51], [1, 21, 51]] : [[1, 1, 48], [1, 1, 77]];
    for (const [type] of TYPES) {
      const result = checkSegment(context, type, ...line);
      assert.equal(result.reason, 'grille-only', `${id} ${lg} ${type}`);
      assert.equal(result.blocker, 1);
    }
  }
  // The seam between two walls is no way through either
  const pair = stringContext([piece(1, 'servicewall', 0, 0, 0), piece(2, 'servicewall', 1, 0, 0)]);
  for (const [type] of TYPES) assert.equal(checkSegment(pair, type, [CELL_MM, 4, 5], [CELL_MM, 21, 5]).reason, 'grille-only');
});

test('a line never comes out inside another module', () => {
  const floor = piece(1, 'servicefloor', 0, 0, 1);
  const opening = openingsOf(floor)[0];
  const blocked = stringContext([floor, at(2, 'studio', 0, 0, 0)]);
  for (const [type, off] of TYPES) {
    const [, low, high] = through(floor, opening, off);
    assert.equal(checkSegment(blocked, type, high, low).reason, 'pass-blocked', type);
    assert.equal(checkSegment(blocked, type, low, high).reason, 'pass-blocked', type);
    assert.ok(checkSegment(stringContext([floor]), type, high, low).ok);
  }
  // A block behind a wall: through is fine, on into the block is not
  const wall = piece(1, 'servicewall', 0, 0, 0);
  const points = through(wall, openingsOf(wall)[0], PIVOT_OFF_MM, 20);
  const context = stringContext([wall, at(2, 'studio', 0, 1, 0)]);
  assert.ok(checkSegment(context, 'water', points[1], points[2]).ok);
  assert.equal(checkSegment(context, 'water', points[2], points[3]).reason, 'pass-blocked');
});

test('stacked service floors pass a line down one shaft, one bend each', () => {
  const floors = [piece(1, 'servicefloor', 0, 0, 1), piece(2, 'servicefloor', 0, 0, 2)];
  const context = stringContext(floors);
  const spot = [20, 12.5];
  const line = [78, 76.2, 48.8, 23.8, 22].map((z) => [...spot, z]);
  const result = checkLine(context, 'water', line, { head: 99 });
  assert.ok(result.ok, result.reason);
  assert.equal(result.totals.bends, 2 * SERVICE_PASS_BENDS);
});

test('clicks: one side then the other, either order, and twice on the same grille', () => {
  for (const [id, lg] of LOOKS) {
    const instance = piece(1, id, 0, 0, 2, { lg });
    const context = stringContext([instance]);
    const faces = id === 'servicewall' ? WALL_FACES_MM : FLOOR_FACES_MM;
    for (const opening of openingsOf(instance)) {
      for (const face of [0, 1]) {
        const ray = (side) => {
          const on = openingPoint(instance, side, middleOf(opening), opening, 0);
          const far = openingPoint(instance, side, middleOf(opening), opening, 100);
          return { origin: far, direction: on.map((value, axis) => (value - far[axis]) / 100) };
        };
        const hit = openingOnRay(context, ray(face));
        assert.equal(hit.face, face);
        const start = openingPoint(instance, face, middleOf(opening), opening, 30);
        const first = openingChoices(context, hit, [start], PIVOT_OFF_MM)[0];
        assert.equal(passPoint(context, first).face, face);
        for (const side of [1 - face, face]) {
          const second = openingChoices(context, openingOnRay(context, ray(side)), [start, first], PIVOT_OFF_MM)[0];
          assert.equal(passPoint(context, second).face, 1 - face, `${id} ${lg}`);
          assert.ok(checkSegment(context, 'water', first, second).ok, `${id} ${lg}`);
        }
      }
    }
    assert.ok(faces[1] > faces[0]);
  }
});

test('a second click never sends a line back through the opening it just passed', () => {
  const wall = piece(1, 'servicewall', 0, 0, 0, { lg: 1 });
  const context = stringContext([wall]);
  const opening = openingsOf(wall)[0];
  const [start, near, far] = through(wall, opening, PIVOT_OFF_MM, 20);
  const hit = { instance: wall, face: passPoint(context, far).face, spot: middleOf(opening), opening };
  // Straight through in one run, or by a point on each side
  for (const points of [[start, far], [start, near, far]]) assert.deepEqual(openingChoices(context, hit, points, PIVOT_OFF_MM), [far]);
});

test('a service floor rests on a top, a bracket or two opposite sides, and carries', () => {
  const tower = (id, x, y) => [0, 1].map((z) => at(id + z, 'studio', x, y, z));
  const floor = piece(50, 'servicefloor', 1, 0, 1);
  const sides = [...tower(1, 0, 0), ...tower(3, 2, 0)];
  assert.ok(check(sides, floor).ok);
  assert.ok(!check(tower(1, 0, 0), floor).ok, 'one side is not enough');
  assert.ok(!check([...tower(1, 0, 0), ...tower(3, 1, 1)], floor).ok, 'two sides round a corner are not enough');
  assert.ok(check([at(1, 'studio', 1, 0, 0)], floor).ok);
  const bracketed = [...tower(1, 0, 0), at(20, 'bracket', 1, 0, 0)];
  assert.ok(check(bracketed, floor).ok);
  const load = at(60, 'studio', 1, 0, 2);
  for (const under of [sides, bracketed, [at(1, 'studio', 1, 0, 0)]]) {
    const modules = [...under, floor, load];
    assert.ok(check([...under, floor], load).ok);
    assert.deepEqual(validateStructure(worldFromModules(modules), RULES), []);
    assert.equal(checkStability(modules.map(toBody)).status, 'pass');
  }
  assert.equal(checkStability([...tower(1, 0, 0), floor].map(toBody)).status, 'fail');
  // A thin wall beside it holds nothing
  assert.ok(!check([...tower(1, 0, 0), at(5, 'studio', 2, 0, 0), piece(6, 'servicewall', 2, 0, 1)], floor).ok);
});

test('Build drops a service floor into a gap, and the sides may not be taken away', () => {
  const build = createBuild([...[0, 1].map((z) => at(1 + z, 'studio', 0, 0, z)), ...[0, 1].map((z) => at(3 + z, 'studio', 2, 0, z))]);
  build.setRules({ arcology: true });
  const ghost = build.ghostCell(basicById('servicefloor').variant, 1, 0, 0, { at: 1 });
  assert.deepEqual([ghost.ok, ghost.instance.z], [true, 1]);
  assert.ok(build.place(ghost.instance).ok);
  assert.ok(!build.lift(4).ok);
});

test('a service wall stands on the plinth, a roof or a slab, and carries', () => {
  const wall = piece(9, 'servicewall', 0, 0, 1);
  assert.ok(check([], { ...wall, z: 0 }).ok);
  for (const under of [at(1, 'studio', 0, 0, 0), piece(1, 'slab', 0, 0, 0), piece(1, 'servicefloor', 0, 0, 0)]) assert.ok(check([under], wall).ok);
  assert.ok(check([{ ...wall, z: 0 }], at(2, 'studio', 0, 0, 1)).ok);
  assert.ok(!check([], wall).ok);
});

test('skins apply from the drawer and from a saved design, and a saved design keeps its skin', () => {
  for (const [id, lg] of LOOKS) {
    const worn = piece(1, id, 0, 0, 0, { lg });
    assert.equal(serviceSkinOf(worn), lg);
    const saved = normalizeVariant(savedLook(worn));
    assert.equal(serviceSkinOf(saved), lg, 'the Collection shows the skin');
    assert.equal(designPick(saved), lg);
    const plain = piece(2, id, 0, 0, 0);
    assert.equal(skinProblem(plain, saved), '');
    assert.ok(skinnableBasic(variantKey(plain)));
    const [dressed] = withLooks([{ ...plain, skin: 'x', ws: saved.seed, wd: wornShape(plain, saved), lg: designPick(saved) }]);
    assert.deepEqual(buildRecipe(dressed, 0.2).ops, buildRecipe(withLooks([worn])[0], 0.2).ops);
  }
  // Every look is its own shape
  for (const id of PIECES) assert.equal(new Set([0, 1, 2, 3, 4].map((lg) => JSON.stringify(buildRecipe(piece(1, id, 0, 0, 0, { lg }), 0.2).ops))).size, 5);
});

test('plans with both pieces save, load and score with their skins', () => {
  const puzzle = arcologyPuzzle({ seed: 7, groups: [], residents: [] });
  const modules = [piece(1000, 'servicewall', 3, 0, 0, { lg: 3, rot: 1 }), piece(1001, 'servicefloor', 3, 2, 0, { lg: 4 }), piece(1002, 'servicewall', 3, 3, 0)];
  const { layout } = layoutOf(modules, {}, [], emptyWiring());
  const plan = cleanPlan(JSON.parse(JSON.stringify({ ...layout, wires: emptyWiring(), skins: {} })));
  assert.deepEqual(plan.pieces.map((entry) => entry.lg), [3, 4, undefined]);
  const loaded = layoutModules(puzzle, planLayout(plan)).filter((instance) => instance.id >= 1000);
  assert.deepEqual(loaded.map((instance) => [instance.family, serviceSkinOf(instance), instance.rot]), [['servicewall', 3, 1], ['servicefloor', 4, 0], ['servicewall', 0, 0]]);
  assert.equal(layoutDiff(layout, plan), null);
  const changed = { ...plan, pieces: plan.pieces.map((entry, index) => (index ? entry : { ...entry, lg: 1 })) };
  assert.equal(layoutDiff(layout, changed), 'pieces', 'a new skin is scored again');
});

test('changing a skin takes out a line that no longer fits', () => {
  const wall = piece(1, 'servicewall', 0, 0, 0, { lg: 3 });
  const top = openingsOf(wall).at(-1);
  const points = through(wall, top, WIRE_PIVOT_OFF_MM);
  assert.ok(checkSegment(stringContext([wall]), 'power', points[1], points[2]).ok);
  assert.equal(checkSegment(stringContext([{ ...wall, lg: 1 }]), 'power', points[1], points[2]).reason, 'grille-only');
});

test('basic Arcology pieces at the price of a slab, with no ports, never in a puzzle or the Sandbox', () => {
  for (const id of PIECES) {
    const entry = basicById(id);
    assert.deepEqual([entry.bricks, entry.tab], [ARCOLOGY_DECOR_BRICKS, 'decor']);
    assert.equal(entry.bricks, basicById('slab').bricks);
    assert.deepEqual(variantMounts(entry.variant), []);
    assert.ok(ARCOLOGY_ONLY_FAMILIES.includes(id));
    assert.equal(categoryOn(id, CATEGORIES), false);
    assert.ok(!sandboxPieces().some((other) => other.variant.family === id));
    assert.ok(!check([], piece(1, id, 0, 0, 0), {}).ok);
  }
  const folder = new URL('./fixtures/puzzles/', import.meta.url);
  for (const name of readdirSync(folder)) assert.ok(!/servicewall|servicefloor/.test(readFileSync(new URL(name, folder), 'utf8')), name);
});

test('every look builds as one closed solid that prints', async () => {
  const solids = await getSolids();
  for (const [id, lg] of LOOKS) {
    const { render, solid } = solids.buildVariant(withLooks([piece(1, id, 0, 0, 0, { lg })])[0], { connectors: false });
    const stats = meshStats({ positions: solid.positions, index: solid.index });
    assert.ok(stats.watertight && Math.abs(stats.min[2]) < 0.01 && Math.abs(stats.max[2] - STORY_MM) < 0.01, `${id} ${lg}`);
    assert.ok(render.index.length >= solid.index.length, 'grilles are drawn only');
    // Printed body: one piece, clear of a neighbour's rails
    const print = solids.buildVariant(piece(1, id, 0, 0, 0, { lg }), { connectors: true, render: false, edges: false });
    const printed = meshStats({ positions: print.solid.positions, index: print.solid.index });
    assert.ok(printed.watertight && print.parts === 1, `${id} ${lg} prints in one piece`);
    for (const axis of [0, 1]) assert.ok(printed.min[axis] >= SIDE_CLEAR_MM - 0.01 && printed.max[axis] <= CELL_MM - SIDE_CLEAR_MM + 0.01, `${id} ${lg} clears the rails`);
  }
});
