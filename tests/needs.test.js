import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBuild } from '../js/core/build.js';
import { needShapes, needsOf } from '../js/core/needs.js';
import { ARCOLOGY_BASIC, CELL_MM } from '../js/config.js';
import { basicById } from '../js/core/arcology.js';
import { ARCOLOGY_ONLY_FAMILIES, DISABLED_FAMILIES } from '../js/core/catalog.js';
import { worldFromModules } from '../js/core/grid.js';
import { sampleVariants } from './helpers.js';

const at = (id, name, x, y, z, rot = 0) => ({ ...basicById(name).variant, id, x, y, z, rot });
const tower = (first, x, y, tall) => Array.from({ length: tall }, (unused, z) => at(first + z, 'block', x, y, z));
const MODES = [{ arcology: true, freeBuild: true }, { arcology: false, freeBuild: true }, { arcology: false, freeBuild: false }];
// Refusals no other piece would mend: the plinth edge, the stream, and pieces switched off or Arcology only
const OTHER_REASON = /plinth|stream|Arcology|switched off|disabled/i;
const started = (modules, { arcology, freeBuild } = MODES[0]) => {
  const build = createBuild(modules);
  if (arcology) build.setRules({ arcology: true });
  // Puzzle pieces have their own ids, which turns free build off
  else if (!freeBuild) build.setRules({ idBase: 1000 });
  return build;
};
const needsAt = (modules, instance, options = MODES[0]) => needsOf(worldFromModules(modules), instance, options);

test('every piece that cannot stand alone on the plinth shows what it needs', () => {
  const shown = new Set();
  for (const options of MODES) {
    const build = started([], options);
    const basics = options.arcology ? ARCOLOGY_BASIC.map((entry) => basicById(entry.id).variant) : [];
    for (const variant of [...sampleVariants(), ...basics]) {
      if (DISABLED_FAMILIES.includes(variant.family) || (!options.arcology && ARCOLOGY_ONLY_FAMILIES.includes(variant.family))) continue;
      for (let rot = 0; rot < 4; rot++) {
        const ghost = build.ghostCell(variant, -1, -1, rot);
        if (ghost.ok || OTHER_REASON.test(ghost.reason)) continue;
        assert.ok(needsAt([], ghost.instance, options).some((need) => !need.met), `${variant.family} ${rot}: ${ghost.reason}`);
        shown.add(variant.family);
      }
    }
  }
  for (const family of ['bracket', 'archway', 'steps', 'ramp', 'buttress']) assert.ok(shown.has(family), family);
});

test('a piece that may be placed never shows a missing need', () => {
  const scene = [...tower(1, 0, 0, 3), ...tower(10, 3, 0, 3), ...tower(20, 0, 2, 1), ...tower(30, 1, 2, 1), at(40, 'slab', 0, 3, 0)];
  let placed = 0;
  for (const options of MODES) {
    const build = started(scene, options);
    for (const entry of ARCOLOGY_BASIC) {
      if (!options.arcology && ARCOLOGY_ONLY_FAMILIES.includes(entry.family)) continue;
      for (let x = -2; x <= 4; x++) for (let y = -1; y <= 4; y++) for (const level of [0, 1, 2, 3]) {
        const ghost = build.ghostCell(basicById(entry.id).variant, x, y, (x + y) & 3, { at: level, level });
        if (!ghost.ok) continue;
        const missing = needsAt(scene, ghost.instance, options).filter((need) => !need.met);
        assert.deepEqual(missing, [], `${entry.id} ${x},${y},${ghost.instance.z}`);
        placed++;
      }
    }
  }
  assert.ok(placed > 300);
});

test('a bracket shows its wall, an arch both walls and stairs the floor they climb to', () => {
  const wall = tower(1, 0, 0, 2);
  const bracket = started(wall).ghostCell(basicById('bracket').variant, 1, 0, 0, { level: 1 });
  assert.ok(bracket.ok);
  assert.deepEqual(needsAt(wall, bracket.instance), [{ cell: [0, 0, 1], met: true }]);
  const arch = at(undefined, 'arch1', 1, 0, 1);
  assert.deepEqual(needsAt(wall, arch), [{ cell: [0, 0, 1], met: true }, { cell: [2, 0, 1], met: false }]);
  const roof = [at(1, 'block', 1, 0, 0)];
  const stairs = started(roof).ghostCell(basicById('steps').variant, 0, 0, 0);
  assert.ok(stairs.ok, stairs.reason);
  assert.deepEqual(needsAt(roof, stairs.instance), [{ cell: [1, 0, 0], met: true }]);
  assert.ok(needsAt([], stairs.instance).some((need) => !need.met));
});

test('a piece that stands alone shows nothing, and boxes are green when met and red when not', () => {
  for (const id of ['block', 'home', 'servicewall']) assert.deepEqual(needsAt([], at(undefined, id, 0, 0, 0)), []);
  const [met, missing] = needShapes([{ cell: [1, 2, 0], met: true }, { cell: [0, 0, 1], met: false }]);
  assert.deepEqual([met.tone, missing.tone], ['want', 'hate']);
  assert.ok(met.min[0] < CELL_MM && met.max[0] > 2 * CELL_MM && met.min[2] === 0);
});
