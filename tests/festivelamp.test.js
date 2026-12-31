import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTIVE_MODULES, FESTIVE_TRAIT_CLASHES, PIECE_TRAITS, CELL_MM, STORY_MM } from '../js/config.js';
import { rollTraits } from '../js/core/piecetraits.js';
import { festiveFixture } from '../js/core/festivelamp.js';
import { pieceVariant } from '../js/core/owned.js';
import { buildRecipe } from '../js/core/recipes.js';
import { variantMounts } from '../js/core/mounts.js';
import { groupAt } from '../js/core/kit.js';
import { instancePose, poseUndo } from '../js/core/grid.js';
import { AMENITY_IDS } from '../js/core/catalog.js';
import { liftedKey, ownedGroups, ownedBrickCost, cleanPlan } from '../js/core/arcology.js';

const IDS = Array.from({ length: 1500 }, (unused, order) => order + 1);
const KINDS = Object.entries(FESTIVE_MODULES).filter(([, own]) => !own.daily);
const rolls = (fv, id) => rollTraits({ family: FESTIVE_MODULES[fv].family, rarity: FESTIVE_MODULES[fv].rarity, id, fv });

test('a festive piece never carries a trait that goes against it, and still gets as many', () => {
  for (const [fv, barred] of Object.entries(FESTIVE_TRAIT_CLASHES)) {
    assert.ok(FESTIVE_MODULES[fv] && barred.every((trait) => PIECE_TRAITS[trait]), fv);
    const seen = new Set(IDS.flatMap((id) => rolls(fv, id)));
    for (const trait of barred) assert.ok(!seen.has(trait), `${fv} ${trait}`);
    for (const id of IDS.slice(0, 200)) assert.equal(rolls(fv, id).filter((trait) => PIECE_TRAITS[trait].tier === 'festive').length, 1);
  }
  assert.ok(FESTIVE_TRAIT_CLASHES.igloo.includes('emberglow'));
});

test('every festive piece that can have a Porch lamp holds it on its real wall or roof', () => {
  for (const [fv, own] of KINDS) {
    if (!IDS.some((id) => rolls(fv, id).includes('porchlamp'))) continue;
    for (const rot of [0, 1, 2, 3]) {
      const instance = { ...pieceVariant({ family: own.family, fp: own.fp, seed: 4, fv }), id: 1, x: 1, y: -2, z: 1, rot };
      const fixture = festiveFixture(instance);
      assert.ok(fixture && fixture.festive, `${fv} turn ${rot}`);
      const amenity = AMENITY_IDS.includes(instance.family);
      const shown = amenity ? { ...instance, mask: 15 } : instance;
      const { ops } = buildRecipe(shown, undefined, { dress: true, forms: true, ports: variantMounts(instance), display: amenity });
      const pose = instancePose(instance);
      const solid = ([x, y, z]) => !!groupAt(ops, [...poseUndo(pose, x, y), z - pose.z]);
      if (fixture.kind === 'wall') {
        const [dx, dy] = fixture.normal;
        const [x, y, z] = fixture.wall;
        assert.ok(solid([x - dx * 0.3, y - dy * 0.3, z]), `${fv} turn ${rot} wreath on the wall`);
      } else assert.ok(solid(fixture.base), `${fv} turn ${rot} post in the roof`);
      assert.ok(!solid(fixture.bulb), `${fv} turn ${rot} lantern in the open`);
    }
  }
});

test('the tree plaza stands two storeys and the Snow machine takes one cell, in plans saved before too', () => {
  const size = (fv) => [FESTIVE_MODULES[fv].fp, FESTIVE_MODULES[fv].h];
  assert.deepEqual([size('treeplaza'), size('snowmachine')], [['2x2', 2], ['1x1', 1]]);
  for (const fv of ['treeplaza', 'snowmachine']) {
    const own = FESTIVE_MODULES[fv];
    // A piece stored at the old footprint
    const [group] = ownedGroups([{ id: 9, family: own.family, fp: own.was.fp, seed: 77, rarity: own.rarity, fv }]);
    const parts = group.key.split(':');
    const old = [parts[0], own.was.fp, own.was.h, ...parts.slice(3)].join(':');
    assert.equal(liftedKey(old), group.key);
    assert.equal(liftedKey(group.key), group.key);
    assert.equal(cleanPlan({ pieces: [{ key: old, cell: [0, 0, 0], rot: 0 }], residents: {} }).pieces[0].key, group.key);
    assert.ok(ownedBrickCost(group.variant, own.rarity) <= ownedBrickCost({ ...group.variant, fv: undefined, ...own.was }, own.rarity), 'never dearer than before');
    const { ops } = buildRecipe(group.variant, undefined, { dress: true, forms: true });
    const tops = ops.filter((op) => !op.cut && op.shape.max).map((op) => op.shape.max[2]);
    assert.ok(Math.max(...tops) <= own.h * STORY_MM && CELL_MM > 0);
  }
  assert.equal(liftedKey('terrace:2x2:1:77:0:0'), 'terrace:2x2:1:77:0:0');
});
