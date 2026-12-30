import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL_MM, STORY_MM, POOL_RADIUS_MM } from '../js/config.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { instancePose, poseApply, poseUndo, worldFromModules } from '../js/core/grid.js';
import { INSET, packProfiles } from '../js/core/profiles.js';
import { isHung } from '../js/core/placement.js';
import { fitModules } from '../js/core/amenityfit.js';
import { pieceVariant } from '../js/core/owned.js';
import { balconyLook } from '../js/core/balconydecor.js';
import { balconyFixture } from '../js/core/balconylamp.js';
import { lightPlan } from '../js/core/lights.js';
import { getSolids } from './helpers.js';

// Balconies meet their wall, and their lights hold on to something
const TOWER = { ...normalizeVariant({ family: 'housing', fp: '2x2', h: 4, seed: 5, mask: 15 }), id: 1, x: 0, y: 0, z: 0, rot: 0 };
const PLAIN = normalizeVariant({ family: 'balcony', fp: '1x2', h: 1, seed: 5, mask: 15 });
const seedOf = (look) => Array.from({ length: 50 }, (unused, seed) => seed).find((seed) => balconyLook(seed) === look);
const owned = (look, fp = '1x2') => pieceVariant({ family: 'balcony', fp, seed: seedOf(look) });
// Along each side of the tower: cell, turns, world axis, outward step
const SIDES_OF_TOWER = [[2, 0, 1, 0, 1], [2, 0, 3, 0, 1], [-1, 0, 1, 0, -1], [0, 2, 0, 1, 1], [0, -1, 0, 1, -1], [0, -1, 2, 1, -1]];
const hung = (shape, [x, y, rot], z) => ({ ...shape, id: 2, x, y, z, rot });

// Least distance from a drawn or printed mesh to the tower's cell edge, at the slab
function gapTo(positions, instance, axis, step) {
  const pose = instancePose(instance);
  const edge = step > 0 ? 2 * CELL_MM : 0;
  let least = Infinity;
  for (let at = 0; at < positions.length; at += 3) {
    if (positions[at + 2] > 3.01) continue;
    const point = poseApply(pose, positions[at], positions[at + 1], 0);
    least = Math.min(least, (point[axis] - edge) * step);
  }
  return least;
}

test('a balcony reaches its wall on every side, turn and floor, drawn and printed', async () => {
  const solids = await getSolids();
  for (const shape of [PLAIN, owned(0), owned(1), owned(2)]) {
    for (const spot of SIDES_OF_TOWER) {
      for (const z of [1, 3]) {
        const list = [TOWER, hung(shape, spot, z)];
        assert.ok(isHung(worldFromModules(list), list[1]));
        const fitted = fitModules(list)[1];
        const drawn = solids.buildVariant(fitted, { edges: false });
        const print = solids.buildVariant(fitted, { render: false, edges: false });
        for (const positions of [drawn.render.positions, print.solid.positions]) assert.ok(Math.abs(gapTo(positions, fitted, spot[3], spot[4]) - 0.1) < 0.02, `${spot} floor ${z}`);
      }
    }
  }
});

test('the slab fills a set back wall, drawn only', async () => {
  const solids = await getSolids();
  const tower = { ...TOWER, prof: packProfiles([INSET, 0, 0, 0]) };
  const fitted = fitModules([tower, hung(PLAIN, SIDES_OF_TOWER[0], 2)])[1];
  assert.equal(fitted.hf.length, 2, 'one strip per cell');
  assert.ok(gapTo(solids.buildVariant(fitted, { edges: false }).render.positions, fitted, 0, 1) < -2.9);
  assert.ok(gapTo(solids.buildVariant(fitted, { render: false, edges: false }).solid.positions, fitted, 0, 1) > 0);
});

const fixtureOf = (list) => balconyFixture(worldFromModules(list), list.at(-1));

test('each look holds its light on something fitting', () => {
  for (const spot of SIDES_OF_TOWER) {
    const kinds = [PLAIN, owned(0), owned(1), owned(2)].map((shape) => {
      const instance = hung(shape, spot, 2);
      const fixture = fixtureOf([TOWER, instance]);
      const pose = instancePose(instance);
      const [x, y] = poseUndo(pose, fixture.bulb[0], fixture.bulb[1]);
      assert.ok(x > 0 && x < 2 * CELL_MM && y > 0 && y < CELL_MM, 'over its own balcony');
      assert.ok(fixture.bulb[2] > pose.z + 8 && fixture.bulb[2] < pose.z + STORY_MM, 'inside its story');
      assert.ok(fixture.pool.radius < POOL_RADIUS_MM, 'the pool stays on the deck');
      if (fixture.kind === 'post') assert.equal(fixture.base[2], pose.z + 8.5, 'stands on the railing');
      if (fixture.kind === 'down') {
        const edge = spot[4] > 0 ? 2 * CELL_MM : 0;
        const off = (fixture.wall[spot[3]] - edge) * -spot[4];
        assert.ok(off <= 0 && off >= -0.5, 'plate on the wall front');
      }
      return fixture.kind;
    });
    assert.deepEqual(kinds, ['down', 'post', 'hang', 'hang'], String(spot));
  }
});

test('on a roof with no wall a plain balcony has a post lamp', () => {
  assert.equal(fixtureOf([TOWER, { ...PLAIN, id: 2, x: 0, y: 0, z: 4, rot: 0 }]).kind, 'post');
  assert.equal(fixtureOf([TOWER, { ...owned(0), id: 2, x: 0, y: 0, z: 4, rot: 0 }]).kind, 'post');
});

test('the light still needs no power and lights the same cells', () => {
  const instance = { ...hung(owned(1), SIDES_OF_TOWER[0], 2), fx: { lamp: 1.5 } };
  const [source] = lightPlan([TOWER, instance], null).sources;
  assert.ok(source.lit);
  assert.equal(source.radius, 1.5);
  assert.deepEqual(source.point, [62.5, 25, 75]);
  assert.equal(source.fixture.kind, 'hang');
});
