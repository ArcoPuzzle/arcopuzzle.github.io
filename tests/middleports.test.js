import test from 'node:test';
import assert from 'node:assert/strict';
import { basicPieces, basicById, cleanPlan, planModules } from '../js/core/arcology.js';
import { variantMounts, seated, stemClear, touchedBy } from '../js/core/mounts.js';
import { groupAt } from '../js/core/kit.js';
import { buildRecipe } from '../js/core/recipes.js';
import { faceClashes } from '../js/core/facefit.js';
import { variantKey, instanceCells } from '../js/core/grid.js';
import { variantOf } from '../js/core/collection.js';
import { stampLook, stampMiddle, withLooks, savedLook } from '../js/core/basiclooks.js';
import { HOME_HOOKS, STUDIO_HOOKS, LEGACY_STYLES, madeOverMark, MIDDLE_SHAPE, DOOR_TALL_MM } from '../js/core/homelooks.js';
import { MIDDLE_ENTRANCES } from '../js/core/homevariety.js';
import { MIDDLE_PORTS_SHARE, LOOK_ERA, PIECE_ID_BASE } from '../js/config.js';
import { layoutModules } from '../js/core/puzzle.js';
import { layoutOf } from '../js/core/puzzleplay.js';
import { serviceBase, checkWiring } from '../js/core/wiring.js';
import { floatingParts, clippingParts } from './lookchecks.js';

const HOMES = ['home', 'studio'].map((id) => basicById(id));
const SEEDS = Array.from({ length: 120 }, (_, index) => (index + 1) * 7919);
const DOOR_WALL = 1;
const placed = (entry, lk, extra = {}) => ({ ...entry.variant, id: 1001, x: 0, y: 0, z: 0, rot: 0, lk, le: LOOK_ERA, hp: 1, ...extra });
const strings = (ports) => ports.filter((port) => port.type !== 'line');
const pairOf = (ports) => strings(ports).filter((port) => port.side === DOOR_WALL);
const wallGlass = (ops) => ops.filter((op) => op.group === 'glass' && op.shape.kind === 'box' && op.shape.max[1] > 20 && op.shape.max[1] - op.shape.min[1] < 1);

test('middle ports: water over power, stacked low beside the door, every other port and index as before', () => {
  for (const entry of HOMES) {
    const before = variantMounts(entry.variant);
    const after = variantMounts({ ...entry.variant, hp: 1 });
    assert.deepEqual(after.map((port) => [port.index, port.type, port.side, port.capacity, port.roof]), before.map((port) => [port.index, port.type, port.side, port.capacity, port.roof]), entry.id);
    before.filter((port) => port.side !== DOOR_WALL || port.type === 'line').forEach((port) => assert.deepEqual(after[port.index], port));
    const pair = pairOf(after);
    assert.deepEqual(pair.map((port) => port.type).sort(), ['power', 'water-in']);
    assert.equal(pair[0].position[0], pair[1].position[0], 'stacked');
    const [power, water] = ['power', 'water-in'].map((type) => pair.find((port) => port.type === type).position[2]);
    assert.ok(power < water && water < DOOR_TALL_MM, `${entry.id}: power under water, both lower than the door`);
  }
});

test('middle port looks: only the door on its wall, ports seated and clear, nothing floats or clips', () => {
  for (const entry of HOMES) {
    const kinds = new Set();
    for (const seed of SEEDS) {
      for (const crown of [1, 0]) {
        const piece = placed(entry, seed, { crown });
        const { ops, kit } = buildRecipe(piece, 0.1);
        kinds.add(kit.homePlan ? kit.homePlan.entrance : !!kit.studioPlan.canopy);
        assert.equal(wallGlass(ops).length, 0, `${entry.id} ${seed}: no window on the door wall`);
        assert.deepEqual(faceClashes(kit), [], `${entry.id} ${seed}`);
        assert.deepEqual(floatingParts(ops).map((op) => op.group), [], `${entry.id} ${seed}: floating`);
        assert.deepEqual(clippingParts(ops), [], `${entry.id} ${seed}: clipping`);
        const ports = variantMounts(piece);
        for (const port of strings(ports)) {
          assert.ok(seated(ops, port.position, port.normal), `${entry.id} ${seed}: ${port.type} ${port.side} seated`);
          assert.notEqual(stemClear(ops, port.position, port.normal), null, `${entry.id} ${seed}: ${port.type} ${port.side} clear`);
        }
        const hooks = ports.filter((port) => port.type === 'line');
        assert.equal(hooks.length, (entry.id === 'home' ? HOME_HOOKS : STUDIO_HOOKS).length);
        for (const port of hooks) assert.equal(groupAt(ops, port.position.map((value, axis) => value + port.normal[axis] * 0.1)), null, `${entry.id} ${seed}: hook open`);
      }
    }
    assert.equal(kinds.size, entry.id === 'home' ? MIDDLE_ENTRANCES.length : 2, `${entry.id}: two variants`);
  }
});

test('beside an arch the middle pair stays open where the usual pair is covered', () => {
  for (const entry of HOMES) {
    for (const rot of [0, 2]) {
      const arch = { ...basicById('arch1').variant, id: 1002, x: 0, y: 1, z: 0, rot };
      assert.ok(pairOf(variantMounts({ ...entry.variant, hp: 1 })).every((port) => !touchedBy(port, arch)), `${entry.id} ${rot}: open`);
      assert.ok(pairOf(variantMounts(entry.variant)).some((port) => touchedBy(port, arch)), `${entry.id} ${rot}: usual pair covered`);
    }
  }
});

// Run FL5: the old power port, at 14.3 mm, went under the longer arches
// Run L1B: props keep off the open sides, so no arch covers the pair
test('the pair stays open under every arch opening, whatever stands under the arch', () => {
  const covered = [];
  let spots = 0;
  for (const id of ['arch1', 'arch2', 'arch3']) {
    const { variant } = basicById(id);
    for (const rot of [0, 1, 2, 3]) {
      for (const [cellX, cellY] of instanceCells({ ...variant, x: 0, y: 0, z: 0, rot })) {
        const arch = { ...variant, id: 1002, x: -cellX, y: 1 - cellY, z: 0, rot };
        // A leg stands flat against the wall: nothing on it can stay open
        const probe = pairOf(variantMounts({ ...HOMES[0].variant, hp: 1 }))[0];
        if ([4, 6, 8, 10, 12].every((height) => touchedBy({ ...probe, position: [probe.position[0], probe.position[1], height] }, arch))) continue;
        spots++;
        for (const entry of HOMES) for (const port of pairOf(variantMounts({ ...entry.variant, hp: 1 }))) if (touchedBy(port, arch)) covered.push(`${entry.id} ${port.type} ${id} ${rot} ${cellX},${cellY}`);
      }
    }
  }
  assert.ok(spots >= 16, `${spots} spots under an opening`);
  assert.deepEqual(covered, []);
});

test('arch props of 40 seeds never cover a low port of a Home or Studio beside the opening', () => {
  const covered = [];
  let checked = 0;
  for (const id of ['arch1', 'arch2', 'arch3']) for (let seed = 1; seed <= 40; seed++) {
    const variant = { ...basicById(id).variant, seed: seed * 977 };
    for (const rot of [0, 2]) for (const [cellX, cellY] of instanceCells({ ...variant, x: 0, y: 0, z: 0, rot })) {
      const arch = { ...variant, id: 1002, x: -cellX, y: 1 - cellY, z: 0, rot };
      for (const entry of HOMES) for (const port of pairOf(variantMounts({ ...entry.variant, hp: 1 }))) {
        checked++;
        if (touchedBy(port, arch)) covered.push(`${id} ${seed} ${rot} ${cellX} ${entry.id} ${port.type}`);
      }
    }
  }
  assert.ok(checked > 1000);
  assert.deepEqual(covered, []);
});

test('only new pieces roll the stamp, by cell; it stays through plans, layouts and moves and never reaches other pieces', () => {
  for (const entry of HOMES) {
    let count = 0;
    for (let x = 0; x < 30; x++) for (let y = 0; y < 30; y++) if (stampMiddle({ ...entry.variant, x, y, z: 0 }).hp) count++;
    assert.ok(Math.abs(count / 900 - MIDDLE_PORTS_SHARE) < 0.06, `${entry.id}: ${count}`);
  }
  for (const entry of basicPieces().filter((each) => !HOMES.includes(each))) for (let x = 0; x < 20; x++) assert.deepEqual(stampMiddle({ ...entry.variant, x, y: 0, z: 0 }), {}, entry.id);
  const [home] = HOMES;
  const { look } = stampLook({ ...home.variant, x: 2, y: 0, z: 0 });
  const plan = cleanPlan({ pieces: [{ key: home.key, cell: [2, 0, 0], rot: 1, look, hp: 1 }, { key: home.key, cell: [3, 0, 0], rot: 0, look }, { key: basicById('block').key, cell: [4, 0, 0], rot: 0, hp: 1 }], residents: {} });
  assert.deepEqual(plan.pieces.map((piece) => piece.hp), [1, undefined, undefined]);
  const modules = planModules(plan);
  assert.deepEqual(modules.map((instance) => instance.hp), [1, undefined, undefined]);
  const { layout } = layoutOf(modules, {});
  assert.deepEqual(layoutModules({ tray: basicPieces(), site: [] }, layout).map((instance) => instance.hp), [1, undefined, undefined]);
  // A puzzle's own housing never takes the stamp
  const puzzled = { ...home.variant, seed: 77, ps: undefined };
  assert.deepEqual(variantMounts({ ...puzzled, hp: 1 }), variantMounts(puzzled));
});

test('a saved design keeps middle ports in the Sandbox; designs saved before keep their key', () => {
  for (const entry of HOMES) {
    const piece = { ...entry.variant, id: 1001, x: 1, y: 1, z: 0, rot: 0, ...stampLook({ ...entry.variant, x: 1, y: 1, z: 0 }) };
    assert.equal(madeOverMark(variantKey(variantOf(savedLook(piece)))), 2);
    const design = variantOf(savedLook({ ...piece, hp: 1 }));
    assert.equal(design.mo, MIDDLE_SHAPE);
    assert.equal(madeOverMark(variantKey(design)), MIDDLE_SHAPE);
    const plain = variantMounts(design);
    const heights = variantMounts({ ...entry.variant, hp: 1 }).filter((port) => pairOf([port]).length > 0).map((port) => port.position);
    for (const position of heights) assert.ok(plain.some((port) => port.position.every((value, axis) => value === position[axis])), entry.id);
    const { ops } = buildRecipe(design, 0.1);
    for (const port of strings(plain)) assert.ok(seated(ops, port.position, port.normal), `${entry.id}: ${port.type} ${port.side} seated`);
  }
});

test('legacy looks and other skins on a middle port piece get solid wall behind the pair', () => {
  for (const entry of HOMES) {
    const styles = LEGACY_STYLES[entry.variant.family];
    const worn = styles.map((_, index) => placed(entry, 4242, { lg: index + 1 }));
    worn.push(...withLooks([{ ...entry.variant, id: 1001, x: 0, y: 0, z: 0, rot: 0, hp: 1, ws: 99, skin: 'design:m2', wd: [15, 0, 0, 2] }]));
    for (const piece of worn) for (const port of pairOf(variantMounts(piece))) assert.ok(seated(buildRecipe(piece, 0.1).ops, port.position, port.normal), `${entry.id} ${piece.lg ?? 'skin'} ${port.type}`);
  }
});

test('a generator feeds a middle power port and its line passes', () => {
  for (const entry of HOMES) {
    const home = { ...placed(entry, 7), id: PIECE_ID_BASE, lk: undefined, le: undefined };
    const power = { ...basicById('power').variant, id: PIECE_ID_BASE + 1, x: 0, y: 2, z: 0, rot: 3 };
    const base = serviceBase([home, power]);
    const target = pairOf(variantMounts(home)).find((port) => port.type === 'power');
    const passing = variantMounts(power).filter((port) => port.type === 'power').some((port) => checkWiring(base, { connections: [{ type: 'power', a: { module: power.id, index: port.index }, b: { module: home.id, index: target.index } }], cuts: [] }).connections[0].ok);
    assert.ok(passing, entry.id);
  }
});

test('every middle port look prints as one watertight piece that passes', async () => {
  const { getSolids } = await import('./helpers.js');
  const { meshStats } = await import('../js/core/meshtools.js');
  const { checkPrintability } = await import('../js/core/printability.js');
  const solids = await getSolids();
  const picked = new Map();
  for (const entry of HOMES) {
    for (const seed of SEEDS) {
      const { kit } = buildRecipe(placed(entry, seed), 0.1);
      const key = `${entry.id}/${kit.homePlan ? kit.homePlan.entrance : kit.studioPlan.canopy}`;
      if (!picked.has(key)) picked.set(key, placed(entry, seed));
    }
    picked.set(`${entry.id}/legacy`, placed(entry, 4242, { lg: 1 }));
  }
  for (const [key, piece] of picked) {
    const { solid, parts } = solids.buildVariant(piece, { connectors: true });
    assert.equal(parts, 1, `${key} parts`);
    assert.equal(meshStats({ positions: solid.positions, index: solid.index }).watertight, true, `${key} watertight`);
    const check = checkPrintability(solid, { pieces: parts });
    assert.equal(check.status, 'pass', `${key}: ${JSON.stringify(check.rules)}`);
  }
});
