import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { basicPieces, cleanPlan, basicById, withoutLegacy } from '../js/core/arcology.js';
import { variantMounts, seated } from '../js/core/mounts.js';
import { groupAt } from '../js/core/kit.js';
import { buildRecipe } from '../js/core/recipes.js';
import { meshKey } from '../js/core/amenityfit.js';
import { INFILL_SKINS, SLAB_SKINS, SLAB_HOOKS, slabSkinOf } from '../js/core/slabskins.js';
import { drawerOffer } from '../js/ui/skincards.js';
import { COPY } from '../js/ui/copy.js';

const SLAB = basicPieces().find((entry) => entry.id === 'slab');
const slab = (extra = {}) => ({ ...SLAB.variant, id: 1001, x: 0, y: 0, z: 0, rot: 0, lk: 77, le: 2, ...extra });
const opsOf = (worn) => buildRecipe(worn, 0.1).ops;
const hash = (ops) => createHash('sha1').update(JSON.stringify(ops)).digest('hex').slice(0, 16);

// Ken, Run M8: the current slab look stays the default; Solid and Panelled are its two skins
test('the default slab look is unchanged; Solid is one plain block and Panelled has one recessed panel a side', () => {
  for (const extra of [{}, { lg: 0 }]) assert.equal(hash(opsOf(slab(extra))), '87b13677707020e2', 'default look as before the skins');
  assert.deepEqual(SLAB_SKINS, ['solid', 'panelled']);
  const solid = opsOf(slab({ lg: 1 }));
  assert.equal(solid.filter((op) => !op.cut).length, 1, 'one solid block, nothing on it');
  assert.equal(solid.filter((op) => op.group === 'glass').length, 0);
  const panelled = opsOf(slab({ lg: 2 }));
  assert.equal(panelled.filter((op) => !op.cut).length, 1);
  assert.equal(panelled.filter((op) => op.cut).length, solid.filter((op) => op.cut).length + 4, 'one panel recess a side');
  for (const [x, y] of [[0.4, 12.5], [24.6, 12.5], [12.5, 0.4], [12.5, 24.6]]) {
    assert.equal(groupAt(panelled, [x, y, 12.5]), null, 'panel recessed');
    assert.equal(groupAt(solid, [x, y, 12.5]), 'concrete', 'solid face');
  }
  assert.equal(new Set([slab(), slab({ lg: 1 }), slab({ lg: 2 })].map(meshKey)).size, 3, 'each skin its own mesh');
  assert.equal(slabSkinOf(slab({ lg: 3 })), null, 'no third skin');
});

test('both slab skins keep the line hook seated and open, and print as one watertight piece', async () => {
  const lines = variantMounts(SLAB.variant).filter((port) => port.type === 'line');
  assert.equal(lines.length, SLAB_HOOKS.length);
  for (const [side, along, height, depth] of SLAB_HOOKS) {
    const port = lines.find((each) => each.side === side);
    assert.ok(Math.abs(port.position[0] - along) < 0.02 && Math.abs(port.position[2] - height) < 0.02 && Math.abs(port.position[1] - 0.1 - depth) < 0.02, 'hook pinned');
  }
  const { getSolids } = await import('./helpers.js');
  const { meshStats } = await import('../js/core/meshtools.js');
  const { checkPrintability } = await import('../js/core/printability.js');
  const solids = await getSolids();
  for (const lg of [1, 2]) {
    const ops = opsOf(slab({ lg }));
    for (const port of lines) {
      assert.ok(seated(ops, port.position, port.normal), `skin ${lg}: hook seated`);
      assert.equal(groupAt(ops, port.position.map((value, index) => value + port.normal[index] * 0.1)), null, `skin ${lg}: hook open`);
    }
    const built = solids.buildVariant(slab({ lg }), { connectors: true });
    assert.equal(built.parts, 1);
    assert.equal(meshStats({ positions: built.solid.positions, index: built.solid.index }).watertight, true);
    assert.equal(checkPrintability(built.solid, { pieces: built.parts }).status, 'pass', `skin ${lg} prints`);
  }
});

test('a slab skin pick is kept in plans and by the server, whatever badges the player has', () => {
  const piece = { key: basicById('slab').key, cell: [2, 0, 0], rot: 0, lg: 2 };
  const plan = cleanPlan({ pieces: [piece], residents: {}, wires: null });
  assert.equal(plan.pieces[0].lg, 2);
  assert.equal(withoutLegacy(plan).pieces[0].lg, 2, 'not a legacy look');
});

// Ken, Run M8: a piece with no skins shows only the one line, without the note under it
test('the skin drawer offers designs, the slab skins, or only the no-skins line', () => {
  assert.equal(drawerOffer({ designsFit: true, slab: false }), 'designs');
  assert.equal(drawerOffer({ designsFit: false, slab: true }), 'slab');
  assert.equal(drawerOffer({ designsFit: false, slab: false }), 'none');
  assert.equal(COPY.arcologySkinNoneHere, 'There are currently no skins for this piece.');
  for (const name of [...SLAB_SKINS, ...INFILL_SKINS]) assert.ok(COPY.arcologySlabSkins[name], name);
});

test('the infill block wears the slab looks too, keeps its own as the default, and prints in each', async () => {
  const { getSolids } = await import('./helpers.js');
  const { checkPrintability } = await import('../js/core/printability.js');
  const solids = await getSolids();
  const infill = (extra = {}) => ({ ...basicById('infill').variant, lk: 77, le: 2, ...extra });
  assert.equal(hash(opsOf(infill({ lg: 0 }))), hash(opsOf(infill())));
  assert.deepEqual(INFILL_SKINS, ['solid', 'panelled', 'gallery']);
  const panelled = opsOf(infill({ lg: 2 }));
  assert.equal(opsOf(infill({ lg: 1 })).length, 1, 'one plain block');
  assert.equal(panelled.filter((op) => op.cut).length, 6, 'a panel to each cell of each wall');
  assert.ok(opsOf(infill({ lg: 3 })).some((op) => op.group === 'glass'));
  for (const lg of [1, 2, 3]) {
    const built = solids.buildVariant(infill({ lg }), { connectors: true });
    assert.equal(built.parts, 1);
    assert.equal(checkPrintability(built.solid, { pieces: built.parts }).status, 'pass', `skin ${lg} prints`);
  }
});

test('the stair tower wears Solid and Panelled, a panel to each story, keeps its own as the default, and prints in each', async () => {
  const { getSolids } = await import('./helpers.js');
  const { checkPrintability } = await import('../js/core/printability.js');
  const { STAIR_SKINS } = await import('../js/core/slabskins.js');
  const solids = await getSolids();
  const stair = (extra = {}) => ({ ...basicById('stair').variant, lk: 77, le: 2, ...extra });
  assert.deepEqual(STAIR_SKINS, ['solid', 'panelled']);
  assert.equal(hash(opsOf(stair({ lg: 0 }))), hash(opsOf(stair())));
  assert.equal(opsOf(stair({ lg: 1 })).length, 1, 'one plain block');
  assert.equal(opsOf(stair({ lg: 2 })).filter((op) => op.cut).length, 8, 'four sides, two stories');
  for (const lg of [1, 2]) {
    const built = solids.buildVariant(stair({ lg }), { connectors: true });
    assert.equal(built.parts, 1);
    assert.equal(checkPrintability(built.solid, { pieces: built.parts }).status, 'pass', `skin ${lg} prints`);
  }
  const plan = cleanPlan({ pieces: [{ key: basicById('stair').key, cell: [2, 0, 0], rot: 0, lg: 2 }], residents: {}, wires: null });
  assert.equal(withoutLegacy(plan).pieces[0].lg, 2, 'kept in plans');
});
