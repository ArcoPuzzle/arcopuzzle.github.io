import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTIVE_MODULES, WARMTH_SOURCES } from '../js/config.js';
import { festiveVariant, FESTIVE_MODULE_IDS, festiveDemand, amenityTypeOf, warmthOf, festiveFirst } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { buildRecipe } from '../js/core/recipes.js';
import { variantMounts } from '../js/core/mounts.js';
import { lightPlan, lightRadius } from '../js/core/lights.js';
import { powerRole } from '../js/core/power.js';
import { rolesOf } from '../js/core/water.js';
import { warmthPlan, isWarm } from '../js/core/warmth.js';
import { variantKey } from '../js/core/grid.js';
import { boundsOf } from '../js/core/facefit.js';

const variantOf = (fv) => normalizeVariant(festiveVariant(fv, 4321));
const placed = (fv, id, x, y, z = 0) => ({ ...variantOf(fv), id, x, y, z, rot: 0 });
const plainPiece = (family, id, x, y, z = 0) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });

// A shape's bounds; a square frustum by its corners, not its round reach
const reach = (shape) => {
  if (shape.kind === 'cyl' && shape.sides === 4) {
    const half = Math.max(shape.radiusLow, shape.radiusHigh) / Math.SQRT2;
    return { min: [shape.center[0] - half, shape.center[1] - half, shape.from], max: [shape.center[0] + half, shape.center[1] + half, shape.to] };
  }
  return boundsOf(shape);
};

test('every festive module builds its own look and keeps its base family, footprint and height', () => {
  for (const fv of FESTIVE_MODULE_IDS) {
    const variant = variantOf(fv);
    assert.equal(variant.fv, fv);
    assert.equal(variant.family, FESTIVE_MODULES[fv].family);
    const { fv: unused, ...plain } = variant;
    const own = buildRecipe(variant);
    const base = buildRecipe(plain);
    assert.notDeepEqual(own.ops, base.ops, `${fv} has its own look`);
    assert.notEqual(variantKey(variant), variantKey(plain), `${fv} keeps its own key`);
    for (const op of own.ops) {
      const box = reach(op.shape);
      if (op.cut) continue;
      assert.ok(box.max[2] <= own.kit.H + 0.01, `${fv} stays inside its height`);
      assert.ok(box.min[0] >= -1 && box.min[1] >= -1 && box.max[0] <= own.kit.W + 1 && box.max[1] <= own.kit.D + 1, `${fv} stays inside its footprint`);
    }
  }
});

test('festive modules keep the base family ports, each built into the body, and milk and cookies get their service ports', () => {
  const near = (point, ops) => ops.some((op) => {
    const box = reach(op.shape);
    return [0, 1, 2].every((axis) => point[axis] >= box.min[axis] - 0.8 && point[axis] <= box.max[axis] + 0.8);
  });
  for (const fv of FESTIVE_MODULE_IDS) {
    const variant = variantOf(fv);
    const { fv: unused, ...plain } = variant;
    const own = variantMounts(variant);
    const types = own.map((port) => port.type).sort();
    const baseTypes = variantMounts(plain).map((port) => port.type).sort();
    if (fv === 'cookies') assert.deepEqual(types, ['power']);
    else if (fv === 'milk') assert.deepEqual(types, ['water-in']);
    else for (const type of new Set(baseTypes)) assert.ok(types.includes(type), `${fv} keeps its ${type} port`);
    const solids = buildRecipe(variant).ops.filter((op) => !op.cut);
    for (const port of own) assert.ok(near(port.position, solids), `${fv} ${port.type} port touches the body`);
  }
});

test('festive roles: lights and glare, own demand, amenity override, warmth', () => {
  assert.equal(lightRadius(placed('stringlights', 1, 0, 0)), FESTIVE_MODULES.stringlights.light);
  const rink = placed('icerink', 2, 0, 0);
  const plan = lightPlan([rink], null);
  const source = plan.sources.find((entry) => entry.module === 2);
  assert.ok(source && source.kind === 'floodlight' && source.lit, 'the ice rink is a floodlight for glare');
  assert.equal(source.radius, FESTIVE_MODULES.icerink.light);
  const cookies = placed('cookies', 3, 0, 0);
  const milk = placed('milk', 4, 0, 0);
  assert.equal(festiveDemand(cookies, 'power'), FESTIVE_MODULES.cookies.power);
  assert.equal(festiveDemand(milk, 'water'), FESTIVE_MODULES.milk.water);
  assert.ok(powerRole(cookies).demand >= FESTIVE_MODULES.cookies.power);
  assert.ok(rolesOf(milk, false).some((role) => role.kind === 'consumer' && role.demand >= FESTIVE_MODULES.milk.water));
  assert.equal(amenityTypeOf(cookies, 'barber'), null, 'cookies are no barber');
  assert.equal(amenityTypeOf(milk, 'foodstall'), null, 'milk is no food stall');
  assert.equal(amenityTypeOf(placed('cocoastand', 5, 0, 0), 'foodstall'), 'foodstall');
  assert.equal(amenityTypeOf(plainPiece('barber', 7, 0, 0), 'barber'), 'barber');
  assert.equal(festiveDemand(plainPiece('barber', 6, 0, 0), 'power'), 0, 'a plain barber is unchanged');
});

test('warmth reaches like a light range: festive heat sources, generator rooms and bathhouses', () => {
  for (const fv of ['hearth', 'chimneystack', 'boilerroom']) assert.equal(warmthOf(placed(fv, 1, 0, 0)), FESTIVE_MODULES[fv].warmth);
  assert.equal(warmthOf(plainPiece('generator', 1, 0, 0)), WARMTH_SOURCES.generator);
  assert.equal(warmthOf(plainPiece('bathhouse', 1, 0, 0)), WARMTH_SOURCES.bathhouse);
  assert.equal(warmthOf(plainPiece('housing', 1, 0, 0)), 0);
  const hearth = placed('hearth', 1, 0, 0);
  const close = plainPiece('housing', 2, 2, 0);
  const far = plainPiece('housing', 3, 4, 0);
  const warm = warmthPlan([hearth, close, far]);
  assert.ok(isWarm(warm, close), 'two cells from a hearth is warm');
  assert.ok(!isWarm(warm, far), 'four cells from a hearth is not');
  const mid = plainPiece('housing', 5, 3, 0);
  assert.ok(!isWarm(warmthPlan([hearth, mid]), mid), 'three cells from a hearth is not warm');
  const boiler = placed('boilerroom', 4, 0, 0);
  assert.ok(isWarm(warmthPlan([boiler, mid]), mid), 'a boiler room reaches three cells');
  assert.equal(warmthPlan([close, far]).cells.length, 0, 'no heat source, no warmth');
});

test('festive modules sit at the top of a tray, the rest keep their order', () => {
  const tray = [plainPiece('housing', 1, 0, 0), placed('hearth', 2, 0, 0), plainPiece('barber', 3, 0, 0), placed('igloo', 4, 0, 0)];
  assert.deepEqual(festiveFirst(tray).map((entry) => entry.id), [2, 4, 1, 3]);
});
