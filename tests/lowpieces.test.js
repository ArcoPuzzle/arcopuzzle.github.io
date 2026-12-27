import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTIVE_MODULES, LOW_PIECE_SHARE, STORY_MM } from '../js/config.js';
import { festiveVariant, FESTIVE_MODULE_IDS } from '../js/core/festive.js';
import { FAMILIES, normalizeVariant, canSupport, defaultPlacement } from '../js/core/catalog.js';
import { buildRecipe } from '../js/core/recipes.js';
import { boundsOf } from '../js/core/facefit.js';
import { checkPlacement } from '../js/core/placement.js';
import { worldFromModules } from '../js/core/grid.js';

const SEEDS = [1, 7, 4321]; // looks checked per piece
const variantOf = (fv, seed = 4321) => normalizeVariant(festiveVariant(fv, seed));
const placed = (fv, id, x, y, z = 0) => ({ ...variantOf(fv), id, x, y, z, rot: 0 });
const plainPiece = (family, id, x, y, z = 0) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });

// A shape's bounds; a square frustum by its corners
const reach = (shape) => {
  if (shape.kind === 'cyl' && shape.sides === 4) {
    const half = Math.max(shape.radiusLow, shape.radiusHigh) / Math.SQRT2;
    return { min: [shape.center[0] - half, shape.center[1] - half, shape.from], max: [shape.center[0] + half, shape.center[1] + half, shape.to] };
  }
  return boundsOf(shape);
};
const drawnTop = (variant) => Math.max(...buildRecipe(variant).ops.filter((op) => !op.cut).map((op) => reach(op.shape).max[2]));
const share = (variant) => drawnTop(variant) / (variant.h * STORY_MM);

test('a festive piece is low exactly when its look stops short of a full story', () => {
  for (const fv of FESTIVE_MODULE_IDS) {
    // A piece on a family that carries nothing needs no flag
    if (!FAMILIES[FESTIVE_MODULES[fv].family].stack) {
      assert.equal(canSupport(variantOf(fv)), false, `${fv} carries nothing`);
      continue;
    }
    const low = SEEDS.some((seed) => share(variantOf(fv, seed)) < LOW_PIECE_SHARE);
    assert.equal(!!FESTIVE_MODULES[fv].low, low, `${fv} low flag matches its look`);
  }
});

test('every plain family that carries draws to its full story height', () => {
  for (const [id, family] of Object.entries(FAMILIES)) {
    if (!family.stack || family.disabled) continue;
    for (const seed of SEEDS) {
      const variant = normalizeVariant({ family: id, fp: family.footprints[0], h: 1, seed, mask: 15, roof: false });
      assert.ok(share(variant) >= LOW_PIECE_SHARE, `${id} seed ${seed}`);
    }
  }
});

test('a low piece carries nothing but keeps its placement kind', () => {
  for (const fv of FESTIVE_MODULE_IDS.filter((id) => FESTIVE_MODULES[id].low)) {
    const variant = variantOf(fv);
    assert.equal(canSupport(variant), false, fv);
    const { fv: unused, ...plain } = variant;
    assert.equal(defaultPlacement(variant), defaultPlacement(plain), `${fv} is not made a cap`);
  }
  assert.equal(canSupport(variantOf('hearth')), true, 'a full height festive piece still carries');
});

test('nothing may be placed on a low piece, and a low piece may not go under one', () => {
  const stand = placed('cocoastand', 1, 0, 0);
  const lights = placed('stringlights', 2, 0, 0, 1);
  const onStand = checkPlacement(worldFromModules([stand]), lights);
  assert.deepEqual([onStand.ok, onStand.reason], [false, 'Nothing can sit on that part']);
  const hearth = placed('hearth', 1, 0, 0);
  assert.equal(checkPlacement(worldFromModules([hearth]), lights).ok, true, 'string lights on a hearth');
  const under = checkPlacement(worldFromModules([lights]), stand);
  assert.deepEqual([under.ok, under.reason], [false, 'Something rests on this spot']);
  assert.equal(checkPlacement(worldFromModules([stand]), plainPiece('housing', 3, 1, 0)).ok, true, 'a neighbour beside it');
});

test('the cocoa stand stays inside its side clear', () => {
  for (const seed of SEEDS) {
    const { ops, kit } = buildRecipe(variantOf('cocoastand', seed));
    for (const op of ops.filter((entry) => !entry.cut)) {
      const box = reach(op.shape);
      assert.ok(box.min[0] >= kit.clear - 1e-6 && box.min[1] >= kit.clear - 1e-6, `${op.group} starts inside the clear`);
      assert.ok(box.max[0] <= kit.W - kit.clear + 1e-6 && box.max[1] <= kit.D - kit.clear + 1e-6, `${op.group} ends inside the clear`);
    }
  }
});

test('the hearth roof sits square on its walls', () => {
  const { ops } = buildRecipe(variantOf('hearth'));
  const walls = reach(ops[0].shape);
  const roof = ops.find((op) => op.shape.kind === 'cyl' && op.shape.sides === 4 && !op.cut);
  const box = reach(roof.shape);
  for (const axis of [0, 1]) {
    assert.ok(Math.abs(box.min[axis] - walls.min[axis]) < 1e-6, `roof starts at the wall on axis ${axis}`);
    assert.ok(Math.abs(box.max[axis] - walls.max[axis]) < 1e-6, `roof ends at the wall on axis ${axis}`);
  }
  assert.ok(Math.abs(roof.shape.from - walls.max[2]) < 1e-6, 'roof rests on the wall top');
});
