import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL_MM, PIECE_ID_BASE, STORY_MM } from '../js/config.js';
import { basicById, coreInstance, arcologyPuzzle } from '../js/core/arcology.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { toBody, worldFromModules, variantKey, instancePose, poseApply } from '../js/core/grid.js';
import { createBuild } from '../js/core/build.js';
import { isHung } from '../js/core/placement.js';
import { checkStability, quickStable } from '../js/core/stability.js';
import { runChecks } from '../js/core/checks.js';
import { validateLayout } from '../js/core/puzzle.js';
import { simulate } from '../js/core/physics.js';
import { fitModules, meshKey } from '../js/core/amenityfit.js';
import { checkPrintability } from '../js/core/printability.js';
import { archInner } from '../js/core/pieces.js';
import { DECK_MM, balconyPlan } from '../js/core/balconyplan.js';
import { needsOf } from '../js/core/needs.js';
import { COPY } from '../js/ui/copy.js';
import { pieceAbout } from '../js/ui/cards.js';
import { getRapier, getSolids } from './helpers.js';

// Run S1: balconies on walls, in the Arcology and the Sandbox
const CURVE = basicById('curve').variant;
const variant = (family, fp, h) => normalizeVariant({ family, fp, h, seed: 5, mask: 15, roof: false });
const at = (shape, x, y, z = 0, rot = 0) => ({ ...shape, x, y, z, rot });
const BALCONY = variant('balcony', '1x2', 1);
const TOWER = at(variant('housing', '2x2', 4), 0, 0);
const ALONG = at(BALCONY, 2, 0, 2, 1);
const OUT = at(BALCONY, 2, 0, 2, 0);
function arcologyBuild() {
  const core = coreInstance([-4, -4]);
  const build = createBuild([core], { cap: Infinity });
  build.setRules({ locked: new Set([core.id]), keepMasks: true, idBase: PIECE_ID_BASE, cutLines: true, arcology: true });
  return build;
}
const put = (build, spec) => {
  const result = build.place(spec);
  assert.ok(result.ok, `${spec.family}: ${result.reason}`);
  return result.id;
};
const statusOf = (build) => checkStability(build.modules.map(toBody)).status;

test('along a wall a balcony needs nothing under it, at every floor above the ground, one over another', async () => {
  const RAPIER = await getRapier();
  for (const make of [arcologyBuild, createBuild]) {
    const build = make();
    put(build, TOWER);
    for (const z of [1, 2, 3]) put(build, { ...ALONG, z });
    assert.equal(statusOf(build), 'pass');
    assert.ok(quickStable(build.modules.map(toBody)));
    assert.equal(runChecks(build.modules, { freeBuild: true }).placement, 'pass');
    assert.deepEqual(simulate(RAPIER, build.modules).fallen, []);
  }
});

test('pointing out it needs a support under the cell by the wall, and says so', async () => {
  const RAPIER = await getRapier();
  const build = arcologyBuild();
  put(build, TOWER);
  assert.match(build.place(OUT).reason, /support under the cell next to the wall/);
  put(build, at(CURVE, 3, 0));
  assert.match(build.place(OUT).reason, /support under the cell next to the wall/, 'a support under the outer cell only');
  const near = put(build, at(CURVE, 2, 0, 0, 2));
  build.remove([build.modules.find((instance) => instance.x === 3).id]);
  const balcony = put(build, OUT);
  assert.equal(statusOf(build), 'pass');
  assert.deepEqual(simulate(RAPIER, build.modules).fallen, []);
  assert.equal(build.remove([near]).ok, false, 'the balcony needs it');
  assert.ok(build.remove([near, balcony]).ok);
});

test('it needs a wall or a roof, and its wall stays while it hangs there', () => {
  const build = createBuild();
  const tower = put(build, TOWER);
  assert.match(build.place({ ...ALONG, x: 3 }).reason, /roof under every cell, or a full wall/);
  put(build, at(variant('pilotis', '1x1', 2), 0, 3));
  assert.equal(build.place(at(variant('balcony', '1x1', 1), 1, 3, 1)).ok, false, 'pilotis have no wall');
  const balcony = put(build, ALONG);
  assert.equal(build.remove([tower]).ok, false);
  assert.ok(build.remove([tower, balcony]).ok);
  put(build, TOWER);
  put(build, at(BALCONY, 0, 0, 4));
});

test('nothing stands on a wall balcony, and garden and tree under one stay as they were', () => {
  const build = createBuild();
  put(build, TOWER);
  put(build, at(variant('planter', '1x1', 1), 2, 0));
  put(build, ALONG);
  assert.equal(build.place(at(variant('housing', '1x1', 1), 2, 0, 3)).ok, false);
  assert.equal(runChecks(build.modules, { freeBuild: true }).placement, 'pass');
  put(build, at(variant('planter', '1x1', 1), 2, 1));
});

test('a balcony on a leaning tower falls with it, and adds its weight to it', () => {
  const list = [at(variant('core', '1x1', 1), 0, 0), at(variant('housing', '2x3', 2), 0, 0, 1), at(BALCONY, 0, 2, 2)].map((instance, index) => ({ ...instance, id: index + 1 }));
  const result = checkStability(list.map(toBody));
  assert.equal(result.status, 'fail');
  assert.equal(result.modules.get(3).status, 'fail');
  assert.deepEqual(result.modules.get(3).supports, [2]);
});

test('the pointer on a wall offers that floor, either way round', () => {
  const build = arcologyBuild();
  put(build, TOWER);
  const along = build.ghostCell(BALCONY, 2, 0, 1, { level: 3 });
  assert.ok(along.ok && along.instance.z === 3);
  const out = build.ghostCell(BALCONY, 2, 0, 0, { level: 3 });
  assert.equal(out.instance.z, 3);
  assert.match(out.reason, /support under the cell next to the wall/);
  assert.equal(build.ghostCell(BALCONY, 2, 0, 1).instance.z, 0, 'on the ground by itself');
});

test('puzzles keep balconies on roofs', () => {
  const build = createBuild();
  build.setRules({ idBase: PIECE_ID_BASE });
  put(build, TOWER);
  assert.equal(build.place(ALONG).ok, false);
  assert.equal(build.ghostCell(BALCONY, 2, 0, 1, { level: 3 }).instance.z, 0);
  const puzzle = arcologyPuzzle({ seed: 1, groups: [], residents: [], core: [-4, -4] });
  const layout = { pieces: [TOWER, ALONG].map((spec) => ({ key: variantKey(spec), cell: [spec.x, spec.y, spec.z], rot: spec.rot })), residents: {} };
  const keyed = { ...puzzle, tray: [TOWER, BALCONY].map((spec) => ({ key: variantKey(spec), variant: normalizeVariant(spec), count: 2 })) };
  assert.deepEqual(validateLayout(keyed, layout).problems, []);
  assert.ok(validateLayout({ ...keyed, id: 'daily' }, layout).problems.includes('placement'));
});

test('its railing opens to the wall, its ports stay, and it prints', async () => {
  const solids = await getSolids();
  const tower = { ...TOWER, id: 1 };
  for (const spec of [ALONG, OUT]) {
    const list = [tower, { ...at(CURVE, 2, 0, 0, 2), id: 2 }, { ...spec, id: 3 }];
    assert.ok(isHung(worldFromModules(list), list[2]));
    const fitted = fitModules(list).find((instance) => instance.id === 3);
    assert.notEqual(fitted.mask, 15);
    assert.equal(fitted.pm, 15);
    assert.notEqual(meshKey(fitted), meshKey(list[2]));
    const built = solids.buildVariant(fitted);
    assert.equal(checkPrintability(built.solid, { pieces: built.parts }).status, 'pass');
    const heights = Array.from(built.render.positions).filter((value, index) => index % 3 === 2);
    assert.ok(Math.max(...heights) <= STORY_MM);
  }
  const roofed = [tower, { ...at(BALCONY, 0, 0, 4), id: 3 }];
  assert.equal(fitModules(roofed)[1], roofed[1], 'a roof balcony is as it was');
  assert.equal(pieceAbout(BALCONY), COPY.pieceAbout.balcony);
});

test('a balcony hangs off an arch of any length, its side wall in line with the opening', async () => {
  const RAPIER = await getRapier();
  const solids = await getSolids();
  const wall = variant('housing', '1x1', 3);
  const near = (one, two) => Math.abs(one - two) < 0.001;
  for (const [id, cells] of [['arch1', 1], ['arch2', 2], ['arch3', 3]]) {
    for (const z of [1, 2]) {
      for (const face of [-1, 1]) {
        const arch = basicById(id).variant;
        const build = arcologyBuild();
        put(build, at(wall, -1, 0));
        put(build, at(wall, cells, 0));
        const held = put(build, at(arch, 0, 0, z));
        const spec = at(variant('balcony', cells > 1 ? '1x2' : '1x1', 1), 0, face, z);
        const world = worldFromModules(build.modules);
        const needs = needsOf(world, { ...spec, id: 0 }, { arcology: true, freeBuild: true });
        assert.ok(needs.length > 0 && needs.every((need) => need.met && need.cell[1] === 0 && need.cell[2] === z), `${id}: ${JSON.stringify(needs)}`);
        const empty = needsOf(worldFromModules([]), { ...spec, id: 0 }, { arcology: true, freeBuild: true });
        assert.ok(empty.length > 0 && empty.every((need) => !need.met));
        const balcony = put(build, spec);
        assert.equal(statusOf(build), 'pass', id);
        assert.ok(quickStable(build.modules.map(toBody)));
        assert.equal(runChecks(build.modules, { freeBuild: true }).placement, 'pass');
        assert.deepEqual(simulate(RAPIER, build.modules).fallen, []);
        assert.equal(build.remove([held]).ok, false, 'the balcony hangs from it');
        // Inner faces of the railings across the arch's ends, in world mm
        const shown = fitModules(build.modules).find((instance) => instance.id === balcony);
        const form = fitModules(build.modules).find((instance) => instance.id === held).av || 0;
        const inner = archInner(cells, form, DECK_MM);
        const pose = instancePose(shown);
        const faces = balconyPlan(shown).rails.flatMap(([x0, y0, x1, y1]) => [poseApply(pose, x0, y0, 0)[0], poseApply(pose, x1, y1, 0)[0]]);
        assert.ok(faces.some((value) => near(value, inner)), `${id}: ${inner} in ${faces}`);
        if (cells < 3) assert.ok(faces.some((value) => near(value, cells * CELL_MM - inner)), id);
        const plain = { ...shown, as: undefined };
        assert.deepEqual(solids.buildVariant(shown, { render: false }).solid, solids.buildVariant(plain, { render: false }).solid, 'printed as before');
      }
    }
  }
});
