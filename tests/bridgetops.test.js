import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeVariant } from '../js/core/catalog.js';
import { analyze } from '../js/core/analysis.js';
import { walkingNetwork } from '../js/core/walking.js';
import { evaluateResidents } from '../js/core/residents.js';
import { buildingRuleOf } from '../js/core/puzzle.js';
import { scoreRulesOn } from '../js/core/scorerules.js';
import { BUILDING_RULES } from '../js/core/buildings.js';
import { createBuild } from '../js/core/build.js';
import { DAILY_BRIDGE_TOPS_AFTER } from '../js/config.js';

// Run S1, now the Daily of 2026-12-31 only: bridge cells resting on a tower count as part of it
const part = (id, family, fp, x, y, z, h = 1) => ({ ...normalizeVariant({ family, fp, h, seed: 3, mask: 15, roof: false }), id, x, y, z, rot: 0 });
// Two towers two floors high, a 3 cell bridge resting on both, its middle cell in the air
const TOWERS = [part(1, 'housing', '1x1', 0, 0, 0, 2), part(2, 'housing', '1x1', 2, 0, 0, 2), part(3, 'walkway', '1x3', 0, 0, 2)];
const dreamMet = (modules, dream, home = 1, options = { buildingRule: BUILDING_RULES.tops }, effects = null) => {
  const resident = { id: 'a', name: 'Test', looks: 1, needs: [], wants: [], hates: [], dream, start: null };
  return evaluateResidents(modules, { analysis: analyze(modules), walking: walkingNetwork(modules), services: {}, lights: { sources: [], cells: [] } }, [resident], { a: home }, effects, options)[0].dream.met;
};
const tall = (floors) => ({ kind: 'dream', id: 'tall', floors });

test('a market on the resting end of a bridge is in that tower only', () => {
  const modules = [...TOWERS, part(4, 'market', '1x1', 0, 0, 3)];
  assert.equal(dreamMet(modules, { id: 'market' }), true);
  assert.equal(dreamMet(modules, { id: 'market' }, 2), false, 'the other tower stays its own building');
  assert.equal(dreamMet([...TOWERS, { ...modules[modules.length - 1], es: 'newyear27' }], { id: 'market' }), true, 'the New Year market stall counts');
  assert.equal(dreamMet(modules, { id: 'market' }, 1, { buildingRule: BUILDING_RULES.mass }), false, 'older Dailies keep the old count');
});

test('a market over the span is in neither tower', () => {
  const modules = [...TOWERS, part(4, 'market', '1x1', 1, 0, 3)];
  assert.equal(dreamMet(modules, { id: 'market' }), false);
  assert.equal(dreamMet(modules, { id: 'market' }, 2), false);
});

test('resting bridge cells and what stands on them add floors, the span adds none', () => {
  assert.equal(dreamMet(TOWERS, tall(3)), true, 'the bridge is the third floor');
  assert.equal(dreamMet(TOWERS, tall(4)), false);
  assert.equal(dreamMet([...TOWERS, part(4, 'core', '1x1', 0, 0, 3, 2)], tall(5)), true);
  assert.equal(dreamMet([...TOWERS, part(4, 'core', '1x1', 1, 0, 3, 2)], tall(4)), false);
  // A bridge touching a tower's side rests on nothing there
  const low = [part(1, 'housing', '1x1', 0, 0, 0), part(5, 'core', '1x1', 1, 0, 0, 2), part(3, 'walkway', '1x3', 1, 0, 2)];
  assert.equal(dreamMet(low, tall(3)), true, 'joined through the core it rests on');
});

test('a second bridge on the first counts through its resting cells', () => {
  const modules = [...TOWERS, part(4, 'walkway', '1x3', -2, 0, 3)];
  assert.equal(dreamMet(modules, tall(4)), true);
  assert.equal(dreamMet([...modules, part(5, 'core', '1x1', -2, 0, 4)], tall(5)), false, 'over the free end');
});

test('a home on the resting end is in the tower, and the bridge dream is unchanged', () => {
  const modules = [...TOWERS, part(4, 'housing', '1x1', 0, 0, 3), part(5, 'core', '1x1', 0, 1, 0), part(6, 'market', '1x1', 0, 1, 1)];
  assert.equal(dreamMet(modules, { id: 'market' }, 4), true, 'the tower under it has a market');
  for (const home of [1, 2, 4]) for (const buildingRule of [BUILDING_RULES.tops, BUILDING_RULES.mass]) assert.equal(dreamMet(modules, { id: 'bridge' }, home, { buildingRule }), true);
  const lone = TOWERS.filter((instance) => instance.id !== 2);
  for (const buildingRule of [BUILDING_RULES.tops, BUILDING_RULES.mass]) assert.equal(dreamMet(lone, { id: 'bridge' }, 1, { buildingRule }), false);
});

test('each Daily keeps the rule of its date, par searches the oldest', () => {
  assert.equal(buildingRuleOf({ date: DAILY_BRIDGE_TOPS_AFTER }), BUILDING_RULES.mass);
  assert.equal(buildingRuleOf({ date: '2026-12-31' }), BUILDING_RULES.tops);
  assert.equal(buildingRuleOf({ date: '2027-01-01' }), BUILDING_RULES.towers);
  assert.equal(buildingRuleOf({}), BUILDING_RULES.towers, 'rungs and Infinite');
  assert.equal(buildingRuleOf({ effects: {} }), BUILDING_RULES.towers, 'the Arcology');
  assert.equal(buildingRuleOf({ effects: {}, parSearch: true }), BUILDING_RULES.mass);
  assert.equal(scoreRulesOn('2027-01-01').name, 'towers');
  assert.equal(scoreRulesOn('2026-12-31').name, 'bridge-tops');
  assert.equal(scoreRulesOn(DAILY_BRIDGE_TOPS_AFTER).name, 'near-rules');
});

test('a market a player can really place on a full bridge counts for the tower under it', () => {
  const build = createBuild();
  const pieces = [part(0, 'housing', '1x1', 0, 0, 0, 2), part(0, 'housing', '1x1', 2, 0, 0, 2), part(0, 'bridge', '2x3', 0, 0, 2), part(0, 'market', '1x1', 0, 0, 3)];
  const ids = pieces.map((piece) => build.place(piece)).map((result) => {
    assert.ok(result.ok, result.reason);
    return result.id;
  });
  assert.equal(dreamMet(build.modules, { id: 'market' }, ids[0]), true);
  assert.equal(dreamMet(build.modules, { id: 'market' }, ids[1]), false);
});
