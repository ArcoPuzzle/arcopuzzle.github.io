import test from 'node:test';
import assert from 'node:assert/strict';
import { createBuild } from '../js/core/build.js';
import { basicPieces } from '../js/core/arcology.js';
import { stampLook, stampMiddle, withLooks, wornSkin } from '../js/core/basiclooks.js';
import { meshKey } from '../js/core/amenityfit.js';
import { variantKey } from '../js/core/grid.js';
import { FRONTAGE_REASON, SKIN_FACE_REASON } from '../js/core/frontage.js';
import { wornShape } from '../js/core/skinfit.js';
import { normalizeVariant } from '../js/core/catalog.js';

// A saved Home design with a balcony
const BALCONY = normalizeVariant({ family: 'housing', fp: '1x1', h: 1, seed: 1021749643, mask: 12, roof: true, prof: 384, jb: 1, xp: 1 });
const basic = (id) => basicPieces().find((entry) => entry.id === id).variant;
const stamp = (instance) => ({ ...stampLook(instance), ...stampMiddle(instance) });
const looks = (instance) => meshKey(withLooks([instance])[0]);
const HOME = basic('home');
const WORN = { skin: variantKey(BALCONY), ws: BALCONY.seed >>> 0, wd: wornShape(HOME, BALCONY) };
const builder = () => {
  const build = createBuild([], { cap: Infinity });
  build.setRules({ stamp });
  return build;
};
const byId = (build, id) => build.modules.find((instance) => instance.id === id);

test('another copy of a piece with a skin wears the same skin wherever it stands', () => {
  const sources = [{ ...HOME, ...WORN, look: 5 }, { ...basic('slab'), lg: 1, look: 7 }, { ...HOME, lg: 2, look: 11 }, { ...HOME, lg: 2, look: 11, hp: 1 }];
  for (const source of sources) {
    for (const [x, y] of [[0, 0], [3, -2], [-4, 1], [2, 4]]) {
      const build = builder();
      const worn = wornSkin(source);
      const ghost = build.ghostCell(source, x, y, 0, { worn });
      assert.equal(looks({ ...ghost.instance, hp: source.hp }), looks(source), 'the ghost shows it');
      const placed = byId(build, build.place(ghost.instance, worn).id);
      assert.equal(looks(placed), looks(source), `${source.family} at ${x},${y}`);
      assert.deepEqual([placed.skin, placed.lg, placed.hp], [source.skin, source.lg, source.hp]);
      assert.equal(variantKey(placed), variantKey(source), 'the same piece and price');
    }
  }
});

test('a piece on its own look still gets a fresh one', () => {
  assert.equal(wornSkin({ ...HOME, look: 5, lg: 0 }), null);
  assert.equal(wornSkin({ ...HOME, look: 5 }), null);
  const build = builder();
  const placed = byId(build, build.place({ ...HOME, look: 5, x: 2, y: 1, z: 0, rot: 0 }, null).id);
  assert.deepEqual([placed.look, placed.skin], [stampLook(placed).look, undefined]);
});

test('a copied skin with a balcony is refused where that face is blocked', () => {
  const build = builder();
  build.setRules({ stamp, arcology: true });
  build.place({ ...HOME, x: 0, y: 0, z: 0, rot: 0 });
  const [near, far] = [build.ghostCell(HOME, 1, 0, 0, { worn: WORN }), build.ghostCell(HOME, 4, 0, 0, { worn: WORN })];
  assert.deepEqual([near.ok, far.ok], [false, true]);
  assert.ok([FRONTAGE_REASON, SKIN_FACE_REASON].includes(near.reason));
  assert.equal(build.place(near.instance, WORN).ok, false);
});
