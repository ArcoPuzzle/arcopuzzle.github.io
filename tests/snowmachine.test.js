import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SNOW_MACHINE, FESTIVE_MODULES, WEATHER_PARTICLES } from '../js/config.js';
import { festiveVariant, TRAY_FESTIVE_IDS, DAILY_FESTIVE_IDS, EXCHANGE_ONLY_IDS, rollFestiveModule } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { snowNear, snowyLayout, withSnowBonus } from '../js/core/snow.js';
import { specialLevels } from '../js/core/frostspecials.js';
import { makeRng } from '../js/core/rng.js';

const place = (fv, id, x, y, z = 0) => ({ ...normalizeVariant(festiveVariant(fv, 100 + id)), id, x, y, z, rot: 0 });
const plain = (id, x, y, z = 0) => ({ ...normalizeVariant({ family: 'housing', fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const PUZZLES = new URL('../puzzles/', import.meta.url);

test('the Snow machine is an Exotic, Landmark-sized piece only the Exchange sells', () => {
  const own = FESTIVE_MODULES[SNOW_MACHINE.fv];
  assert.equal(own.rarity, 'exotic');
  assert.equal(own.fp, '2x2');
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

test('snow on and off: a placed Snow machine puts every piece in the snow, removing it clears it', () => {
  const far = plain(1, 5, 5);
  const near = plain(2, -4, -4);
  const fence = place('snowfence', 3, -4, -3);
  const machine = place(SNOW_MACHINE.fv, 4, -1, -1);
  const without = [far, near, fence];
  assert.ok(!snowyLayout(without));
  assert.deepEqual(snowNear(without, far), [], 'too far from the fence');
  assert.deepEqual(snowNear(without, near).map((other) => other.id), [3]);
  const snowy = [...without, machine];
  assert.ok(snowyLayout(snowy));
  for (const piece of [far, near, fence]) assert.ok(snowNear(snowy, piece).some((other) => other.id === machine.id), `piece ${piece.id} in the snow`);
  assert.deepEqual(snowNear(snowy.filter((piece) => piece.id !== machine.id), far), [], 'removing it clears the snow');
});

test('specials that need snow are met anywhere while the Snow machine stands', () => {
  const globe = place('snowglobe', 1, 5, 0);
  const without = specialLevels({ modules: [globe] })[0].full.find((need) => need.id === 'snow');
  assert.equal(without.met, false);
  const withMachine = specialLevels({ modules: [globe, place(SNOW_MACHINE.fv, 2, -5, -2)] })[0].full.find((need) => need.id === 'snow');
  assert.equal(withMachine.met, true);
  assert.deepEqual(withMachine.modules, [2]);
});

test('in a snowy Arcology igloo homes and snowmen get their boost; nothing changes without the machine', () => {
  const igloo = place('igloo', 1, 0, 0);
  const home = plain(2, 3, 0);
  const machine = place(SNOW_MACHINE.fv, 3, -4, -4);
  const residents = [{ id: 'a', festive: null }, { id: 'b', festive: 'snowman' }, { id: 'c', festive: 'snowman' }, { id: 'd', festive: 'elf' }];
  const evaluations = [{ id: 'a', home: 1, boost: 0 }, { id: 'b', home: 2, boost: 0.5 }, { id: 'c', home: 1, boost: 0 }, { id: 'd', home: 2, boost: 0 }];
  assert.equal(withSnowBonus(evaluations, [igloo, home], residents), evaluations);
  const snowy = withSnowBonus(evaluations, [igloo, home, machine], residents);
  assert.deepEqual(snowy.map((result) => result.boost), [SNOW_MACHINE.igloo, 0.5 + SNOW_MACHINE.snowman, SNOW_MACHINE.igloo + SNOW_MACHINE.snowman, 0]);
  assert.deepEqual(snowy[0].boosts, [{ source: SNOW_MACHINE.fv, by: 3, value: SNOW_MACHINE.igloo }]);
  // A puzzle without happiness boosts (a Daily or a rung) is left alone
  const daily = [{ id: 'b', home: 2 }];
  assert.deepEqual(withSnowBonus(daily, [home, machine], residents), daily);
});
