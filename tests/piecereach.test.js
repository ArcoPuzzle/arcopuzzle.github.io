import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { PIECE_TRAITS, MODULE_FUNCTIONS, CELL_MM, STORY_MM } from '../js/config.js';
import { computeEffects } from '../js/core/perkeffects.js';
import { pieceReach, hasReach, MODULE_HAPPY } from '../js/core/piecereach.js';
import { pieceFocus } from '../js/core/focus.js';
import { lightPlan } from '../js/core/lights.js';
import { festiveVariant } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { COPY } from '../js/ui/copy.js';

installFakeDom();
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { traitInfo, detailLines } = await import('../js/ui/piecedetails.js');
const { ownDetails, cardFacts } = await import('../js/ui/functiontext.js');
const { traitsBlock } = await import('../js/ui/servebar.js');
const { renderResidentDetail } = await import('../js/ui/residentview.js');

const at = (id, family, x, y, z = 0) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
// The piece at 0,0 on floor 2; homes beside, at a corner, at an edge above, two cells off and far off
const PIECE = at(1, 'bridge', 0, 0, 1);
const LAYOUT = [PIECE, at(2, 'housing', 1, 0, 1), at(3, 'housing', 1, 1, 1), at(4, 'housing', 0, 1, 2), at(5, 'housing', 2, 0, 1), at(6, 'housing', 6, 0, 1), at(7, 'deck', -1, -1, 0)];
const PEOPLE = [2, 3, 4, 5, 6].map((home) => ({ key: `r${home}`, home, rarity: 'common', perks: null, wants: [], hates: [] }));
const people = PEOPLE.map((resident) => ({ ...resident, at: LAYOUT.find((item) => item.id === resident.home) }));
const effectsOf = (traits, fn = null) => computeEffects({ modules: LAYOUT, residents: PEOPLE, info: (id) => (id === 1 ? { owned: true, rarity: 'rare', fn, extra: [], traits } : { owned: false }), arcology: true });
const reachOf = (id, traits = [id], more = {}) => pieceReach(id, PIECE, { modules: LAYOUT, residents: people, traits, rarity: 'rare', extras: { now: effectsOf(traits).extra, without: effectsOf(traits.filter((trait) => trait !== id)).extra }, ...more });
const sorted = (list) => [...list].map(Number).sort((first, second) => first - second);

test('happiness, rent and hate traits light the homes and pins their effect reaches', () => {
  for (const id of Object.keys(PIECE_TRAITS).filter((trait) => PIECE_TRAITS[trait].cells && !PIECE_TRAITS[trait].festive && !PIECE_TRAITS[trait].snow)) {
    const { residents } = effectsOf([id]);
    const touched = Object.keys(residents).filter((key) => residents[key].boost > 0 || residents[key].rent.flat > 0 || residents[key].ignore > 0 || residents[key].serves.length > 0);
    const reach = reachOf(id);
    assert.deepEqual([...reach.residents].sort(), touched.sort(), id);
    assert.ok(touched.length > 0, id);
    assert.deepEqual(sorted(reach.modules), sorted(touched.map((key) => key.slice(1))), id);
    const focus = pieceFocus(reach, PIECE);
    assert.deepEqual([focus.shapes[0].type, focus.shapes[0].radius, focus.tone], ['sphere', PIECE_TRAITS[id].cells * CELL_MM, 'want'], id);
  }
});

test('Service core covers the 3x3 with corners and edges; a touch trait alone only shared faces', () => {
  const core = effectsOf(['servicecore']).extra;
  const eased = (table) => sorted(Object.keys(table).filter((id) => table[id] < 0));
  assert.deepEqual([eased(core.water), eased(core.power)], [[2, 3, 4], [2, 3, 4]]);
  assert.deepEqual(eased(effectsOf(['cistern']).extra.water), [2]);
  const both = effectsOf(['servicecore', 'cistern']).extra;
  for (const id of [2, 3, 4]) assert.equal(both.water[id], -(PIECE_TRAITS.servicecore.less + PIECE_TRAITS.cistern.less));
  assert.equal(both.power[3], -PIECE_TRAITS.servicecore.less);
  // Its bends reach the deck at the corner below too
  assert.equal(effectsOf(['servicecore']).fx[7].bends.water, PIECE_TRAITS.servicecore.bends);
  const reach = reachOf('servicecore');
  assert.deepEqual(sorted(reach.modules), [2, 3, 4], 'the deck it does nothing for stays unlit');
  const [shape] = pieceFocus(reach, PIECE).shapes;
  assert.deepEqual([shape.min, shape.max], [[-CELL_MM, -CELL_MM, 0], [2 * CELL_MM, 2 * CELL_MM, 3 * STORY_MM]]);
  assert.deepEqual(reachOf('cistern').modules, [2]);
  // Two slot homes: the Service core leaves room for a Hidden cistern to save more
  assert.deepEqual(sorted(reachOf('cistern', ['servicecore', 'cistern']).modules), [2, 3, 4]);
});

test('pieces already at the minimum are kept apart, and pieces that draw nothing are left out', () => {
  const modules = [PIECE, at(2, 'housing', 1, 0, 1), at(8, 'clinic', 0, 1, 1), at(9, 'panel', -1, 0, 1), at(10, 'studio', -1, 1, 1)];
  const clinic = { owned: true, rarity: 'common', fn: 'service', extra: ['water', 'power'], traits: [] };
  const extraOf = (traits) => computeEffects({ modules, info: (id) => (id === 1 ? { owned: true, rarity: 'rare', fn: null, extra: [], traits } : id === 8 ? clinic : { owned: false }), arcology: true }).extra;
  const reach = (id, traits) => pieceReach(id, PIECE, { modules, traits, extras: { now: extraOf(traits), without: extraOf(traits.filter((trait) => trait !== id)) } });
  const core = reach('servicecore', ['servicecore']);
  assert.deepEqual([sorted(core.modules), core.least], [[2, 10], [8]]);
  // A one slot Studio is at the minimum from the Service core alone
  const cistern = reach('cistern', ['servicecore', 'cistern']);
  assert.deepEqual([cistern.modules, sorted(cistern.least)], [[2], [8, 10]]);
});

test('Prefab beside a Service core cuts the whole 3x3, and its range shows the same pieces', () => {
  const cut = (traits) => sorted(Object.keys(effectsOf(traits, 'prefab').bricks.cut));
  assert.deepEqual([cut([]), cut(['servicecore'])], [[2], [2, 3, 4, 7]]);
  for (const traits of [[], ['servicecore']]) assert.deepEqual(sorted(reachOf('prefab', traits).modules), cut(traits));
});

test('a widened trait says Buffed and names the Service core, on rows and cards', () => {
  const touch = Object.keys(PIECE_TRAITS).filter((id) => PIECE_TRAITS[id].touch);
  for (const id of touch) {
    assert.equal(traitInfo(id).name, COPY.traitNames[id]);
    const info = traitInfo(id, ['servicecore', id]);
    assert.equal(info.name, `${COPY.traitNames[id]} (Buffed)`);
    assert.match(info.effect, /3x3x3 block.*\(Range buffed by Service Core\)$/, id);
    assert.doesNotMatch(info.effect, /[{}]|undefined/, id);
  }
  assert.equal(traitInfo('servicecore', ['servicecore']).name, 'Service core');
  assert.equal(traitInfo('courtyard', ['servicecore', 'courtyard']).name, 'Courtyard');
  const { rows } = detailLines({ variant: PIECE, traits: ['servicecore', 'smalllet'], ...ownDetails('prefab', 'bridge', 'rare'), placed: true }).find((line) => line.traits).traits;
  const prefab = rows.find((row) => row.id === 'prefab');
  assert.equal(prefab.name, 'Prefab (Buffed)');
  assert.match(prefab.effect, /cost 1 Brick less.*Service Core/);
  assert.match(cardFacts('prefab', 'bridge', 'rare', null, '1x1', { traits: ['servicecore'] }).fnTip, /^Prefab \(Buffed\)/);
  // Placed rows with a range carry the hover; unplaced and rangeless ones do not
  const marked = (id) => traitsBlock({ rows, summary: '', note: '' }, id).querySelectorAll('.piece-trait').filter((item) => item.dataset.traitOf).map((item) => item.dataset.trait);
  assert.deepEqual(marked(1).sort(), ['prefab', 'servicecore']);
  assert.deepEqual(marked(null), []);
});

test('every trait and function whose line names a distance or touch has a range', () => {
  for (const id of Object.keys(PIECE_TRAITS)) assert.equal(hasReach(id, PIECE), /within|touching|3x3/i.test(COPY.traitLines[id]), id);
  for (const id of Object.keys(MODULE_FUNCTIONS).filter((fn) => !MODULE_FUNCTIONS[fn].skip && COPY.moduleFunctionLines[fn])) {
    if (/within|touching/i.test(COPY.moduleFunctionLines[id])) assert.ok(hasReach(id, PIECE), id);
    if (!hasReach(id, PIECE)) continue;
    const reach = reachOf(id, [], { service: { range: 2, served: ['r2'] } });
    assert.ok(reach.areas.length > 0 || reach.lights.length === 0, id);
  }
});

test('lights, noise, warmth and festive happiness show their own shapes', () => {
  const effects = effectsOf(['porchlamp']);
  const lit = LAYOUT.map((item) => (effects.fx[item.id] ? { ...item, fx: effects.fx[item.id] } : item));
  const lights = lightPlan(lit, null).sources.filter((source) => source.module === 1);
  const lamp = reachOf('porchlamp', ['porchlamp'], { lights });
  assert.ok(lamp.modules.includes(2) && !lamp.modules.includes(6));
  assert.equal(pieceFocus(lamp, PIECE).shapes[0].radius, PIECE_TRAITS.porchlamp.lamp * CELL_MM);
  const late = pieceFocus(reachOf('latenight', [], { lights }), PIECE);
  assert.deepEqual([late.tone, late.shapes.at(-1).tone], ['want', 'hate']);
  assert.equal(reachOf('overdrive', []).tone, 'hate');
  assert.ok(reachOf('emberglow').modules.includes(2));
  const plaza = { ...normalizeVariant(festiveVariant('treeplaza', 5)), id: 9, x: 3, y: 3, z: 0, rot: 0 };
  const happy = pieceReach(MODULE_HAPPY, plaza, { modules: [...LAYOUT, plaza], residents: people });
  const boosts = computeEffects({ modules: [...LAYOUT, plaza], residents: PEOPLE, arcology: true }).residents;
  assert.deepEqual(happy.residents, Object.keys(boosts).filter((key) => boosts[key].boost > 0));
});

test('a triggered hate they ignore says Ignored in green; one never triggered says Clear', () => {
  const chipOf = (hate) => {
    const box = document.createElement('div');
    renderResidentDetail(box, { id: 'a', name: 'a', needs: [], wants: [], hates: [{ id: 'noise' }], dream: null, home: 2 }, { id: 'a', home: 2, needs: [], wants: [], hates: [{ id: 'noise', met: false, triggered: false, ...hate }], dream: null }, { portrait: () => '', nameOf: (id) => id });
    return box.querySelectorAll('.trait-line').find((item) => item.dataset.kind === 'hate').querySelector('.chip');
  };
  assert.equal(chipOf({}).textContent, COPY.traitClear);
  assert.equal(chipOf({ ignored: true }).textContent, 'Ignored');
  assert.ok(chipOf({ ignored: true }).className.includes('chip-full'));
});
