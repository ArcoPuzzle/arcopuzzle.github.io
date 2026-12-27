import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTIVE_MODULES } from '../js/config.js';
import { festiveVariant, FESTIVE_MODULE_IDS } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { buildRecipe } from '../js/core/recipes.js';
import { variantMounts } from '../js/core/mounts.js';
import { boundsOf } from '../js/core/facefit.js';
import { GROUPS } from '../js/core/palette.js';
import { meshStats } from '../js/core/meshtools.js';
import { getSolids } from './helpers.js';

const SEEDS = [1, 31, 4321]; // looks checked per piece
const REACH_MM = 1; // furthest a detail may stand past the footprint
const PORT_FACE_MM = 0.3; // a port's own face stays open this close to its middle
const variantOf = (fv, seed) => normalizeVariant(festiveVariant(fv, seed));
const drawnRecipe = (variant) => buildRecipe(variant, undefined, { dress: true, forms: true, ports: variantMounts(variant) });
// A square frustum by its corners, not its round reach
const reach = (shape) => {
  if (shape.kind !== 'cyl' || shape.sides !== 4) return boundsOf(shape);
  const half = Math.max(shape.radiusLow, shape.radiusHigh) / Math.SQRT2;
  return { min: [shape.center[0] - half, shape.center[1] - half, shape.from], max: [shape.center[0] + half, shape.center[1] + half, shape.to] };
};

test('every festive piece prints as one watertight solid', async () => {
  const solids = await getSolids();
  for (const fv of FESTIVE_MODULE_IDS) {
    for (const seed of SEEDS) {
      const built = solids.buildVariant(variantOf(fv, seed), { edges: false });
      const stats = meshStats(built.solid);
      assert.ok(stats.watertight && stats.volume > 0, `${fv} ${seed} watertight`);
      assert.equal(built.parts, 1, `${fv} ${seed} is one piece`);
    }
  }
});

test('drawn details stay by the footprint and under the full height', () => {
  for (const fv of FESTIVE_MODULE_IDS) {
    const { ops, kit } = drawnRecipe(variantOf(fv, 4321));
    for (const op of ops.filter((entry) => !entry.cut)) {
      const { min, max } = reach(op.shape);
      const at = `${fv} ${op.group} ${JSON.stringify({ min, max })}`;
      assert.ok(max[2] <= kit.H + 0.01 && min[2] >= -0.31, `height ${at}`);
      assert.ok(min[0] >= -REACH_MM && min[1] >= -REACH_MM && max[0] <= kit.W + REACH_MM && max[1] <= kit.D + REACH_MM, `footprint ${at}`);
    }
  }
});

test('no small detail covers a port', () => {
  for (const fv of FESTIVE_MODULE_IDS) {
    for (const seed of SEEDS) {
      const variant = variantOf(fv, seed);
      const plain = new Set(buildRecipe(variant).ops.map((op) => JSON.stringify(op)));
      const extra = drawnRecipe(variant).ops.filter((op) => !op.cut && !plain.has(JSON.stringify(op)) && op.group !== 'snowStub');
      for (const port of variantMounts(variant)) {
        const front = port.position.map((value, axis) => value + port.normal[axis] * PORT_FACE_MM);
        for (const op of extra) {
          const { min, max } = boundsOf(op.shape);
          assert.ok(![0, 1, 2].every((axis) => front[axis] > min[axis] && front[axis] < max[axis]), `${fv} ${seed} ${op.group} on its ${port.type} port`);
        }
      }
    }
  }
});

test('drawn-only details never change the printed body', async () => {
  const solids = await getSolids();
  for (const fv of FESTIVE_MODULE_IDS) {
    const variant = variantOf(fv, 31);
    const printed = drawnRecipe(variant).ops.filter((op) => GROUPS[op.group][2] && !op.cut).length;
    assert.equal(printed, buildRecipe(variant).ops.filter((op) => GROUPS[op.group][2] && !op.cut).length, fv);
    assert.ok(solids.buildVariant(variant, { edges: false }).render.index.length > 0, `${fv} draws`);
  }
});

test('three mountains of cookies lie three ways', () => {
  const lies = SEEDS.map((seed) => JSON.stringify(buildRecipe(variantOf('cookies', seed)).ops));
  assert.equal(new Set(lies).size, SEEDS.length);
  assert.ok(FESTIVE_MODULES.cookies.low);
});
