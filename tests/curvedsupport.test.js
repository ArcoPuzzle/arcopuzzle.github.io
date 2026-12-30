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

test('its look follows the load and the wall, each a closed solid with a full flat top under a load', async () => {
  const solids = await getSolids();
  const wall = { ...piece('housing', '1x1', 2, 1, 0, 0), id: 1 };
  const curve = { ...at(CURVE, 0, 0, 0, 2), id: 2, lk: 7 };
  const load = { ...piece('housing', '1x1', 1, 0, 0, 2), id: 3 };
  const fitted = (modules) => fitModules(modules).find((instance) => instance.id === 2);
  const looks = [fitted([wall, curve]), fitted([wall, curve, load]), fitted([curve]), fitted([curve, load])];
  assert.deepEqual(looks.map(({ ld, pl }) => [ld, pl]), [[undefined, undefined], [1, undefined], [undefined, 1], [1, 1]]);
  assert.equal(new Set(looks.map(meshKey)).size, 4);
  for (const long of [false, true]) {
    for (const look of looks) {
      const built = solids.buildVariant(long ? { ...look, fp: '1x2' } : look);
      const text = `${long} ${meshKey(look)}`;
      assert.ok(built.render.positions.length > 0, text);
      const print = checkPrintability(built.solid, { pieces: built.parts });
      assert.equal(print.status, 'pass', `${text} ${JSON.stringify(print.rules)}`);
      if (!look.ld) continue;
      // Flat bearing top: points at the full height reach every edge of the footprint
      const tops = [];
      for (let index = 0; index < built.render.positions.length; index += 3) if (Math.abs(built.render.positions[index + 2] - 2 * STORY_MM) < 1e-3) tops.push(built.render.positions[index]);
      assert.ok(Math.min(...tops) < 0.5 && Math.max(...tops) > CELL_MM * (long ? 2 : 1) - 0.5, text);
    }
  }
});

test('its description says it carries and stands alone', () => {
  assert.equal(pieceAbout(CURVE), COPY.pieceAbout.buttress);
  assert.match(pieceAbout(CURVE), /flat top.*stands alone/);
  assert.ok(roleLines(CURVE).includes(COPY.pieceAbout.buttress));
  assert.equal(pieceAbout(basicById('home').variant), '');
});
