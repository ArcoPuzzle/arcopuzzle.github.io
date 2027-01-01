import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ARCOLOGY_TRAY_ORDER, PIECE_ID_BASE } from '../js/config.js';
import { basicById, coreInstance } from '../js/core/arcology.js';
import { withLooks, savedLook } from '../js/core/basiclooks.js';
import { canSupport } from '../js/core/catalog.js';
import { buildRecipe } from '../js/core/recipes.js';
import { infillLook, isInfill } from '../js/core/infill.js';
import { createBuild } from '../js/core/build.js';
import { variantKey } from '../js/core/grid.js';
import { checkPrintability } from '../js/core/printability.js';
import { COPY } from '../js/ui/copy.js';
import { pieceName, pieceAbout } from '../js/ui/cards.js';
import { sandboxPieces } from '../js/core/sandboxtray.js';
import { getSolids } from './helpers.js';

// Run S1: the infill block, a plain Decor piece
const INFILL = basicById('infill');
const LOOKS = ['blank', 'window', 'windows', 'door'];

test('it is a 1 Brick Decor piece with its own name, in the Sandbox tray too', () => {
  assert.equal(INFILL.tab, 'decor');
  assert.equal(INFILL.bricks, 1);
  assert.deepEqual([INFILL.variant.fp, INFILL.variant.h], ['1x2', 1]);
  assert.ok(ARCOLOGY_TRAY_ORDER.includes('infill') && sandboxPieces().some((entry) => entry.key === INFILL.key));
  assert.equal(pieceName(INFILL.variant), 'Infill block');
  assert.equal(pieceAbout(INFILL.variant), COPY.pieceAbout.infill);
  assert.equal(pieceAbout(basicById('block').variant), '');
});

test('its look is blank, a window or two, or a door, and each prints', async () => {
  const solids = await getSolids();
  const seeds = new Map();
  for (let seed = 1; seeds.size < LOOKS.length && seed < 200; seed++) if (!seeds.has(infillLook(seed))) seeds.set(infillLook(seed), seed);
  assert.deepEqual([...seeds.keys()].sort(), [...LOOKS].sort());
  const openings = { blank: 0, window: 1, windows: 2, door: 1 };
  for (const [look, lk] of seeds) {
    const variant = { ...INFILL.variant, lk };
    const { ops } = buildRecipe(variant);
    assert.equal(ops.filter((op) => op.cut).length, openings[look], look);
    const built = solids.buildVariant(variant);
    const print = checkPrintability(built.solid, { pieces: built.parts });
    assert.equal(print.status, 'pass', `${look} ${JSON.stringify(print.rules)}`);
  }
});

test('it turns, stacks and carries, and keeps its key when saved', () => {
  const core = coreInstance([-4, -4]);
  const build = createBuild([core], { cap: Infinity });
  build.setRules({ locked: new Set([core.id]), keepMasks: true, idBase: PIECE_ID_BASE, cutLines: true, arcology: true });
  assert.ok(canSupport(INFILL.variant));
  for (let z = 0; z < 3; z++) assert.ok(build.place({ ...INFILL.variant, x: 0, y: 0, z, rot: z & 1 ? 2 : 0 }).ok, `floor ${z}`);
  assert.ok(build.place({ ...INFILL.variant, x: 3, y: 0, z: 0, rot: 1 }).ok, 'turned');
  assert.ok(build.place({ ...basicById('home').variant, x: 0, y: 0, z: 3, rot: 0 }).ok, 'carries a home');
  const placed = build.modules.find((instance) => isInfill(instance));
  assert.ok(Number.isInteger(withLooks([placed])[0].lk), 'its look comes from its cell');
  assert.equal(variantKey(savedLook(placed)), INFILL.key);
});

test('no puzzle holds one', () => {
  for (const folder of ['../puzzles/', './fixtures/puzzles/']) {
    const home = new URL(folder, import.meta.url);
    for (const name of readdirSync(home).filter((file) => file.endsWith('.json'))) assert.ok(!readFileSync(new URL(name, home), 'utf8').includes(INFILL.key), name);
  }
});
