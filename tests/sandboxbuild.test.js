import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCOLOGY_BASIC, BUDGET_HARD_CAP, PIECE_TRAITS } from '../js/config.js';
import { createBuild } from '../js/core/build.js';
import { AMENITY_IDS, ARCOLOGY_ONLY_FAMILIES, normalizeVariant } from '../js/core/catalog.js';
import { generate } from '../js/core/generator.js';
import { variantKey } from '../js/core/grid.js';
import { basicById, basicByKey, ownedGroups } from '../js/core/arcology.js';
import { lightPlan } from '../js/core/lights.js';
import { drawnLamps, sandboxStamp, sandboxTray, sandboxPieces } from '../js/core/sandboxtray.js';
import { packSave, readSave, saveProblem, SAVE_VERSION } from '../js/core/sandboxsaves.js';
import { rollSandboxResident } from '../js/core/roster.js';
import { testPieces } from '../js/ui/moduletest.js';

// Ken, 0.5.34: everything he owns and every Arcology piece in the Sandbox, and builds kept to come back to
// Arcology-only pieces stay out of the Sandbox, tests/brackets.test.js checks that
const OWNED = testPieces().filter((piece) => !ARCOLOGY_ONLY_FAMILIES.includes(piece.family));
const throughJson = (value) => JSON.parse(JSON.stringify(value));

test('the tray has every Basic and Decor piece out now, and amenities start empty', () => {
  const ids = new Set(sandboxPieces().map((entry) => entry.key));
  for (const entry of ARCOLOGY_BASIC) assert.equal(ids.has(basicById(entry.id).key), !entry.later && !entry.arcologyOnly, entry.id);
  const tray = sandboxTray();
  assert.ok(tray.every((entry) => entry.count === Infinity));
  assert.deepEqual([...new Set(tray.map((entry) => entry.tab))].sort(), ['basic', 'decor']);
});

test('owned and saved pieces join without limit, amenities in their own tab', () => {
  const design = normalizeVariant({ family: 'library', fp: '1x1', h: 1, seed: 77, mask: 15 });
  const tray = sandboxTray({ owned: OWNED, saved: [{ key: variantKey(design), variant: design }] });
  for (const group of ownedGroups(OWNED)) {
    const entry = tray.find((item) => item.key === group.key);
    assert.ok(entry && entry.count === Infinity, group.key);
    assert.equal(entry.tab, AMENITY_IDS.includes(group.plain.family) ? 'amenities' : 'owned');
  }
  assert.equal(tray.find((entry) => entry.key === variantKey(design)).tab, 'amenities');
  assert.equal(new Set(tray.map((entry) => entry.key)).size, tray.length);
});

test('a trait keeps its look and loses its work: no service ports, no effects, a lamp only drawn', () => {
  const many = Array.from({ length: 200 }, (unused, index) => ({ id: index + 1, family: 'studio', fp: '1x1', rarity: 'common', seed: index + 1 }));
  const tray = sandboxTray({ owned: [...OWNED, ...many] });
  assert.ok(tray.every((entry) => entry.variant.sv === undefined && entry.fn === undefined && entry.traits === undefined));
  const signed = ownedGroups(OWNED).filter((group) => group.variant.tr);
  for (const group of signed) assert.equal(tray.find((entry) => entry.key === group.key).variant.tr, group.variant.tr);
  const lit = ownedGroups(many).find((group) => group.traits.some((trait) => PIECE_TRAITS[trait].lamp));
  const placed = { ...tray.find((entry) => entry.key === lit.key).variant, id: 1, x: 0, y: 0, z: 0, rot: 0 };
  const lamps = drawnLamps([placed], tray);
  assert.ok(lamps[1] > 0);
  assert.equal(lightPlan([placed], null, lamps).sources.length, 1);
  assert.equal(lightPlan([placed], null).sources.length, 0, 'the residents\' scorer never hears of it');
});

test('a placed basic piece locks today\'s look and keeps its faces when a neighbour arrives', () => {
  const build = createBuild();
  build.setRules({ stamp: sandboxStamp(() => new Set()) });
  const deck = basicById('pergola').variant;
  const { id } = build.place({ ...deck, x: 0, y: 0, z: 0, rot: 0 });
  const placed = () => build.modules.find((instance) => instance.id === id);
  assert.ok(Number.isInteger(placed().look));
  build.place({ ...basicById('block').variant, x: 1, y: 0, z: 0, rot: 0 });
  assert.equal(build.modules.length, 2);
  assert.ok(basicByKey(variantKey(placed())), 'still the same piece');
  build.replace(build.modules);
  assert.ok(basicByKey(variantKey(placed())));
});

test('a generated structure with added pieces comes back from a save as it was', () => {
  const result = generate({ seed: 'sandbox-save', scale: 'block' });
  const build = createBuild(result.modules);
  build.setRules({ stamp: sandboxStamp(() => new Set()) });
  for (let x = -6, done = false; x <= 6 && !done; x++) for (let y = -6; y <= 6 && !done; y++) done = build.place({ ...basicById('home').variant, x, y, z: 0, rot: 1 }).ok;
  const home = build.modules.at(-1);
  const resident = { ...rollSandboxResident('one', [], []), home: home.id };
  const saved = throughJson(packSave({ modules: build.modules, wiring: build.wiring, stream: result.stream, residents: [resident] }));
  assert.equal(saveProblem(saved), null);
  const back = readSave(saved);
  assert.equal(back.dropped, 0);
  assert.deepEqual(back.modules, throughJson(build.modules));
  assert.deepEqual(back.residents.map((record) => [record.name, record.home]), [[resident.name, home.id]]);
});

test('opening a build is one undo step with its own lines', () => {
  const at = (id, x) => ({ ...basicById('block').variant, id, x, y: 0, z: 0, rot: 0 });
  const build = createBuild([at(1, 3)]);
  const line = { a: { module: 1, index: 0 }, b: { module: 2, index: 0 }, type: 'power', pivots: [] };
  build.replace([at(1, 0), at(2, 1)], { connections: [line], cuts: [] });
  assert.equal(build.wiring.connections.length, 1);
  build.undo();
  assert.deepEqual(build.modules.map((instance) => instance.x), [3]);
  assert.equal(build.wiring.connections.length, 0);
});

test('a damaged save is refused or loses only its bad parts', () => {
  const good = { ...basicById('block').variant, id: 1, x: 0, y: 0, z: 0, rot: 0 };
  const save = (modules, more = {}) => ({ v: SAVE_VERSION, modules, wiring: null, stream: null, residents: [], ...more });
  assert.equal(readSave(null), null);
  assert.equal(readSave(save([{ ...good, family: 'gone' }])), null);
  assert.equal(readSave(save([good, good])), null, 'two pieces with one id');
  assert.equal(readSave(save([good, { ...good, id: 2, family: 'constructor' }])).dropped, 1);
  assert.equal(readSave(save([good], { stream: { cells: 'x' } })).stream, null);
  assert.equal(saveProblem(save([])), 'bad-build');
  assert.equal(saveProblem(save(Array(BUDGET_HARD_CAP + 1).fill(good))), 'too-large');
});
