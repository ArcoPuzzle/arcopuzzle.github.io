import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SNOW_MACHINE, FESTIVE_MODULES, WEATHER_PARTICLES } from '../js/config.js';
import { festiveVariant, TRAY_FESTIVE_IDS, DAILY_FESTIVE_IDS, EXCHANGE_ONLY_IDS, rollFestiveModule } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { snowNear, snowyLayout, withSnowBonus, machinesOn } from '../js/core/snow.js';
import { powerRole } from '../js/core/power.js';
import { rolesOf } from '../js/core/water.js';
import { variantMounts } from '../js/core/mounts.js';
import { analyze } from '../js/core/analysis.js';
import { walkingNetwork } from '../js/core/walking.js';
import { evaluateResidents } from '../js/core/residents.js';
import { isNoisy } from '../js/core/fx.js';
import { happyLines } from '../js/ui/happylines.js';
import { COPY } from '../js/ui/copy.js';
import { specialLevels } from '../js/core/frostspecials.js';
import { makeRng } from '../js/core/rng.js';

const place = (fv, id, x, y, z = 0) => ({ ...normalizeVariant(festiveVariant(fv, 100 + id)), id, x, y, z, rot: 0 });
const plain = (id, x, y, z = 0) => ({ ...normalizeVariant({ family: 'housing', fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const PUZZLES = new URL('../puzzles/', import.meta.url);
// Power results with the given pieces fully powered or short
const powerFor = (statuses) => ({ power: { consumers: Object.fromEntries(Object.entries(statuses).map(([id, status]) => [id, { status }])) } });

test('the Snow machine is an Exotic, one-cell piece only the Exchange sells', () => {
  const own = FESTIVE_MODULES[SNOW_MACHINE.fv];
  assert.equal(own.rarity, 'exotic');
  assert.deepEqual([own.fp, own.h], ['1x1', 1]);
  assert.deepEqual(EXCHANGE_ONLY_IDS, [SNOW_MACHINE.fv]);
  assert.ok(!TRAY_FESTIVE_IDS.includes(SNOW_MACHINE.fv) && !DAILY_FESTIVE_IDS.includes(SNOW_MACHINE.fv));
  const rng = makeRng(77);
  for (let roll = 0; roll < 2000; roll++) assert.notEqual(rollFestiveModule(rng).fv, SNOW_MACHINE.fv);
  assert.ok(WEATHER_PARTICLES[SNOW_MACHINE.fv], 'its snowfall uses the weather particles');
});

test('the Snow machine never appears in a Daily or a rung file', () => {
  const files = [...readdirSync(PUZZLES).filter((name) => name.endsWith('.json')).map((name) => new URL(name, PUZZLES)), ...readdirSync(new URL('frostline/', PUZZLES)).map((name) => new URL(`frostline/${name}`, PUZZLES))];
  assert.ok(files.length > 40);
  for (const file of files) assert.ok(!readFileSync(file, 'utf8').includes(SNOW_MACHINE.fv), String(file));
});

test('snow on and off: a powered Snow machine puts every piece in the snow; unpowered or removed, it does not', () => {
  const far = plain(1, 5, 5);
  const near = plain(2, -4, -4);
  const fence = place('snowfence', 3, -4, -3);
  const machine = place(SNOW_MACHINE.fv, 4, -1, -1);
  const without = [far, near, fence];
  assert.ok(!snowyLayout(without, machinesOn(without, powerFor({}))));
  assert.deepEqual(snowNear(without, far), [], 'too far from the fence');
  assert.deepEqual(snowNear(without, near).map((other) => other.id), [3]);
  const snowy = [...without, machine];
  const on = machinesOn(snowy, powerFor({ 4: 'full' }));
  assert.ok(snowyLayout(snowy, on));
  for (const piece of [far, near, fence]) assert.ok(snowNear(snowy, piece, on).some((other) => other.id === machine.id), `piece ${piece.id} in the snow`);
  for (const short of [powerFor({ 4: 'partial' }), powerFor({ 4: 'none' }), powerFor({}), undefined]) {
    const off = machinesOn(snowy, short);
    assert.ok(!snowyLayout(snowy, off), 'placed but unpowered: no snow');
    assert.deepEqual(snowNear(snowy, far, off), [], 'unpowered: the far piece is out of the snow');
    assert.deepEqual(snowNear(snowy, near, off).map((other) => other.id), [3], 'the fence still counts on its own');
  }
  assert.deepEqual([...machinesOn(snowy, null)], [4], 'null counts every placed machine (the Worker seedling check)');
  assert.deepEqual(snowNear(snowy.filter((piece) => piece.id !== machine.id), far, on), [], 'removing it clears the snow');
});

test('specials that need snow are met anywhere while the Snow machine stands', () => {
  const globe = place('snowglobe', 1, 5, 0);
  const without = specialLevels({ modules: [globe] })[0].full.find((need) => need.id === 'snow');
  assert.equal(without.met, false);
  const modules = [globe, place(SNOW_MACHINE.fv, 2, -5, -2)];
  const withMachine = specialLevels({ modules, services: powerFor({ 2: 'full' }) })[0].full.find((need) => need.id === 'snow');
  assert.equal(withMachine.met, true);
  assert.deepEqual(withMachine.modules, [2]);
  const unpowered = specialLevels({ modules, services: powerFor({ 2: 'partial' }) })[0].full.find((need) => need.id === 'snow');
  assert.equal(unpowered.met, false, 'an unpowered machine meets no snow need');
});

test('in a snowy Arcology anyone in an igloo and every snowman get +1.5; nothing changes unpowered or without the machine', () => {
  assert.equal(SNOW_MACHINE.igloo, 1.5);
  assert.equal(SNOW_MACHINE.snowman, 1.5);
  const igloo = place('igloo', 1, 0, 0);
  const home = plain(2, 3, 0);
  const machine = place(SNOW_MACHINE.fv, 3, -4, -4);
  const residents = [{ id: 'a', festive: null }, { id: 'b', festive: 'snowman' }, { id: 'c', festive: 'snowman' }, { id: 'd', festive: 'elf' }];
  const evaluations = [{ id: 'a', home: 1, boost: 0 }, { id: 'b', home: 2, boost: 0.5 }, { id: 'c', home: 1, boost: 0 }, { id: 'd', home: 2, boost: 0 }];
  const modules = [igloo, home, machine];
  const on = machinesOn(modules, powerFor({ 3: 'full' }));
  assert.equal(withSnowBonus(evaluations, [igloo, home], residents, on), evaluations);
  assert.equal(withSnowBonus(evaluations, modules, residents, machinesOn(modules, powerFor({ 3: 'partial' }))), evaluations, 'unpowered: no boost');
  const snowy = withSnowBonus(evaluations, modules, residents, on);
  assert.deepEqual(snowy.map((result) => result.boost), [1.5, 2, 3, 0]);
  assert.deepEqual(snowy[0].boosts, [{ source: SNOW_MACHINE.fv, by: 3, value: 1.5, why: 'igloo' }]);
  assert.deepEqual(snowy[2].boosts.map((boost) => boost.why), ['igloo', 'snowman']);
  // A puzzle without happiness boosts (a Daily or a rung) is left alone
  const daily = [{ id: 'b', home: 2 }];
  assert.deepEqual(withSnowBonus(daily, [home, machine], residents, on), daily);
});

test('the breakdown names each snow boost', () => {
  const graded = { unmet: [], hates: [], boosts: [{ source: SNOW_MACHINE.fv, by: 3, value: 1.5, why: 'igloo' }, { source: SNOW_MACHINE.fv, by: 3, value: 1.5, why: 'snowman' }], score: 3, percent: 100 };
  const lines = happyLines(graded, 100);
  assert.equal(lines[0], COPY.happySnow.igloo.replace('{points}', '+1.5'));
  assert.equal(lines[1], COPY.happySnow.snowman.replace('{points}', '+1.5'));
  assert.ok(lines[0].includes('igloo') && lines[1].includes('snowman'));
});

test('the Snow machine needs 0.5 power and no water, through a power port on its own wall', () => {
  const machine = place(SNOW_MACHINE.fv, 1, 0, 0);
  assert.deepEqual(powerRole(machine), { kind: 'consumer', demand: 0.5 });
  assert.ok(!rolesOf(machine, new Set([1])).some((role) => role.kind === 'consumer'), 'no water demand');
  const ports = variantMounts(machine);
  assert.deepEqual(ports.map((port) => port.type), ['power']);
  const [x, y, z] = ports[0].position;
  assert.equal(ports[0].side, 1);
  assert.ok(x > 3 && x < 22 && y === 22 && z > 1.2 && z < 7, 'on the plant room wall, under its roof');
  assert.deepEqual(variantMounts(place(SNOW_MACHINE.fv, 2, 0, 0)).map((port) => port.position), [ports[0].position], 'the same spot on every machine');
});

test('the Snow machine is never industry, smoke or noise for anyone', () => {
  const home = plain(1, 0, 0);
  const machine = place(SNOW_MACHINE.fv, 2, 1, 0);
  const modules = [home, machine];
  const results = { services: {}, analysis: analyze(modules), walking: walkingNetwork(modules), lights: { sources: [], cells: [] } };
  const resident = { id: 'a', name: 'Test', looks: 1, needs: [], wants: [{ id: 'calm', cells: 3 }], hates: [{ id: 'industry', cells: 3 }, { id: 'noise' }], dream: null, start: null };
  const judged = evaluateResidents(modules, results, [resident], { a: 1 })[0];
  assert.equal(judged.wants[0].met, true, 'a calm want is met beside it');
  assert.deepEqual(judged.hates.map((hate) => hate.triggered), [false, false], 'no industry, smoke or noise hate');
  assert.equal(isNoisy(machine), false);
  const tank = { ...normalizeVariant({ family: 'tankfarm', fp: '2x2', h: 2, seed: 5, mask: 15, roof: false }), id: 2, x: 1, y: 0, z: 0, rot: 0 };
  const plainTank = evaluateResidents([home, tank], { ...results, analysis: analyze([home, tank]), walking: walkingNetwork([home, tank]) }, [resident], { a: 1 })[0];
  assert.equal(plainTank.hates[0].triggered, true, 'a plain Tank farm in the same spot still counts as industry');
});
