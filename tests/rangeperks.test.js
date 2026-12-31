import test from 'node:test';
import assert from 'node:assert/strict';
import { PERKS, FESTIVE_PERK_POOL, CELL_MM } from '../js/config.js';
import { computeEffects, perkReach } from '../js/core/perkeffects.js';
import { rollPerks, perkRange } from '../js/core/perks.js';
import { perkFocus } from '../js/core/focus.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { festiveVariant } from '../js/core/festive.js';
import { perkLine, perkName, perkValue, perkDownside } from '../js/ui/perktext.js';
import { COPY } from '../js/ui/copy.js';

const RANGE_PERKS = ['busybody', 'birdwatcher', 'meterreader', 'junkdealer', 'stonecarver', 'caretaker', 'townplanner', 'wreathmaker', 'partyhost'];
const RARITIES = ['common', 'rare', 'landmark', 'exotic'];
const place = (family, id, x, y = 0, z = 0) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const festive = (kind, id, x, y = 0) => ({ ...normalizeVariant(festiveVariant(kind, id)), id, x, y, z: 0, rot: 0 });
const low = (id) => Object.fromEntries(Object.entries(PERKS[id].up).map(([stat, range]) => [stat, range[0]]));
const person = (key, home, id = null, more = {}) => ({ key, home, rarity: 'common', perks: id ? { v: 1, perks: [{ id, values: low(id) }], prefers: null } : null, ...more });
const run = (modules, residents) => computeEffects({ modules, residents, arcology: true });
const HOME = place('housing', 1, 0);
const reachOf = (id, modules, residents = []) => {
  const people = [person('a', 1, id), ...residents].map((item) => ({ ...item, at: modules.find((instance) => instance.id === item.home) }));
  return perkReach(id, low(id), people[0], people, modules);
};

test('every perk with a range draws it when hovered', () => {
  for (const id of Object.keys(PERKS).filter((perk) => PERKS[perk].reach)) {
    const reach = reachOf(id, [HOME]);
    assert.ok(reach, `${id} has a range to show`);
    const { shapes } = perkFocus([{ reach, home: HOME }]);
    assert.ok(shapes.length > 0, id);
    if (id === 'warmhands') assert.deepEqual([shapes[0].type, shapes[0].radius], ['sphere', PERKS.warmhands.reach * CELL_MM]);
    else if (id !== 'celebrity') assert.deepEqual([shapes[0].type, shapes[0].max[0] - CELL_MM], ['box', PERKS[id].reach * CELL_MM], id);
  }
});

test('older festive perks light what their effect counts', () => {
  const modules = [HOME, place('stair', 2, 2), place('stair', 3, 3), festive('reindeerstable', 4, 0, 2), place('housing', 5, 1), place('housing', 6, 2, 2)];
  assert.ok(reachOf('icesculptor', modules).modules.includes(2) && !reachOf('icesculptor', modules).modules.includes(3));
  assert.deepEqual(reachOf('reindeerwhisperer', modules).modules, [4]);
  const others = [person('b', 5), person('c', 6, 'carols')];
  assert.deepEqual(reachOf('carols', modules, others).residents, ['b', 'c']);
  assert.deepEqual(reachOf('hotcocoa', modules, others).residents, ['b'], 'the nearest one');
  assert.deepEqual(reachOf('chimneysweep', modules, others).residents, ['a', 'b']);
  assert.deepEqual([reachOf('heist', modules, others).modules, reachOf('heist', modules, others).residents], [[4], ['c']]);
  assert.ok(reachOf('warmhands', modules).modules.includes(5) && !reachOf('warmhands', modules).modules.includes(3));
});

test('range perks have names and filled lines at every rarity, and the draw reaches each', () => {
  for (const id of RANGE_PERKS) {
    assert.notEqual(perkName(id), id);
    for (const rarity of RARITIES) {
      const values = Object.fromEntries(Object.keys(PERKS[id].up).map((stat) => [stat, perkRange(id, stat, rarity)[1]]));
      assert.doesNotMatch(perkLine(id, values, rarity) + perkValue(id, values), /[{}]|undefined|NaN/, id);
      if (id !== 'partyhost') assert.match(perkLine(id, values, rarity), new RegExp(`within ${PERKS[id].reach} cells`), id);
    }
  }
  assert.match(perkDownside('junkdealer'), /within 2 cells/);
  const drawn = new Set(Array.from({ length: 4000 }, (unused, index) => rollPerks((index * 2654435761) >>> 0, RARITIES[index % 4], null, { chance: false }).perks.map((perk) => perk.id)).flat());
  for (const id of RANGE_PERKS) assert.ok(PERKS[id].tier === 'festive' ? FESTIVE_PERK_POOL.includes(id) : drawn.has(id), id);
});

test('perks for the holder count what stands in range, up to their most, and are off without any', () => {
  const cases = {
    birdwatcher: ['farm', (result) => result.residents.a.boost, 0.25, 'no-greens'],
    meterreader: ['smallpump', (result) => result.residents.a.rent.flat, 1, 'no-meters'],
    junkdealer: ['smokestack', (result) => result.residents.a.rent.flat, 1, 'no-industry'],
  };
  for (const [id, [family, read, step, reason]] of Object.entries(cases)) {
    const { reach, most } = PERKS[id];
    const beside = (count, x) => [HOME, ...Array.from({ length: count }, (unused, index) => place(family, index + 2, x, index))];
    assert.equal(read(run(beside(1, reach), [person('a', 1, id)])), step, id);
    assert.equal(read(run(beside(3, 1), [person('a', 1, id)])), step * most, `${id} capped`);
    const off = run(beside(1, reach + 1), [person('a', 1, id)]);
    assert.deepEqual([read(off), off.perks[0].reason], [0, reason], id);
    assert.ok(COPY.perkReasons[reason]);
  }
  const wreaths = [HOME, ...[1, 2, 3, 4].map((x, index) => festive('snowfence', index + 2, x, 1))];
  assert.equal(run(wreaths, [person('a', 1, 'wreathmaker')]).residents.a.rent.flat, 3);
  // A Junk Dealer's neighbours mind
  const sour = run([HOME, place('smokestack', 2, 1), place('housing', 3, 2), place('housing', 4, 3)], [person('a', 1, 'junkdealer'), person('b', 3), person('c', 4)]);
  assert.deepEqual([sour.residents.b.boost, sour.residents.c.boost], [-0.25, 0]);
});

test('Busybody, Party host, Caretaker and Town Planner stop at their range and count', () => {
  const homes = [HOME, ...[1, 2, 3, 4, 5].map((x) => place('housing', x + 1, x))];
  const mood = (count) => run(homes, [person('a', 1, 'busybody'), ...Array.from({ length: count }, (unused, index) => person(`n${index}`, 2))]);
  assert.deepEqual([1, 2, 4, 8].map((count) => mood(count).residents.a.boost), [0, 0.25, 0.5, 0.5]);
  assert.equal(mood(1).perks[0].reason, 'few-residents');
  const party = run(homes, [person('a', 1, 'partyhost'), person('b', 2, null, { festive: 'elf' }), person('c', 3), person('d', 4, 'carols'), person('e', 5, null, { festive: 'elf' })]);
  // d's own Carols lift b and c, not themselves
  assert.deepEqual(['b', 'c', 'd', 'e'].map((key) => party.residents[key].boosts.filter((boost) => boost.source === 'partyhost').length), [1, 0, 1, 0]);
  const ring = [HOME, ...[[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [3, 0]].map(([x, y], index) => place('housing', index + 2, x, y))];
  const cared = run(ring, [person('a', 1, 'caretaker')]).extra.power;
  assert.deepEqual(cared, { 2: -0.25, 3: -0.25, 4: -0.25, 5: -0.25 }, 'four nearest');
  assert.deepEqual(reachOf('caretaker', ring).modules, [2, 3, 4, 5]);
  const town = [HOME, place('library', 2, 1), place('library', 3, 2), place('clinic', 4, 4), place('gym', 5, 5)];
  assert.equal(run(town, [person('a', 1, 'townplanner')]).capacity, 2, 'two kinds in range');
});

test('a Stone Carver doubles decor for a Mason, never on top of an Ice sculptor', () => {
  const stairs = [0, 1, 2, 3, 4].map((y) => place('stair', y + 10, 1, y - 2));
  const modules = [HOME, place('housing', 2, 0, 1), place('housing', 3, 0, -1), ...stairs];
  const capacity = (...perks) => run(modules, [person('m', 1, 'mason'), ...perks.map((id, index) => person(`p${index}`, index + 2, id))]).capacity;
  assert.ok(capacity('stonecarver') > capacity());
  assert.equal(capacity('stonecarver', 'icesculptor'), capacity('stonecarver'));
  assert.equal(capacity('stonecarver'), capacity('icesculptor'));
});
