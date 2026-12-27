import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeVariant } from '../js/core/catalog.js';
import { analyze } from '../js/core/analysis.js';
import { walkingNetwork } from '../js/core/walking.js';
import { evaluateResidents } from '../js/core/residents.js';
import { CELL_MM, STORY_MM, CABLE_CLUTTER_CELLS, CABLE_CLUTTER_OLD_CELLS, DAILY_NEAR_RULES_AFTER, GLARE_LEVELS, FESTIVE_MODULES } from '../js/config.js';
import { cableCellsOf, nearRulesOn } from '../js/core/puzzle.js';
import { scoreRulesOn } from '../js/core/scorerules.js';
import { checkPlacement } from '../js/core/placement.js';
import { worldFromModules } from '../js/core/grid.js';
import { festiveVariant } from '../js/core/festive.js';
import { lightPlan } from '../js/core/lights.js';
import { warmthFocus } from '../js/core/focus.js';
import { COPY } from '../js/ui/copy.js';
import { warmthText } from '../js/ui/cards.js';
import { helpValues, HELP_PAGES } from '../js/ui/helppages.js';
import { helpFill } from '../js/ui/helpwiki.js';

// Run FL1 rules: Cable clutter within 1 cell, glare near the light's floor, penthouse tops, warmth lines
const part = (id, family, fp, h, x, y, z) => ({ ...normalizeVariant({ family, fp, h, seed: 3, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const LONE = [part(1, 'housing', '1x1', 1, 0, 0, 0)];
const resident = (hates) => ({ id: 'a', name: 'Test', looks: 1, needs: [], wants: [], hates, dream: null, start: null });
const judge = (modules, hates, results, options = {}) => evaluateResidents(modules, { analysis: analyze(modules), walking: walkingNetwork(modules), services: {}, lights: { sources: [], cells: [] }, ...results }, [resident(hates)], { a: 1 }, null, options)[0].hates[0];

test('Cable clutter counts wires within 1 cell; Dailies up to the change keep 2', () => {
  assert.equal(CABLE_CLUTTER_CELLS, 1);
  const run = (link, cellX) => ({ link, from: { module: 2 }, to: { module: 9 }, points: [[(cellX + 0.5) * CELL_MM, -3 * CELL_MM, STORY_MM / 2], [(cellX + 0.5) * CELL_MM, 3 * CELL_MM, STORY_MM / 2]] });
  const two = { services: { wires: [run(1, 1), run(2, 2)] } };
  assert.equal(judge(LONE, [{ id: 'cables' }], two).triggered, false, 'a wire 2 cells off no longer counts');
  assert.equal(judge(LONE, [{ id: 'cables' }], { services: { wires: [run(1, 1), run(2, -1)] } }).triggered, true, 'two wires 1 cell off');
  assert.equal(judge(LONE, [{ id: 'cables' }], two, { cableCells: CABLE_CLUTTER_OLD_CELLS }).triggered, true, 'an older Daily keeps 2 cells');
  assert.equal(cableCellsOf({ date: DAILY_NEAR_RULES_AFTER }), CABLE_CLUTTER_OLD_CELLS, 'today and earlier keep the old reach');
  assert.equal(cableCellsOf({ date: '2026-12-28' }), CABLE_CLUTTER_CELLS);
  assert.equal(cableCellsOf({ date: '2026-12-01', effects: {} }), CABLE_CLUTTER_CELLS, 'the Arcology and Infinite always use the new reach');
  assert.equal(scoreRulesOn('2026-12-28').name, 'near-rules');
  assert.equal(scoreRulesOn(DAILY_NEAR_RULES_AFTER).name, 'power-sum');
});

test('glare reaches homes on the light floor or one up or down, never straight above or below', () => {
  assert.equal(GLARE_LEVELS, 1);
  const flood = (cellX, level) => ({ lights: { sources: [{ module: 9, kind: 'floodlight', point: [(cellX + 0.5) * CELL_MM, 0.5 * CELL_MM, level * STORY_MM + 10], base: level * STORY_MM, radius: 3.5, lit: true }], cells: [] } });
  assert.equal(judge(LONE, [{ id: 'glare' }], flood(2, 0)).triggered, true, 'same floor');
  assert.equal(judge(LONE, [{ id: 'glare' }], flood(2, 1)).triggered, true, 'one floor up');
  assert.equal(judge(LONE, [{ id: 'glare' }], flood(1, 2)).triggered, false, 'two floors up');
  assert.equal(judge(LONE, [{ id: 'glare' }], flood(0, 1)).triggered, false, 'straight above the home');
  assert.equal(judge(LONE, [{ id: 'glare' }], flood(1, 2), { glareLevel: false }).triggered, true, 'older Dailies reach every way');
  assert.equal(nearRulesOn({ date: DAILY_NEAR_RULES_AFTER }), false);
  assert.equal(nearRulesOn({ date: '2026-12-28' }), true);
});

test('string lights light homes but cause no glare; floodlit festive pieces still do', () => {
  assert.ok(!FESTIVE_MODULES.stringlights.glare);
  for (const fv of ['icerink', 'treeplaza']) assert.equal(FESTIVE_MODULES[fv].glare, true, fv);
  const lights = { ...normalizeVariant(festiveVariant('stringlights', 5)), id: 2, x: 1, y: 0, z: 0, rot: 0 };
  const plan = lightPlan([...LONE, lights], null);
  const own = plan.sources.filter((source) => source.module === 2);
  assert.ok(own.every((source) => source.kind !== 'floodlight'), 'no string light source is a floodlight');
});

test('a penthouse carries only rain catchers and solar panels', () => {
  const penthouse = part(1, 'penthouse', '1x2', 1, 0, 0, 0);
  const world = worldFromModules([penthouse]);
  const on = (family) => checkPlacement(world, part(2, family, '1x1', 1, 0, 0, 1), { penthouseTops: true });
  assert.equal(on('raincatcher').ok, true);
  assert.equal(on('solar').ok, true);
  assert.deepEqual([on('housing').ok, on('housing').reason], [false, 'Only rain catchers and solar panels can sit on a penthouse']);
  assert.equal(on('turbine').ok, false);
  assert.equal(checkPlacement(world, part(2, 'housing', '1x1', 1, 0, 0, 1)).ok, true, 'without the rule (the Sandbox generator, older Dailies) as before');
  const house = part(2, 'housing', '1x1', 1, 0, 0, 1);
  const under = checkPlacement(worldFromModules([house]), penthouse, { penthouseTops: true });
  assert.equal(under.ok, false, 'a penthouse may not go under a house');
});

test('heat sources say how far their warmth reaches, and the hover shows it from their centre', () => {
  assert.equal(warmthText(2), 'Gives warmth within 2 cells');
  assert.equal(warmthText(1.5), 'Gives warmth within 1.5 cells');
  assert.ok(COPY.warmthLine.includes('{cells}'));
  const hearth = { ...normalizeVariant(festiveVariant('hearth', 5)), id: 4, x: 0, y: 0, z: 0, rot: 0 };
  const focus = warmthFocus([hearth, LONE[0]]);
  assert.equal(focus.shapes.length, 1, 'only the heat source gets a range');
  assert.equal(focus.shapes[0].radius, FESTIVE_MODULES.hearth.warmth * CELL_MM);
  assert.deepEqual(focus.shapes[0].core.min, [0.5 * CELL_MM, 0.5 * CELL_MM, 0.5 * STORY_MM]);
});

test('the Handbook names the cable and glare reach', () => {
  const page = HELP_PAGES.find((entry) => entry.id === 'residents');
  const text = page.sections.flatMap((section) => section.text).map((line) => helpFill(line, helpValues())).join(' ');
  assert.match(text, /Cable clutter counts wires within 1 cell/);
  assert.match(text, /Floodlight glare reaches homes on the light's floor or 1 floor above or below/);
});
