import test from 'node:test';
import assert from 'node:assert/strict';
import { FROST_SPECIALS, SPECIAL_BONUS, POINTS, FESTIVE_MODULES, PERK_AMENITY_GROUPS } from '../js/config.js';
import { festiveVariant, SPECIAL_IDS, TRAY_FESTIVE_IDS, rollFestiveModule } from '../js/core/festive.js';
import { normalizeVariant, residentCapacity } from '../js/core/catalog.js';
import { cellInPlinth, instanceCells, SIDES } from '../js/core/grid.js';
import { specialLevels, withSpecialBonus, specialsIn } from '../js/core/frostspecials.js';
import { scoreLayout } from '../js/core/scoring.js';
import { residentPoints } from '../js/core/scoring.js';
import { makeRng } from '../js/core/rng.js';

const place = (fv, id, x, y, z = 0) => ({ ...normalizeVariant(festiveVariant(fv, 100 + id)), id, x, y, z, rot: 0 });
const plain = (family, id, x, y, z = 0) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const supplied = (ids, need) => ({ [need]: { consumers: Object.fromEntries(ids.map((id) => [id, { status: 'full' }])) } });
const litAll = (modules) => ({ cells: modules.flatMap((instance) => instanceCells(instance).map(([x, y]) => [x, y, instance.z])), sources: [] });
const levelOf = (setup) => specialLevels(setup).find((entry) => entry.id === 1).level;

// A z 0 spot on the plinth's edge for a piece, and one well inside
function edgeSpot(fv) {
  for (let x = 0; x < 8; x++) {
    const instance = place(fv, 1, x, 0);
    const cells = instanceCells(instance);
    if (!cells.every(([cx, cy]) => cellInPlinth(cx, cy))) break;
    if (cells.some(([cx, cy]) => SIDES.some(([sx, sy]) => !cellInPlinth(cx + sx, cy + sy)))) return x;
  }
  throw new Error('no edge spot');
}

// Each special: what makes it Running, then Full
const CASES = {
  toystore: (step) => {
    const modules = [place('toystore', 1, 0, 0), ...(step > 1 ? [place('toyassembly', 2, 2, 0)] : [])];
    return { modules, services: step > 0 ? supplied([1], 'power') : null, lights: step > 0 ? litAll(modules.slice(0, 1)) : null };
  },
  snowglobe: (step) => {
    const modules = [place('snowglobe', 1, 0, 0), ...(step > 1 ? [place('snowfence', 2, 1, 0)] : [])];
    return { modules, lights: step > 0 ? litAll(modules.slice(0, 1)) : null };
  },
  candycane: (step) => ({ modules: [place('candycane', 1, 0, 0)], services: step > 0 ? supplied([1], 'water') : null, crops: step > 1 ? { 1: ['candycane'] } : null }),
  humbugcave: (step) => {
    const x = step > 0 ? edgeSpot('humbugcave') : 0;
    return { modules: [place('humbugcave', 1, x, 0)], residents: [{ id: 'g', festive: 'humbug' }], assignments: step > 1 ? { g: 1 } : {} };
  },
  skilodge: (step) => ({ modules: [place('skilodge', 1, 0, 0, step > 0 ? 3 : 0), place('hearth', 2, 1, 0, 3), ...(step > 1 ? [place('snowfence', 3, 0, -1, 3), place('icerink', 4, -2, 0, 3)] : [])] }),
  nutcracker: (step) => ({
    modules: [place('nutcracker', 1, 0, 0), plain('housing', 2, 2, 0), plain('housing', 3, -1, 0)],
    residents: [{ id: 'a' }, { id: 'b' }, { id: 'n', festive: 'nutcracker' }],
    assignments: { ...(step > 0 ? { a: 2, b: 3 } : {}), ...(step > 1 ? { n: 1 } : {}) },
    services: step > 0 ? supplied([1], 'power') : null,
  }),
  gingerbreadmansion: (step) => ({
    modules: [place('gingerbreadmansion', 1, 0, 0), ...(step > 0 ? [place('hearth', 2, 2, 0)] : []), plain('farm', 3, -1, 0), plain('farm', 4, 0, 2)],
    residents: [{ id: 'g', festive: 'gingerbread' }],
    assignments: step > 1 ? { g: 1 } : {},
    crops: step > 1 ? { 3: ['candycane'], 4: ['gingerbreadroot'] } : null,
  }),
  icepalace: (step) => ({
    modules: [place('icepalace', 1, 0, 0), ...(step === 0 ? [place('hearth', 2, 1, 0)] : []), ...(step > 1 ? [place('igloo', 3, 1, 0)] : [])],
    residents: [{ id: 's', festive: 'skater' }],
    assignments: step > 1 ? { s: 1 } : {},
  }),
  toyfactory: (step) => ({ modules: [place('toyfactory', 1, 0, 0), ...(step > 1 ? [place('elfbunkhouse', 2, 2, 0), place('postoffice', 3, -1, 0)] : [])], services: step > 0 ? supplied([1], 'power') : null }),
  workshop: (step) => ({
    modules: [place('workshop', 1, 0, 0), place('hearth', 2, 2, 0), plain('housing', 3, -1, 0), ...(step > 1 ? [place('reindeerstable', 4, 0, 2), place('elfbunkhouse', 5, 2, 1), place('toyassembly', 6, -2, 0)] : [])],
    residents: [{ id: 'e', festive: 'elf' }, { id: 's', festive: 'santa' }],
    assignments: { ...(step > 0 ? { e: 3 } : {}), ...(step > 1 ? { s: 1 } : {}) },
    services: step > 0 ? supplied([1], 'power') : null,
  }),
};

test('ten special modules, each a festive piece kept out of Delivery rolls, Santa\'s Workshop 2x2x2', () => {
  assert.equal(SPECIAL_IDS.length, 10);
  assert.deepEqual(Object.keys(FROST_SPECIALS).sort(), [...SPECIAL_IDS].sort());
  for (const fv of SPECIAL_IDS) assert.ok(!TRAY_FESTIVE_IDS.includes(fv), `${fv} never rolls in a Delivery`);
  const rng = makeRng(7);
  for (let roll = 0; roll < 200; roll++) assert.ok(!SPECIAL_IDS.includes(rollFestiveModule(rng).fv));
  assert.deepEqual([FESTIVE_MODULES.workshop.fp, FESTIVE_MODULES.workshop.h, FESTIVE_MODULES.workshop.rarity], ['2x2', 2, 'exotic']);
  assert.equal(residentCapacity(place('humbugcave', 1, 0, 0)), 1);
  assert.equal(residentCapacity(place('workshop', 1, 0, 0)), 2);
});

test('every special module reaches Placed, Running and Full from its own requirements', () => {
  for (const fv of SPECIAL_IDS) {
    assert.ok(CASES[fv], `${fv} has a case`);
    assert.equal(levelOf(CASES[fv](0)), 'placed', `${fv} placed`);
    assert.equal(levelOf(CASES[fv](1)), 'running', `${fv} running`);
    assert.equal(levelOf(CASES[fv](2)), 'full', `${fv} full`);
  }
});

test('each requirement says what meets it or stands in its way, for the hover', () => {
  const [toy] = specialLevels(CASES.toystore(2));
  assert.deepEqual(toy.full[0].modules, [2]);
  const [ice] = specialLevels(CASES.icepalace(0));
  assert.equal(ice.running[0].met, false);
  assert.deepEqual(ice.running[0].modules, [2], 'the hearth that warms the Ice Palace');
  const [shop] = specialLevels(CASES.workshop(2));
  assert.deepEqual(shop.running[2].residents, ['e']);
  assert.deepEqual(shop.full.at(-1).residents, ['s']);
  const lights = specialLevels({ modules: [place('humbugcave', 1, edgeSpot('humbugcave'), 0), place('stringlights', 2, edgeSpot('humbugcave') - 1, 0)] })[0];
  assert.equal(lights.running[1].met, false);
  assert.deepEqual(lights.running[1].modules, [2]);
  assert.deepEqual(specialLevels({ modules: [plain('housing', 1, 0, 0)] }), [], 'no special, nothing worked out');
});

// One housed resident's evaluation with one unmet amenity want
const evaluationOf = (id, home, type, boost = 0) => {
  const result = { id, home, needs: [{ id: 'water', met: true }], wants: [{ id: 'amenity', type, met: false, reason: 'amenity-far' }], hates: [], dream: null, boost, boosts: [] };
  return { ...result, happy: false, points: residentPoints(result) };
};

test('level bonuses: a boost within reach and the nearest residents served as its group, more at Full', () => {
  for (const level of ['running', 'full']) {
    const bonus = SPECIAL_BONUS[level];
    const special = { id: 1, fv: 'toystore', level, running: [], full: [] };
    const type = PERK_AMENITY_GROUPS[FROST_SPECIALS.toystore.serves][0];
    const homes = Array.from({ length: bonus.serves + 2 }, (unused, index) => plain('housing', 10 + index, 2 + (index % 2), -1 + index));
    const modules = [place('toystore', 1, 0, 0), ...homes];
    const near = homes.map((home, index) => evaluationOf(`r${index}`, home.id, type));
    const far = evaluationOf('far', 99, type);
    const out = withSpecialBonus([...near, far], [special], [...modules, plain('housing', 99, -6, 5)]);
    const reached = out.filter((result) => result.boost > 0);
    assert.ok(reached.length > 0, `${level} reaches someone`);
    for (const result of reached) assert.equal(result.boost, bonus.happy);
    assert.equal(out.find((result) => result.id === 'far').boost, 0, 'out of reach');
    const served = out.filter((result) => result.wants[0].met);
    assert.equal(served.length, Math.min(bonus.serves, reached.length));
    for (const result of served) {
      assert.equal(result.wants[0].reason, 'special-served');
      assert.equal(result.happy, true);
      assert.equal(result.points, residentPoints(result));
    }
  }
  assert.equal(withSpecialBonus([evaluationOf('a', 10, 'arcade')], [{ id: 1, fv: 'toystore', level: 'placed' }], [place('toystore', 1, 0, 0), plain('housing', 10, 1, 0)])[0].wants[0].met, false, 'Placed gives no bonus');
});

test('special levels join the score: Running and Full points, nothing for Placed', () => {
  const none = scoreLayout([], {});
  assert.equal(none.points, 0);
  const specials = [{ id: 1, fv: 'toystore', level: 'placed' }, { id: 2, fv: 'snowglobe', level: 'running' }, { id: 3, fv: 'workshop', level: 'full' }];
  const scored = scoreLayout([], { specials });
  assert.equal(scored.points, POINTS.specialRunning + POINTS.specialFull);
  assert.deepEqual(scored.contributions.map((item) => [item.kind, item.id, item.level]), [['special', 'snowglobe', 'running'], ['special', 'workshop', 'full']]);
  assert.deepEqual(specialsIn([place('workshop', 1, 0, 0), place('hearth', 2, 2, 0)]).map((instance) => instance.id), [1]);
});

test('a puzzle without a special scores exactly as before: no levels, no special points', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const { parsePuzzle } = await import('../js/core/daily.js');
  const { scorePuzzleLayout } = await import('../js/core/puzzle.js');
  const folder = new URL('./fixtures/puzzles/', import.meta.url);
  for (const name of readdirSync(folder).filter((file) => file.endsWith('.json'))) {
    const puzzle = parsePuzzle(readFileSync(new URL(name, folder), 'utf8'));
    if (!puzzle || !puzzle.par) continue;
    // Pars were set before bridge cells counted as their tower (Run S1), so par layouts score by that rule
    const scored = scorePuzzleLayout({ ...puzzle, parSearch: true }, puzzle.par.layout);
    assert.equal(scored.specials, undefined, name);
    assert.ok(!scored.score.contributions.some((row) => row.kind === 'special'), name);
    assert.equal(scored.score.points, puzzle.par.points, `${name} par`);
  }
});

test('special needs name a festive kind in lower case, named ones without an article', async () => {
  const { needText } = await import('../js/ui/specialview.js');
  const { COPY } = await import('../js/ui/copy.js');
  assert.equal(needText({ id: 'inside', kind: 'gingerbread' }), 'A gingerbread living inside');
  assert.equal(needText({ id: 'inside', kind: 'nutcracker' }), 'A nutcracker living inside');
  assert.match(needText({ id: 'kind', kind: 'elf' }), /^An elf living in it or within \d+ cells?$/);
  assert.match(needText({ id: 'kind', kind: 'elf', or: 'elfbunkhouse', cells: 3 }), /^An elf .*Elf bunkhouse within 3 cells$/);
  assert.equal(needText({ id: 'inside', kind: 'santa' }), 'Santa living inside');
  assert.equal(needText({ id: 'inside', kind: 'humbug' }), 'The Humbug living inside');
  for (const fv of Object.keys(FROST_SPECIALS)) for (const need of [...FROST_SPECIALS[fv].running, ...FROST_SPECIALS[fv].full]) {
    // A piece keeps its own name, Elf bunkhouse
    if (need.kind) assert.doesNotMatch(needText(need).replace(need.or ? COPY.festiveModuleNames[need.or] : '', ''), /\b(Gingerbread|Nutcracker|Elf|Skater|Snowman|Caroler)\b/, `${fv} ${need.id}`);
  }
});
