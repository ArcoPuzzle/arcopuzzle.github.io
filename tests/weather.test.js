import test from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER_CARDS, WEATHER_RULES, WEATHER_LATER, CELL_MM, STORY_MM } from '../js/config.js';
import { weatherOf, weatherScale, weatherFx, weatherUnits, frozenLines, thawedWiring, weatherTrait, markFrozen } from '../js/core/weather.js';
import { festiveVariant } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { attachFx, fxOf } from '../js/core/fx.js';
import { powerRole } from '../js/core/power.js';
import { rolesOf } from '../js/core/water.js';
import { WANTS, HATES, rollResident } from '../js/core/residents.js';
import { trayPieces, weatherResidents, cardOf, rungCount } from '../js/core/rungmaker.js';

const festive = (fv, id, x, y, z = 0) => ({ ...normalizeVariant(festiveVariant(fv, 99)), id, x, y, z, rot: 0 });
const plain = (family, id, x, y, z = 0) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const scored = (modules, fx) => attachFx(modules.map((instance) => ({ ...instance })), { fx, rules: { heads: {}, budget: null } });
const at = (x, y, z) => [(x + 0.5) * CELL_MM, (y + 0.5) * CELL_MM, (z + 0.5) * STORY_MM];

test('six weather cards deal the pool, and the Special build card (Run E3) plays its own rungs', () => {
  assert.deepEqual(WEATHER_CARDS, ['lightsnow', 'snowstorm', 'coldsnap', 'longnight', 'blizzard', 'thaw']);
  assert.deepEqual(WEATHER_LATER, []);
  for (const card of WEATHER_CARDS) assert.ok(WEATHER_RULES[card], card);
  assert.equal(weatherOf({ weather: 'special' }), 'special', 'Special build has its card now');
  assert.deepEqual(weatherFx('special', [plain('solar', 1, 0, 0), plain('well', 2, 1, 0)]), {}, 'and scales no source');
  assert.equal(weatherOf({ date: '2027-01-04' }), null, 'a Daily has no weather');
});

test('each card scales only the sources its rule names', () => {
  const cases = [
    ['lightsnow', 'well', false, { power: 1, water: 0.5 }], ['lightsnow', 'well', true, { power: 1, water: 1 }], ['lightsnow', 'raincatcher', false, { power: 1, water: 0.5 }],
    ['snowstorm', 'solar', false, { power: 0, water: 1 }], ['snowstorm', 'solar', true, { power: 1, water: 1 }], ['snowstorm', 'turbine', false, { power: 1.5, water: 1 }],
    ['longnight', 'solar', true, { power: 0.5, water: 1 }], ['longnight', 'turbine', false, { power: 1, water: 1 }],
    ['thaw', 'raincatcher', false, { power: 1, water: 2 }], ['thaw', 'well', false, { power: 1, water: 1 }],
    ['coldsnap', 'solar', false, { power: 1, water: 1 }], ['blizzard', 'raincatcher', false, { power: 1, water: 1 }],
  ];
  for (const [card, family, warm, want] of cases) assert.deepEqual({ ...weatherScale(card, { family }, warm) }, want, `${card} ${family} warm ${warm}`);
});

test('a scaled source rounds down to a quarter unit and a factor of one leaves units alone', () => {
  assert.equal(weatherUnits(3, 0.5), 1.5);
  assert.equal(weatherUnits(1.5, 0.5), 0.75);
  assert.equal(weatherUnits(1.3, 1.5), 1.75);
  assert.equal(weatherUnits(2.7, 1), 2.7);
});

test('Snowstorm: solar under snow makes nothing until a hearth warms it; turbines make half again', () => {
  const far = [plain('solar', 1, 0, 0), plain('turbine', 2, 5, 0), festive('hearth', 3, 5, 5)];
  const fx = weatherFx('snowstorm', far);
  assert.deepEqual(fx[1], { scale: { power: 0, water: 1 } });
  assert.deepEqual(fx[2], { scale: { power: 1.5, water: 1 } });
  const cold = scored(far, fx);
  assert.equal(powerRole(cold[0]).supply, 0);
  assert.ok(powerRole(cold[1]).supply > powerRole(plain('turbine', 2, 5, 0)).supply);
  const near = [plain('solar', 1, 0, 0), festive('hearth', 3, 1, 0)];
  assert.equal(weatherFx('snowstorm', near)[1], undefined, 'a warm panel works');
});

test('Light snow halves a cold rain catcher and Thaw doubles it; the plain piece is unchanged', () => {
  const catcher = plain('raincatcher', 1, 0, 0);
  const own = rolesOf(catcher).find((role) => role.kind === 'source').supply;
  const supplyUnder = (card) => rolesOf(scored([catcher], weatherFx(card, [catcher]))[0]).find((role) => role.kind === 'source').supply;
  assert.equal(supplyUnder('lightsnow'), weatherUnits(own, 0.5));
  assert.equal(supplyUnder('thaw'), weatherUnits(own, 2));
  assert.equal(supplyUnder('coldsnap'), own);
  assert.deepEqual({ ...fxOf(catcher).scale }, { power: 1, water: 1 }, 'no effects: no scale');
});

test('Cold snap freezes a water line unless an end piece or a bend point is warm', () => {
  const well = plain('well', 1, 0, 0);
  const home = plain('housing', 2, 4, 0);
  const line = { a: { module: 1, index: 0 }, b: { module: 2, index: 0 }, type: 'water' };
  const wire = { a: { module: 1, index: 1 }, b: { module: 2, index: 1 }, type: 'power' };
  const wiring = { connections: [line, wire], cuts: [] };
  assert.deepEqual(frozenLines('coldsnap', [well, home], wiring), [0], 'the pipe freezes, the wire never does');
  assert.deepEqual(frozenLines('coldsnap', [well, home, festive('hearth', 3, 5, 0)], wiring), [], 'a warm end keeps it running');
  const bent = { connections: [{ ...line, pivots: [at(2, 2, 0)] }], cuts: [] };
  assert.deepEqual(frozenLines('coldsnap', [well, home, festive('hearth', 3, 2, 3)], bent), [], 'a bend in the warmth keeps it running');
  assert.deepEqual(frozenLines('lightsnow', [well, home], wiring), [], 'only Cold snap freezes lines');
  const thawed = thawedWiring('coldsnap', [well, home], wiring);
  assert.deepEqual(thawed.frozen, [0]);
  assert.deepEqual(thawed.wiring.connections, [wire]);
});

test('Blizzard and Thaw give every resident a weather trait that is never rolled', () => {
  assert.deepEqual(weatherTrait('blizzard'), { kind: 'want', trait: { id: 'sheltered', floor: WEATHER_RULES.blizzard.above, cells: WEATHER_RULES.blizzard.shelter } });
  assert.deepEqual(weatherTrait('thaw'), { kind: 'hate', trait: { id: 'flood', floor: WEATHER_RULES.thaw.floor } });
  assert.equal(weatherTrait('coldsnap'), null);
  assert.ok(WANTS.sheltered.weather && HATES.flood.weather);
  for (let seed = 1; seed <= 300; seed++) {
    const resident = rollResident(seed, 'r1', { amenities: ['canteen'], hates: [1, 2], dream: 1, others: ['r2'], names: [], start: null });
    assert.ok(![...resident.wants, ...resident.hates].some((trait) => trait.id === 'sheltered' || trait.id === 'flood'));
  }
});

test('weather residents: marks for a share, card traits for all, each marked wx and never a clash', () => {
  const residents = ['r1', 'r2', 'r3'].map((id, index) => ({ id, name: 'A', wants: [{ id: 'water' }], hates: index === 0 ? [{ id: 'warm' }] : [], dream: null }));
  const snow = weatherResidents(residents, 'lightsnow', 'seed');
  const marked = snow.filter((resident) => resident.wants.some((want) => want.id === 'warm' && want.wx));
  assert.equal(marked.length, 1);
  assert.notEqual(marked[0].id, 'r1', 'a resident who hates warmth is never marked to want it');
  const thaw = weatherResidents([{ id: 'r1', name: 'A', wants: [{ id: 'low', floor: 1 }], hates: [], dream: null }, { id: 'r2', name: 'B', wants: [], hates: [], dream: null }], 'thaw', 'seed');
  assert.equal(thaw[0].hates.length, 0, 'floor 1 wanted: no flood hate');
  assert.deepEqual(thaw[1].hates, [{ id: 'flood', floor: 1, wx: true }]);
  assert.deepEqual(trayPieces('longnight', [{ wants: [{ id: 'cocoa' }] }]), ['stringlights', 'cocoastand']);
  assert.deepEqual(trayPieces('thaw', [{ wants: [{ id: 'warm' }] }]), ['hearth']);
});

test('the pool covers every live day plus spares, spread evenly across the cards', () => {
  assert.equal(rungCount(), 42);
  const counts = {};
  for (let index = 0; index < rungCount(); index++) counts[cardOf(index)] = (counts[cardOf(index)] || 0) + 1;
  assert.deepEqual(Object.values(counts), [7, 7, 7, 7, 7, 7]);
});

test('Cold snap marks its frozen water lines in the scene and leaves the rest alone', () => {
  const connections = [
    { type: 'water', a: { module: 'm1', index: 0 }, b: { module: 'm2', index: 1 } },
    { type: 'water', a: { module: 'm2', index: 2 }, b: { module: 'm3', index: 0 } },
    { type: 'power', a: { module: 'm1', index: 1 }, b: { module: 'm3', index: 1 } },
  ];
  const pipes = [
    { from: { module: 'm2', index: 1 }, to: { module: 'm1', index: 0 } },
    { from: { module: 'm2', index: 2 }, to: { module: 'm3', index: 0 } },
  ];
  const marked = markFrozen(pipes, connections, [0, 2]);
  assert.deepEqual(marked.map((pipe) => !!pipe.frozen), [true, false]);
  assert.equal(markFrozen(pipes, connections, []), pipes);
  assert.equal(markFrozen(pipes, connections, null), pipes);
});
