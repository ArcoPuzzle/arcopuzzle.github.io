import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { getSolids } from './helpers.js';
import { ARCOLOGY_BASIC, ARCOLOGY_DECOR_BRICKS, CELL_MM, PIVOT_OFF_MM, SIDE_CLEAR_MM, SERVICE_PASS_BENDS, STORY_MM, WIRE_PIVOT_OFF_MM } from '../js/config.js';
import { arcologyPuzzle, basicById, cleanPlan, planLayout, skinnableBasic } from '../js/core/arcology.js';
import { savedLook, stampService, withLooks } from '../js/core/basiclooks.js';
import { createBuild } from '../js/core/build.js';
import { AMENITY_IDS, ARCOLOGY_ONLY_FAMILIES, CATEGORIES, FAMILIES, categoryOn, normalizeVariant } from '../js/core/catalog.js';
import { checkLine, checkSegment, measureLine, stemLine } from '../js/core/drawn.js';
import { instanceCells, toBody, variantKey, worldFromModules } from '../js/core/grid.js';
import { meshStats } from '../js/core/meshtools.js';
import { structureMounts, variantMounts } from '../js/core/mounts.js';
import { checkPlacement, validateStructure } from '../js/core/placement.js';
import { layoutModules } from '../js/core/puzzle.js';
import { layoutDiff, layoutOf } from '../js/core/puzzleplay.js';
import { emptyWiring } from '../js/core/wiring.js';
import { buildRecipe } from '../js/core/recipes.js';
import { sandboxPieces } from '../js/core/sandboxtray.js';
import { openingOnRay, openingPoint, openingRoutes, passPoint } from '../js/core/servicepass.js';
import { FLOOR_FACES_MM, SERVICE_SKINS, designPick, openingsOf, serviceSkinOf } from '../js/core/servicepieces.js';
import { skinProblem, wornShape } from '../js/core/skinfit.js';
import { checkStability } from '../js/core/stability.js';
import { fitModules } from '../js/core/amenityfit.js';
import { stringContext } from '../js/core/strings.js';

const RULES = { arcology: true, freeBuild: true };
const PLACED = { ...RULES, freeSides: true }; // as Build checks a piece placed by hand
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
    const line = wall ? [[1, -4, 51], [1, 29, 51]] : [[1, 1, 48], [1, 1, 77]];
    for (const [type] of TYPES) {
      const result = checkSegment(context, type, ...line);
      assert.equal(result.reason, 'grille-only', `${id} ${lg} ${type}`);
      assert.equal(result.blocker, 1);
    }
  }
  // The seam between two walls is no way through either
  const pair = stringContext([piece(1, 'servicewall', 0, 0, 0), piece(2, 'servicewall', 1, 0, 0)]);
  for (const [type] of TYPES) assert.equal(checkSegment(pair, type, [CELL_MM, -4, 5], [CELL_MM, 29, 5]).reason, 'grille-only');
});

test('a line never comes out inside another module', () => {
  const floor = piece(1, 'servicefloor', 0, 0, 1);
  const opening = openingsOf(floor)[0];
  const blocked = stringContext([floor, at(2, 'studio', 0, 0, 0)]);
  for (const [type, off] of TYPES) {
    // The slab leaves a gap over the piece below, so the line runs on into it
    const [low, , high] = through(floor, opening, off, 20);
    assert.equal(checkSegment(blocked, type, high, low).reason, 'pass-blocked', type);
    assert.equal(checkSegment(blocked, type, low, high).reason, 'pass-blocked', type);
    const [, under, over] = through(floor, opening, off);
    assert.ok(checkSegment(stringContext([floor]), type, over, under).ok);
  }
  // A block against the far face shuts it; one further back stops the line after it is through
  const wall = piece(1, 'servicewall', 0, 0, 0);
  const points = through(wall, openingsOf(wall)[0], PIVOT_OFF_MM, 35);
  assert.equal(checkSegment(stringContext([wall, at(2, 'studio', 0, 1, 0)]), 'water', points[1], points[2]).reason, 'pass-blocked');
  const context = stringContext([wall, at(2, 'studio', 0, 2, 0)]);
  assert.ok(checkSegment(context, 'water', points[1], points[2]).ok);
  assert.equal(checkSegment(context, 'water', points[2], points[3]).reason, 'pass-blocked');
});

test('stacked service floors pass a line down one shaft, one bend each', () => {
  const floors = [piece(1, 'servicefloor', 0, 0, 1), piece(2, 'servicefloor', 0, 0, 2)];
  const context = stringContext(floors);
  const spot = [20, 12.5];
  const line = [78, 76.2, 48.8, 39.8, 38].map((z) => [...spot, z]);
  const result = checkLine(context, 'water', line, { head: 99 });
  assert.ok(result.ok, result.reason);
  assert.equal(result.totals.bends, 2 * SERVICE_PASS_BENDS);
});

test('one click on an opening goes through it, from either side, and a second changes nothing', () => {
  for (const [id, lg] of LOOKS) {
    const instance = piece(1, id, 0, 0, 2, { lg });
    const context = stringContext([instance]);
    for (const opening of openingsOf(instance)) {
      for (const face of [0, 1]) {
        const on = openingPoint(instance, face, middleOf(opening), opening, 0);
        const far = openingPoint(instance, face, middleOf(opening), opening, 100);
        const hit = openingOnRay(context, { origin: far, direction: on.map((value, axis) => (value - far[axis]) / 100) });
        assert.equal(hit.face, face);
        // The line may come from either side of the clicked face
        for (const side of [0, 1]) {
          const start = openingPoint(instance, side, middleOf(opening), opening, 3);
          for (const [type, off] of TYPES) {
            const way = openingRoutes(context, hit, [start], off).map((route) => [start, ...route]).find((line) => checkLine(context, type, line, { head: 99 }).ok);
            assert.ok(way, `${id} ${lg} ${type}`);
            assert.equal(passPoint(context, way.at(-1)).face, 1 - side);
            assert.equal(measureLine([...way, openingPoint(instance, 1 - side, middleOf(opening), opening, 20)], context).bends, SERVICE_PASS_BENDS);
            assert.deepEqual(openingRoutes(context, hit, way, off), [], 'already through');
          }
        }
      }
    }
  }
});

test('a line from below goes up through the open part nearest to it', () => {
  const floor = piece(1, 'servicefloor', 0, 0, 1, { lg: 4 });
  const opening = openingsOf(floor)[0];
  const hit = { instance: floor, face: 1, spot: [20, 20], opening };
  const [route] = openingRoutes(stringContext([floor]), hit, [[8, 9, 20]], PIVOT_OFF_MM);
  assert.deepEqual(route.at(-1), [8, 9, 2 * STORY_MM + PIVOT_OFF_MM]);
});

test('a service floor rests on two opposite sides only, and carries', () => {
  const tower = (id, x, y) => [0, 1].map((z) => at(id + z, 'studio', x, y, z));
  const floor = piece(50, 'servicefloor', 1, 0, 1);
  const sides = [...tower(1, 0, 0), ...tower(3, 2, 0)];
  assert.ok(check(sides, floor).ok);
  assert.ok(!check(tower(1, 0, 0), floor).ok, 'one side is not enough');
  assert.ok(!check([...tower(1, 0, 0), ...tower(3, 1, 1)], floor).ok, 'two sides round a corner are not enough');
  assert.ok(!check([at(1, 'studio', 1, 0, 0)], floor).ok, 'a top under it leaves a gap');
  assert.ok(!check([...tower(1, 0, 0), at(20, 'bracket', 1, 0, 0)], floor).ok, 'so does a bracket');
  const load = at(60, 'studio', 1, 0, 2);
  // Open below, over a piece or over a market stall
  for (const under of [sides, [...sides, at(5, 'studio', 1, 0, 0)], [...sides, at(5, 'market', 1, 0, 0)]]) {
    const modules = [...under, floor, load];
    assert.ok(check([...under, floor], load, PLACED).ok);
    assert.deepEqual(validateStructure(worldFromModules(modules), PLACED), []);
    assert.equal(checkStability(modules.map(toBody)).status, 'pass');
  }
  assert.ok(check([...sides, floor], at(5, 'market', 1, 0, 0), PLACED).ok, 'a stall may go in under it');
  assert.equal(checkStability([...tower(1, 0, 0), floor].map(toBody)).status, 'fail');
  // A service wall beside it is a full piece
  assert.ok(check([...tower(1, 0, 0), at(5, 'studio', 2, 0, 0), piece(6, 'servicewall', 2, 0, 1)], floor).ok);
});

test('a service floor changes nothing on the pieces round it', () => {
  const floor = piece(50, 'servicefloor', 1, 0, 1);
  for (const family of [...AMENITY_IDS, 'terrace', 'patio', 'balcony', 'market', 'housing', 'studio', 'hall']) {
    const fp = FAMILIES[family].footprints[0];
    const beside = { ...normalizeVariant({ family, fp, h: 1, seed: 5, mask: 15, roof: false }), id: 1, x: 2, y: 0, z: 1, rot: 0 };
    assert.deepEqual(fitModules([beside, floor])[0], fitModules([beside])[0], `${family} beside`);
    // A tall roof feature would run into the slab, so it goes as under any piece
    if (['school', 'bathhouse', 'courier'].includes(family)) continue;
    const below = { ...beside, x: 1, z: 1 - beside.h };
    assert.deepEqual(fitModules([below, floor])[0], fitModules([below])[0], `${family} below`);
  }
});

test('Build drops a service floor into a gap, and the sides may not be taken away', () => {
  const build = createBuild([...[0, 1].map((z) => at(1 + z, 'studio', 0, 0, z)), ...[0, 1].map((z) => at(3 + z, 'studio', 2, 0, z))]);
  build.setRules({ arcology: true });
  const ghost = build.ghostCell(basicById('servicefloor').variant, 1, 0, 0, { at: 1 });
  assert.deepEqual([ghost.ok, ghost.instance.z], [true, 1]);
  assert.ok(build.place(ghost.instance).ok);
  assert.ok(!build.lift(4).ok);
});

test('placed service pieces turn in place, a floor on the same two sides', () => {
  const towers = [...[0, 1].map((z) => at(1 + z, 'studio', 0, 0, z)), ...[0, 1].map((z) => at(3 + z, 'studio', 2, 0, z))];
  const build = createBuild([...towers, piece(5, 'servicefloor', 1, 0, 1, { lg: 1 }), piece(6, 'servicewall', 1, 3, 0)]);
  build.setRules({ arcology: true });
  for (const id of [5, 6]) {
    for (let turn = 1; turn <= 4; turn++) {
      assert.deepEqual(build.rotate(id), { ok: true, reason: '' });
      assert.equal(build.modules.find((instance) => instance.id === id).rot, turn & 3);
    }
  }
});

test('one click goes through at any spot on a floor grate', () => {
  for (const lg of [0, 1, 2, 3, 4]) {
    const floor = piece(1, 'servicefloor', 0, 0, 1, { lg });
    const context = stringContext([floor]);
    for (const opening of openingsOf(floor)) {
      const [low, base, high, top] = opening.rect;
      for (const across of [0.05, 0.3, 0.5, 0.77, 0.95]) {
        for (const along of [0.05, 0.3, 0.5, 0.77, 0.95]) {
          const spot = [low + (high - low) * across, base + (top - base) * along];
          for (const [type, off] of TYPES) {
            const start = openingPoint(floor, 0, spot, opening, 3);
            const ways = openingRoutes(context, { instance: floor, face: 1, spot, opening }, [start], off);
            assert.ok(ways.some((way) => way.every((point, index) => checkSegment(context, type, index ? way[index - 1] : start, point).ok)), `${lg} ${type} ${spot}`);
          }
        }
      }
    }
  }
});

test('a newly placed service piece takes any of its looks, the default included', () => {
  for (const id of PIECES) {
    const rolled = Array.from({ length: 200 }, (unused, index) => stampService(piece(1, id, index % 20, Math.floor(index / 20), 0)).lg);
    assert.deepEqual([...new Set(rolled)].sort(), [0, 1, 2, 3, 4]);
  }
  assert.deepEqual(stampService(at(1, 'studio', 0, 0, 0)), {});
});

test('a service wall stands on the plinth, a roof or a slab, and carries', () => {
  const wall = piece(9, 'servicewall', 0, 0, 1);
  assert.ok(check([], { ...wall, z: 0 }).ok);
  for (const under of [at(1, 'studio', 0, 0, 0), piece(1, 'slab', 0, 0, 0), piece(1, 'servicefloor', 0, 0, 0), piece(1, 'servicewall', 0, 0, 0)]) assert.ok(check([under], wall).ok);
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
    const base = id === 'servicefloor' ? FLOOR_FACES_MM[0] : 0;
    assert.ok(stats.watertight && Math.abs(stats.min[2] - base) < 0.01 && Math.abs(stats.max[2] - STORY_MM) < 0.01, `${id} ${lg}`);
    assert.ok(render.index.length >= solid.index.length, 'grilles are drawn only');
    // Printed body: one piece, clear of a neighbour's rails
    const print = solids.buildVariant(piece(1, id, 0, 0, 0, { lg }), { connectors: true, render: false, edges: false });
    const printed = meshStats({ positions: print.solid.positions, index: print.solid.index });
    assert.ok(printed.watertight && print.parts === 1, `${id} ${lg} prints in one piece`);
    for (const axis of [0, 1]) assert.ok(printed.min[axis] >= SIDE_CLEAR_MM - 0.01 && printed.max[axis] <= CELL_MM - SIDE_CLEAR_MM + 0.01, `${id} ${lg} clears the rails`);
  }
});

test('a service floor never hides a port on another piece, and one under its grate connects through it', () => {
  const homes = ['studio', 'home'].flatMap((id) => [{}, { hp: 1 }].map((extra) => ({ ...basicById(id).variant, ...extra })));
  const basics = ARCOLOGY_BASIC.filter((entry) => entry.family !== 'servicefloor').map((entry) => basicById(entry.id).variant);
  for (const shape of [...basics, ...homes]) {
    for (const strict of [true, false]) {
      const held = { ...shape, id: 1, x: 0, y: 0, z: 1, rot: 1 };
      const portsOf = (modules) => structureMounts(modules, undefined, { strict }).filter((port) => port.module === 1);
      const before = portsOf([held]);
      const own = instanceCells(held);
      for (const [cellX, cellY] of own) {
        for (const [stepX, stepY, level] of [[1, 0, 1], [0, 1, 1], [-1, 0, 1], [0, -1, 1], [0, 0, 1 + held.h], [0, 0, 0], [1, 0, 2], [1, 1, 1]]) {
          const spot = [cellX + stepX, cellY + stepY];
          if (level >= 1 && level < 1 + held.h && own.some(([x, y]) => x === spot[0] && y === spot[1])) continue;
          assert.deepEqual(portsOf([held, piece(2, 'servicefloor', ...spot, level)]), before, `${shape.family} ${spot} ${level}`);
        }
      }
    }
  }
  // The low pair beside the door, under a floor in front of it
  for (const shape of homes.filter((home) => home.hp)) {
    for (const lg of [0, 1, 2, 3, 4]) {
      const modules = [{ ...shape, id: 1, x: 0, y: 0, z: 1, rot: 0 }, piece(2, 'servicefloor', 0, 1, 1, { lg })];
      const context = stringContext(modules);
      const low = structureMounts(modules, undefined, { strict: true }).filter((port) => port.module === 1 && port.active && port.side === 1 && ['power', 'water-in'].includes(port.type) && port.position[2] < STORY_MM + FLOOR_FACES_MM[0]);
      assert.equal(low.length, 2, shape.family);
      for (const port of low) {
        const [type, off] = port.type === 'power' ? TYPES[1] : TYPES[0];
        const ways = openingsOf(modules[1]).flatMap((opening) => openingRoutes(context, { instance: modules[1], face: 1, spot: middleOf(opening), opening }, [port.position], off));
        assert.ok(ways.some((way) => checkLine(context, type, [port.position, ...way], { head: 99 }, [stemLine(port)]).ok), `${shape.family} ${lg} ${port.type}`);
      }
    }
  }
});
