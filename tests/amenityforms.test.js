import test from 'node:test';
import assert from 'node:assert/strict';
import { AMENITY_COLOURS, AMENITY_REACH_MM, CELL_MM, STORY_MM, CONNECTOR_CLEARANCE_MM } from '../js/config.js';
import { FAMILIES, CROWN_FAMILIES, normalizeVariant } from '../js/core/catalog.js';
import { GROUPS } from '../js/core/palette.js';
import { AMENITY_KINDS } from '../js/core/amenities.js';
import { fitAmenity, fitModules, meshKey } from '../js/core/amenityfit.js';
import { buildRecipe } from '../js/core/recipes.js';
import { worldFromModules, footprintSize, variantKey } from '../js/core/grid.js';
import { groupAt } from '../js/core/kit.js';
import { variantMounts } from '../js/core/mounts.js';
import { particleEmitters, EMITTER_FAMILIES } from '../js/core/emitters.js';
import { checkPrintability } from '../js/core/printability.js';
import { meshStats } from '../js/core/meshtools.js';
import { getSolids } from './helpers.js';

const BUILDINGS = AMENITY_KINDS.filter((kind) => FAMILIES[kind].stack);
const variantOf = (family, extra = {}) => {
  const fp = FAMILIES[family].footprints[FAMILIES[family].footprints.length > 1 ? 1 : 0];
  return { ...normalizeVariant({ family, fp, h: FAMILIES[family].minStories, seed: 3, mask: 15, roof: false }), ...extra };
};
const placed = (family, x, y, z, rot, id, extra) => ({ ...variantOf(family, extra), x, y, z, rot, id });
const printedOps = (ops) => ops.filter((op) => GROUPS[op.group][2]);
// Category colour groups, Ken's list in Run E4
const CATEGORY_GROUPS = {
  care: ['careTeal', 'careWhite', 'careCross'], food: ['foodRed', 'foodOchre'], learning: ['learnBlue', 'learnPale'],
  leisure: ['leisurePink', 'leisureLime', 'leisureCyan', 'leisureNeon'], services: ['serviceYellow', 'serviceGrey'], spirit: ['spiritRed'],
};
const CATEGORY_OF = {
  clinic: 'care', pharmacy: 'care', bathhouse: 'care', foodstall: 'food', canteen: 'food', teahouse: 'food', school: 'learning', library: 'learning',
  arcade: 'leisure', gym: 'leisure', playground: 'leisure', lookout: 'leisure', laundromat: 'services', courier: 'services', workshop: 'services', barber: 'services', shrine: 'spirit',
};

test('an amenity is fitted where it stands: trimmed toward neighbours, flat under a module', () => {
  const clinic = placed('clinic', 0, 0, 0, 0, 1);
  const alone = fitAmenity(worldFromModules([clinic]), clinic);
  assert.deepEqual([alone.trim, alone.crown], [0, 1]);
  // World +x is local side 0 at rot 0, 3 at rot 1
  const beside = placed('housing', 2, 0, 0, 0, 2);
  assert.equal(fitAmenity(worldFromModules([clinic, beside]), clinic).trim, 1);
  const turned = { ...clinic, rot: 1 };
  const nextTo = placed('housing', 1, 0, 0, 0, 2);
  assert.equal(fitAmenity(worldFromModules([turned, nextTo]), turned).trim, 1 << 3);
  const above = placed('housing', 0, 0, clinic.h, 0, 3);
  assert.equal(fitAmenity(worldFromModules([clinic, above]), clinic).crown, 0, 'built on');
  // Other families and saved keys never change
  const housing = placed('housing', 4, 4, 0, 0, 4);
  assert.equal(fitAmenity(worldFromModules([housing]), housing), housing);
  const fitted = fitModules([clinic, above]);
  assert.equal(variantKey(fitted[0]), variantKey(clinic));
  assert.notEqual(meshKey(fitted[0]), meshKey(alone));
  assert.equal(meshKey(clinic), variantKey(clinic));
  assert.ok(CROWN_FAMILIES.every((kind) => BUILDINGS.includes(kind)));
});

test('every building amenity adds printed forms of its own; the plain recipe for ports stays as it was', () => {
  for (const kind of BUILDINGS) {
    if (kind === 'barber') continue;
    const variant = variantOf(kind);
    const plain = buildRecipe(variant, CONNECTOR_CLEARANCE_MM).ops;
    const formed = buildRecipe(variant, CONNECTOR_CLEARANCE_MM, { forms: true, ports: variantMounts(variant) }).ops;
    assert.ok(printedOps(formed).length > printedOps(plain).length, `${kind} printed form`);
    assert.deepEqual(buildRecipe(variant, CONNECTOR_CLEARANCE_MM).ops, plain, `${kind} plain recipe unchanged by a forms build`);
  }
});

test('the life layer is render only, in the colours of its category from config', () => {
  for (const name of Object.keys(AMENITY_COLOURS)) {
    assert.ok(GROUPS[name], `${name} group`);
    assert.equal(GROUPS[name][0], AMENITY_COLOURS[name]);
    assert.equal(GROUPS[name][2], false, `${name} never printed`);
  }
  for (const kind of AMENITY_KINDS) {
    const variant = variantOf(kind);
    const base = buildRecipe(variant, CONNECTOR_CLEARANCE_MM, { forms: true }).ops.length;
    const dressed = buildRecipe(variant, CONNECTOR_CLEARANCE_MM, { forms: true, dress: true }).ops.slice(base);
    assert.ok(dressed.length > 0, `${kind} life layer`);
    assert.ok(dressed.every((op) => !GROUPS[op.group][2]), `${kind} life layer printed`);
    const own = CATEGORY_GROUPS[CATEGORY_OF[kind]];
    assert.ok(dressed.some((op) => own.includes(op.group)), `${kind} uses its category colours`);
  }
});

test('every amenity, crowned or built on, trimmed or not, prints as one piece without supports', async () => {
  const solids = await getSolids();
  for (const kind of AMENITY_KINDS) {
    for (const fp of FAMILIES[kind].footprints) {
      for (const mask of [5, 15]) {
        for (const [crown, trim] of [[1, 0], [0, 0], [1, 6], [0, 15]]) {
          const variant = { ...normalizeVariant({ family: kind, fp, h: FAMILIES[kind].maxStories, seed: 2, mask, roof: false }), crown, trim };
          const built = solids.buildVariant(variant, { connectors: true });
          const print = checkPrintability(built.solid, { pieces: built.parts });
          assert.equal(built.parts, 1, `${meshKey(variant)} parts`);
          assert.equal(print.status, 'pass', `${meshKey(variant)} ${JSON.stringify(print.rules)}`);
        }
      }
    }
  }
});

test('trimmed sides stop at the cell face in render and print; built on, nothing rises past the top', async () => {
  const solids = await getSolids();
  const inset = CONNECTOR_CLEARANCE_MM / 2;
  for (const kind of BUILDINGS) {
    const variant = { ...variantOf(kind), trim: 15, crown: 0 };
    const [cellsX, cellsY] = footprintSize(variant.fp);
    const built = solids.buildVariant(variant, { connectors: true });
    for (const [name, mesh] of [['render', built.render], ['print', built.solid]]) {
      const stats = meshStats({ positions: mesh.positions, index: mesh.index });
      assert.ok(stats.min[0] >= inset - 0.01 && stats.min[1] >= inset - 0.01, `${kind} ${name} low side`);
      assert.ok(stats.max[0] <= cellsX * CELL_MM - inset + 0.01 && stats.max[1] <= cellsY * CELL_MM - inset + 0.01, `${kind} ${name} high side`);
      assert.ok(stats.max[2] <= variant.h * STORY_MM + 0.01, `${kind} ${name} top`);
    }
    // Untrimmed, parts reach out no further than the reach
    const open = meshStats(solids.buildVariant({ ...variant, trim: 0 }, { connectors: true }).render);
    assert.ok(open.min[0] >= -AMENITY_REACH_MM - 0.01 && open.max[0] <= cellsX * CELL_MM + AMENITY_REACH_MM + 0.01, `${kind} reach`);
  }
});

test('forms keep every pass-through port on solid wall', () => {
  let checked = 0;
  for (const kind of BUILDINGS) {
    for (let seed = 1; seed <= 30; seed++) {
      const variant = { ...normalizeVariant({ family: kind, fp: FAMILIES[kind].footprints[0], h: FAMILIES[kind].maxStories, seed, mask: 15, roof: false, pt: 1 }) };
      const ports = variantMounts(variant);
      if (ports.length === 0) continue;
      const ops = printedOps(buildRecipe(variant, CONNECTOR_CLEARANCE_MM, { forms: true, ports }).ops);
      for (const port of ports) {
        const inside = port.position.map((value, axis) => value - (port.normal[axis] || 0) * 0.3);
        const outside = port.position.map((value, axis) => value + (port.normal[axis] || 0) * 0.6);
        assert.ok(groupAt(ops, inside), `${kind} ${seed} port on wall`);
        assert.equal(groupAt(ops, outside), null, `${kind} ${seed} nothing in front of the port`);
        checked++;
      }
    }
  }
  assert.ok(checked >= 20, `ports checked: ${checked}`);
});

test('a crowned bathhouse steams; built on it does not; amenities never count as industry', () => {
  const bath = placed('bathhouse', 0, 0, 0, 0, 1);
  assert.ok(particleEmitters([bath]).steam.length > 0, 'crowned steam');
  const roof = placed('housing', 0, 0, bath.h, 0, 2);
  assert.equal(particleEmitters([bath, roof]).steam.length, 0, 'flat, no steam');
  assert.ok(AMENITY_KINDS.every((kind) => !EMITTER_FAMILIES.includes(kind)));
});

// Ken, Run E5: seeded variation inside each amenity's identity
test('one seed always dresses an amenity the same; seeds vary its life layer, never its plain recipe', () => {
  const dressedOps = (variant) => buildRecipe(variant, CONNECTOR_CLEARANCE_MM, { forms: true, dress: true }).ops.map((op) => op.group).join(',');
  for (const kind of AMENITY_KINDS) {
    const looks = new Set();
    for (let seed = 1; seed <= 8; seed++) {
      const variant = variantOf(kind, { seed });
      assert.equal(dressedOps(variant), dressedOps({ ...variant }), `${kind} ${seed} repeats`);
      looks.add(dressedOps(variant));
    }
    assert.ok(looks.size > 1, `${kind} varies by seed`);
  }
  const capped = AMENITY_KINDS.filter((kind) => CROWN_FAMILIES.includes(kind)).flatMap((kind) => [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => fitAmenity(worldFromModules([placed(kind, 0, 0, 0, 0, 1, { seed })]), placed(kind, 0, 0, 0, 0, 1, { seed }))));
  assert.ok(capped.every((instance) => instance.crown === 1), 'nothing on top still fits as crowned');
});

// Ken, Run F2: no plain grey amenity block; dress hides on a face built against
test('every building amenity shows dress on at least two faces, render only, hidden on a face built against', () => {
  for (const kind of BUILDINGS) {
    for (const mask of [0, 1]) {
      const base = variantOf(kind, { mask });
      const plain = buildRecipe(base, CONNECTOR_CLEARANCE_MM, { forms: true });
      const dressed = buildRecipe(base, CONNECTOR_CLEARANCE_MM, { forms: true, dress: true });
      assert.deepEqual(printedOps(dressed.ops), printedOps(plain.ops), `${kind} mask ${mask}: print unchanged`);
      const extra = dressed.ops.slice(plain.ops.length).filter((op) => !GROUPS[op.group][2]);
      // Sides that got dress: render-only ops just outside a wall face
      const sidesOf = (ops) => new Set(dressed.kit.walls.filter((run) => ops.some((op) => {
        if (op.shape.kind !== 'box') return false;
        const [x, y] = [0, 1].map((axis) => (op.shape.min[axis] + op.shape.max[axis]) / 2);
        const along = (x - run.origin[0]) * run.tangent[0] + (y - run.origin[1]) * run.tangent[1];
        const out = (x - run.origin[0]) * run.normal[0] + (y - run.origin[1]) * run.normal[1];
        return along > -1 && along < run.length + 1 && out > 0 && out < AMENITY_REACH_MM + 8;
      })).map((run) => run.side));
      assert.ok(extra.length > 0, `${kind} mask ${mask}: dressed`);
      const sides = sidesOf(extra);
      assert.ok(sides.size >= 2, `${kind} mask ${mask}: dress on ${sides.size} faces`);
      // Built against on every side: no face dress or life on the walls
      const boxed = buildRecipe({ ...base, trim: 15, crown: 0 }, CONNECTOR_CLEARANCE_MM, { forms: true, dress: true });
      const boxedPlain = buildRecipe({ ...base, trim: 15, crown: 0 }, CONNECTOR_CLEARANCE_MM, { forms: true });
      assert.equal(boxed.ops.length, boxedPlain.ops.length, `${kind} mask ${mask}: hidden when built against`);
    }
  }
});

// Ken, 0.5.21: an arch above and beside a canteen took its awning and tables away
test('something above and beside an amenity leaves its details; only a roof feature that reaches there gives way', async () => {
  const { TALL_FORMS } = await import('../js/core/amenityfit.js');
  const { shapeBounds } = await import('../js/core/amenityentry.js');
  const canteen = placed('canteen', 0, 0, 0, 0, 1);
  const over = placed('housing', 2, 0, canteen.h, 0, 2);
  assert.equal(fitAmenity(worldFromModules([canteen, over]), canteen).trim, 0);
  assert.equal(fitAmenity(worldFromModules([canteen, { ...over, z: 0 }]), canteen).trim, 1, 'right in front');
  const school = placed('school', 0, 0, 0, 0, 1);
  const besideSchool = { ...over, z: school.h };
  assert.equal(fitAmenity(worldFromModules([school, besideSchool]), school).trim, 1, 'its tower reaches there');
  assert.equal(fitAmenity(worldFromModules([school, besideSchool, placed('housing', 0, 0, school.h, 0, 3)]), school).trim, 0, 'built on, no tower');
  // The list holds every amenity that rises past its roof outside its own cells
  for (const kind of AMENITY_KINDS) for (let seed = 1; seed <= 6; seed++) for (const crown of [0, 1]) {
    const { kit } = buildRecipe({ ...normalizeVariant({ family: kind, fp: FAMILIES[kind].footprints[0], h: FAMILIES[kind].minStories, seed, mask: 15 }), trim: 0, crown }, CONNECTOR_CLEARANCE_MM, { forms: true, dress: true, display: true, ports: [] });
    const past = kit.ops.some((op) => {
      if (op.cut) return false;
      const { min, max } = shapeBounds(op.shape);
      return max[2] > kit.H + 0.05 && (min[0] < -0.05 || min[1] < -0.05 || max[0] > kit.W + 0.05 || max[1] > kit.D + 0.05);
    });
    if (past) assert.ok(crown === 1 && TALL_FORMS.includes(kind), `${kind} crown ${crown} seed ${seed}`);
  }
});

test('a clinic\'s teal band runs on round every rounded corner', async () => {
  const solids = await getSolids();
  for (const fp of FAMILIES.clinic.footprints) {
    const variant = { ...normalizeVariant({ family: 'clinic', fp, h: 1, seed: 3, mask: 15, roof: false }), crown: 0, trim: 0 };
    const dressed = buildRecipe(variant, CONNECTOR_CLEARANCE_MM, { forms: true, dress: true });
    const plain = buildRecipe(variant, CONNECTOR_CLEARANCE_MM, { forms: true });
    const [width, depth] = footprintSize(fp).map((cells) => cells * CELL_MM);
    const inset = CONNECTOR_CLEARANCE_MM / 2;
    const level = STORY_MM - 2;
    const radius = 7;
    let rounded = 0;
    for (const [signX, signY] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const middle = [signX > 0 ? width - inset - radius : inset + radius, signY > 0 ? depth - inset - radius : inset + radius];
      const corner = [signX > 0 ? width - inset - 0.5 : inset + 0.5, signY > 0 ? depth - inset - 0.5 : inset + 0.5, level];
      if (groupAt(plain.ops, corner)) continue;
      rounded += 1;
      for (let degrees = 1; degrees < 90; degrees += 4) {
        const angle = (degrees * Math.PI) / 180;
        const point = [middle[0] + signX * (radius + 0.25) * Math.cos(angle), middle[1] + signY * (radius + 0.25) * Math.sin(angle), level];
        assert.equal(groupAt(dressed.ops, point), 'careTeal', `${fp} corner ${signX},${signY} at ${degrees} degrees`);
      }
    }
    if (fp === '1x1') assert.ok(rounded > 0, 'a corner is rounded');
    assert.ok(solids.buildVariant(variant, { connectors: true }).render.index.length > 0);
  }
});
