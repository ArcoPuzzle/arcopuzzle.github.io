import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL_MM, STORY_MM, PIECE_ID_BASE } from '../js/config.js';
import { basicById, coreInstance, arcologyPuzzle } from '../js/core/arcology.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { toBody, worldFromModules, variantKey } from '../js/core/grid.js';
import { createBuild } from '../js/core/build.js';
import { checkPlacement } from '../js/core/placement.js';
import { checkStability } from '../js/core/stability.js';
import { runChecks } from '../js/core/checks.js';
import { validateLayout } from '../js/core/puzzle.js';
import { simulate } from '../js/core/physics.js';
import { fitModules, meshKey } from '../js/core/amenityfit.js';
import { LEAN_REASON } from '../js/core/climbs.js';
import { checkPrintability } from '../js/core/printability.js';
import { COPY } from '../js/ui/copy.js';
import { roleLines } from '../js/ui/piecedetails.js';
import { pieceAbout } from '../js/ui/cards.js';
import { getRapier, getSolids } from './helpers.js';

// Run S1: curved supports carry pieces and stand alone, in the Arcology and the Sandbox
const CURVE = basicById('curve').variant;
const piece = (family, fp, h, x, y, z, rot = 0) => ({ ...normalizeVariant({ family, fp, h, seed: 5, mask: 15, roof: false }), x, y, z, rot });
const at = (variant, x, y, z = 0, rot = 0) => ({ ...variant, x, y, z, rot });
function arcologyBuild() {
  const core = coreInstance([-4, -4]);
  const build = createBuild([core], { cap: Infinity });
  build.setRules({ locked: new Set([core.id]), keepMasks: true, idBase: PIECE_ID_BASE, cutLines: true, arcology: true });
  return build;
}
const puzzleBuild = () => {
  const build = createBuild();
  build.setRules({ idBase: PIECE_ID_BASE });
  return build;
};
const put = (build, spec) => {
  const result = build.place(spec);
  assert.ok(result.ok, `${spec.family}: ${result.reason}`);
  return result.id;
};

test('a curved support stands alone and carries a module, a bridge end and a balcony', async () => {
  const RAPIER = await getRapier();
  for (const make of [arcologyBuild, createBuild]) {
    for (const top of [piece('housing', '1x1', 2, 0, 0, 2), piece('balcony', '1x1', 1, 0, 0, 2)]) {
      const build = make();
      put(build, at(CURVE, 0, 0));
      put(build, top);
      assert.equal(checkStability(build.modules.map(toBody)).status, 'pass', top.family);
      assert.equal(runChecks(build.modules, { freeBuild: true }).placement, 'pass');
      assert.deepEqual(simulate(RAPIER, build.modules).fallen, []);
    }
    const build = make();
    put(build, at(CURVE, 0, 0));
    put(build, at(CURVE, 2, 0));
    put(build, at(basicById('bridge1').variant, 0, 0, 2));
    assert.equal(checkStability(build.modules.map(toBody)).status, 'pass', 'bridge');
  }
});

test('an overhang is stable with a curved support under it, and not without', () => {
  const tower = [piece('core', '1x1', 2, 0, 0, 0), piece('housing', '2x3', 1, 0, 0, 2)].map((instance, index) => ({ ...instance, id: index + 1 }));
  assert.notEqual(checkStability(tower.map(toBody)).status, 'pass');
  const held = [...tower, { ...at(CURVE, 2, 0), id: 3 }, { ...at(CURVE, 1, 1), id: 4 }];
  assert.equal(checkStability(held.map(toBody)).status, 'pass');
});

test('puzzles keep the old rules', () => {
  const build = puzzleBuild();
  assert.equal(build.place(at(CURVE, 0, 0)).reason, LEAN_REASON);
  put(build, piece('housing', '1x1', 2, 1, 0, 0));
  put(build, at(CURVE, 0, 0, 0, 2));
  assert.equal(build.place(piece('housing', '1x1', 1, 0, 0, 2)).ok, false);
  assert.equal(build.place(at(CURVE, 1, 0, 2)).ok, false, 'ground only');
});

test('the Arcology scorer accepts a support alone and under a load; other puzzles do not', () => {
  const home = basicById('home');
  const puzzle = { ...arcologyPuzzle({ seed: 1, groups: [], residents: [], core: [-4, -4] }) };
  const layout = { pieces: [{ key: variantKey(CURVE), cell: [0, 0, 0], rot: 0 }, { key: home.key, cell: [0, 0, 2], rot: 0 }], residents: {} };
  assert.deepEqual(validateLayout(puzzle, layout).problems, []);
  assert.ok(validateLayout({ ...puzzle, id: 'daily' }, layout).problems.includes('placement'));
});

test('a held support still turns to a wall beside it, and stands anywhere else as it is', () => {
  const build = arcologyBuild();
  put(build, piece('housing', '1x1', 2, 1, 0, 0));
  assert.equal(build.ghostCell(CURVE, 0, 0, 0).instance.rot, 2, 'toward the wall');
  const alone = build.ghostCell(CURVE, 3, 3, 1);
  assert.ok(alone.ok && alone.instance.rot === 1);
  assert.ok(build.ghostCell(CURVE, 1, 0, 0).ok, 'on a roof');
});

test('a loaded support stays when its wall goes; a bare one goes with it', () => {
  const build = createBuild();
  const wall = put(build, piece('housing', '1x1', 2, 1, 0, 0));
  const loaded = put(build, at(CURVE, 0, 0, 0, 2));
  const bare = put(build, at(CURVE, 2, 0, 0, 0));
  put(build, piece('housing', '1x1', 1, 0, 0, 2));
  assert.deepEqual(build.removalOf([wall]).sort(), [wall, bare].sort());
  assert.ok(build.remove([wall]).ok);
  assert.equal(build.remove([loaded]).ok, false, 'the home rests on it');
});

// Area of a closed mesh cut level at a height
function areaAt({ solid: { positions, index } }, height) {
  let twice = 0;
  for (let face = 0; face < index.length; face += 3) {
    const corners = [0, 1, 2].map((corner) => Array.from(positions.slice(index[face + corner] * 3, index[face + corner] * 3 + 3)));
    let up = null;
    let down = null;
    for (let corner = 0; corner < 3; corner++) {
      const [from, to] = [corners[corner], corners[(corner + 1) % 3]];
      if (from[2] < height === to[2] < height) continue;
      const share = (height - from[2]) / (to[2] - from[2]);
      const point = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      if (from[2] < height) up = point;
      else down = point;
    }
    if (up && down) twice += up[0] * down[1] - down[0] * up[1];
  }
  return Math.abs(twice / 2);
}

test('under a load only its top flares, and the rest is the plain support', async () => {
  const solids = await getSolids();
  const wall = { ...piece('housing', '1x1', 2, 1, 0, 0), id: 1 };
  const curve = { ...at(CURVE, 0, 0, 0, 2), id: 2, lk: 7 };
  const load = { ...piece('housing', '1x1', 1, 0, 0, 2), id: 3 };
  const fitted = (modules) => fitModules(modules).find((instance) => instance.id === 2);
  const looks = [fitted([wall, curve]), fitted([wall, curve, load]), fitted([curve]), fitted([curve, load])];
  assert.deepEqual(looks.map(({ ld, pl }) => [ld, pl]), [[undefined, undefined], [1, undefined], [undefined, 1], [1, 1]]);
  assert.equal(new Set(looks.map(meshKey)).size, 4);
  for (const fp of ['1x1', '1x2']) {
    for (const h of [1, 2, 3, 4]) {
      for (const [bare, loaded] of [[looks[0], looks[1]], [looks[2], looks[3]]]) {
        const text = `${fp} ${h} ${meshKey(loaded)}`;
        const [plain, carrying] = [bare, loaded].map((look) => solids.buildVariant({ ...look, fp, h }));
        for (const built of [plain, carrying]) {
          const print = checkPrintability(built.solid, { pieces: built.parts });
          assert.equal(print.status, 'pass', `${text} ${JSON.stringify(print.rules)}`);
        }
        const height = h * STORY_MM;
        // The lower 75% is the plain support, slice for slice
        for (let share = 0.02; share < 0.75; share += 0.06) {
          assert.ok(Math.abs(areaAt(plain, share * height) - areaAt(carrying, share * height)) < 0.01, `${text} at ${share.toFixed(2)}`);
        }
        const top = areaAt(carrying, height - 0.5);
        assert.ok(top > 2 * areaAt(plain, height - 0.5) && top <= CELL_MM * CELL_MM * (fp === '1x2' ? 2 : 1), `${text} top ${top}`);
      }
    }
  }
});

test('its description says it carries and stands alone', () => {
  assert.equal(pieceAbout(CURVE), COPY.pieceAbout.buttress);
  assert.match(pieceAbout(CURVE), /flat top.*stands alone/);
  assert.ok(roleLines(CURVE).includes(COPY.pieceAbout.buttress));
  assert.equal(pieceAbout(basicById('home').variant), '');
});
