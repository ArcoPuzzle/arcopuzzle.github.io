import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIAL_EFFECTS, SPECIAL_RESIDENTS, WORKSHOP_COMPANIONS, HOLIDAY_SPIRIT, ELVES_AT_WORK, FROST_SPECIALS, FESTIVE_NEVER } from '../js/config.js';
import * as A from '../js/core/arcology.js';
import { festiveVariant, SPECIAL_IDS } from '../js/core/festive.js';
import { normalizeVariant, residentCapacity } from '../js/core/catalog.js';
import { specialBonuses, withSpecialEffects, hateSetAside, extraBunks } from '../js/core/specialeffects.js';
import { scoreArcologyLoose } from '../js/core/puzzle.js';
import { perksOfRow, rollPerks } from '../js/core/perks.js';
import { withFestivePerk } from '../js/core/festiveresidents.js';
import { computeEffects, homeFits } from '../js/core/perkeffects.js';
import { rollRewards, deliveryChance } from '../js/core/rewards.js';
import { residentTerms, deliveryTerms } from '../js/core/application.js';
import { planBonuses, onSantasList, filingContext } from '../server/src/arcology.js';
import { effectText } from '../js/ui/specialview.js';
import { santaPlan, residentRow, SEED } from './santaplan.js';

const place = (fv, id, x, y, z = 0) => ({ ...normalizeVariant(festiveVariant(fv, 100 + id)), id, x, y, z, rot: 0 });
const home = (id, x, y, z = 0) => ({ ...normalizeVariant({ family: 'housing', fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const people = (homes, festive = {}) => ({ residents: homes.map((id) => ({ id: `h${id}`, festive: festive[id] || null })), assignments: Object.fromEntries(homes.map((id) => [`h${id}`, id])) });
const bonusOf = (fv, level, modules, housed = people([]), more = {}) => specialBonuses({ specials: modules.filter((instance) => instance.fv === fv).map((instance) => ({ id: instance.id, fv, level })), modules, ...housed, ...more });
const rentOf = (...given) => bonusOf(...given).rent;
const liftOf = (bonuses, key) => (bonuses.boosts[key] || []).reduce((sum, boost) => sum + boost.value, 0);
const effect = (fv, level, id) => SPECIAL_EFFECTS[fv][level].find((row) => row.id === id);

// The busy Arcology scored by the Worker's own code
function workerScore(made) {
  const context = filingContext(made.plan, made.pieces, made.residents, {}, null);
  return planBonuses(made.plan, context, made.residents, SEED);
}
const rowOf = (made) => ({ user_id: 1, seed: SEED, filed: JSON.stringify(made.plan), facts: null });
const listed = (made) => onSantasList(rowOf(made), made.residents, made.pieces, {}, Date.now());

test('every special has its own effects at Running and at Full, and Full gives more', () => {
  assert.deepEqual(Object.keys(SPECIAL_EFFECTS).sort(), [...SPECIAL_IDS].sort());
  const shapes = new Set();
  for (const fv of SPECIAL_IDS) {
    const { running, full } = SPECIAL_EFFECTS[fv];
    for (const row of running) {
      const same = full.filter((other) => other.id === row.id && !!other.festive === !!row.festive);
      assert.equal(same.length, 1, `${fv} ${row.id}`);
      assert.ok((same[0].value || 0) >= (row.value || 0) && (same[0].count || 0) >= (row.count || 0), `${fv} ${row.id}`);
    }
    assert.notDeepEqual(running, full);
    shapes.add(full.map((row) => row.id).sort().join());
    for (const row of [...running, ...full]) assert.doesNotMatch(effectText(row, full), /[{}]|undefined|NaN/, `${fv} ${row.id}`);
  }
  assert.ok(shapes.size >= 9, `${shapes.size} different sets of effects`);
});

test("Santa's Workshop: rent grows with residents to its cap, happiness never adds the general and festive rows", () => {
  const homes = Array.from({ length: 20 }, (unused, index) => home(10 + index, 2, index % 2, Math.floor(index / 5)));
  const modules = [place('workshop', 1, 0, 0), ...homes];
  const ids = homes.map((instance) => instance.id);
  assert.equal(rentOf('workshop', 'full', modules, people(ids.slice(0, 6))), 54 + 12);
  assert.equal(rentOf('workshop', 'full', modules, people(ids)), 54 + 30, 'at most 15 residents count');
  assert.equal(rentOf('workshop', 'running', modules, people(ids.slice(0, 6))), 18 + 4);
  const given = bonusOf('workshop', 'full', modules, people(ids.slice(0, 2), { 11: 'elf' }));
  assert.equal(liftOf(given, 'h10'), 1);
  assert.equal(liftOf(given, 'h11'), 2, 'the festive row replaces the general one');
  const half = bonusOf('workshop', 'running', modules, people(ids.slice(0, 2), { 11: 'elf' }));
  assert.deepEqual([liftOf(half, 'h10'), liftOf(half, 'h11')], [0.5, 1]);
  assert.equal(rentOf('workshop', 'placed', modules, people(ids)), 0);
});

test('a companion counts once: more Workshops or more companions add nothing', () => {
  const set = [place('workshop', 1, 0, 0), place('reindeerstable', 2, 2, 0), place('elfbunkhouse', 3, 0, 2), place('toyassembly', 4, 0, 3)];
  const one = bonusOf('workshop', 'full', set);
  assert.equal(one.rent, 54 + 6);
  assert.deepEqual(one.calm, [4]);
  assert.equal(Object.keys(one.companions).length, Object.keys(WORKSHOP_COMPANIONS).length);
  const second = place('workshop', 5, -2, 0);
  assert.equal(rentOf('workshop', 'full', [...set, second]), 54 + 6, 'a second Workshop');
  const spare = [place('reindeerstable', 6, 2, 2), place('elfbunkhouse', 7, 0, -1), place('toyassembly', 8, 0, -2)];
  const crowded = bonusOf('workshop', 'full', [...set, ...spare]);
  assert.equal(crowded.rent, 54 + 6, 'spare companions');
  assert.equal(crowded.calm.length, 1);
  const beside = people([20]);
  const both = bonusOf('workshop', 'full', [...set, spare[0], home(20, 4, 1)], beside);
  assert.equal((both.boosts.h20 || []).filter((boost) => boost.source === 'reindeerstable').length, 1);
  assert.equal(bonusOf('workshop', 'running', set).rent, 18, 'no companion bonus at Running');
});

test('two copies of any special pay and cheer once; both serve', () => {
  const homes = [home(20, 2, 0), home(21, 2, 1), home(22, 2, -1)];
  const housed = people([20, 21, 22], { 20: 'elf', 21: 'gingerbread', 22: 'skater' });
  for (const fv of SPECIAL_IDS) {
    const first = place(fv, 1, 0, 0, 3);
    const copy = place(fv, 2, 0, 0, 3);
    const more = { crops: { 1: ['candycane'] } };
    const alone = bonusOf(fv, 'full', [first, ...homes], housed, more);
    const twice = bonusOf(fv, 'full', [first, copy, ...homes], housed, more);
    // The copy itself holds no crop, so only its own bonuses could add
    assert.ok(twice.rent <= Math.max(alone.rent, bonusOf(fv, 'full', [copy, first, ...homes].map((instance) => ({ ...instance })), housed, more).rent), `${fv} rent`);
    for (const key of ['h20', 'h21', 'h22']) assert.equal(liftOf(twice, key), liftOf(alone, key), `${fv} ${key}`);
    assert.equal(Object.values(twice.byId).filter((entry) => entry.counted).length, 1, fv);
  }
});

test('the nine others each reward what they are, up to a cap', () => {
  const near = [home(20, 2, 0), home(21, 2, 1), home(22, -1, 0)];
  const all = people([20, 21, 22]);
  assert.equal(rentOf('toystore', 'full', [place('toystore', 1, 0, 0), ...near], all), 3, 'a Brick a shopper');
  const globe = bonusOf('snowglobe', 'full', [place('snowglobe', 1, 0, 0), ...near], all);
  assert.ok(globe.calmed.includes('h20'));
  assert.equal(liftOf(bonusOf('candycane', 'full', [place('candycane', 1, 0, 0), ...near], people([20, 21], { 20: 'elf' })), 'h20'), 0.75);
  assert.equal(liftOf(bonusOf('candycane', 'full', [place('candycane', 1, 0, 0), ...near], people([20, 21], { 20: 'elf' })), 'h21'), 0);
  // Isolation: the Humbug alone earns most
  const cave = [place('humbugcave', 1, 0, 0), ...near];
  const inCave = (ids) => ({ residents: [{ id: 'g', festive: 'humbug' }, ...ids.map((id) => ({ id: `h${id}` }))], assignments: { g: 1, ...Object.fromEntries(ids.map((id) => [`h${id}`, id])) } });
  assert.equal(rentOf('humbugcave', 'full', cave, inCave([])), 14);
  assert.equal(rentOf('humbugcave', 'full', cave, inCave([20, 21, 22])), 8);
  assert.equal(rentOf('skilodge', 'full', [place('skilodge', 1, 0, 0, 3)]), 4);
  assert.equal(rentOf('skilodge', 'full', [place('skilodge', 1, 0, 0, 20)]), 10, 'capped');
  assert.equal(rentOf('skilodge', 'running', [place('skilodge', 1, 0, 0, 3)]), 2);
  assert.equal(liftOf(bonusOf('nutcracker', 'full', [place('nutcracker', 1, 0, 0), ...near], all), 'h20'), 1);
  const beds = { 5: ['candycane', 'gingerbreadroot', 'candycane'], 6: Array(12).fill('candycane') };
  const farm = (id, x) => ({ ...home(id, x, 2), family: 'farm' });
  assert.equal(rentOf('gingerbreadmansion', 'full', [place('gingerbreadmansion', 1, 0, 0), farm(5, 0)], people([]), { crops: beds }), 3);
  assert.equal(rentOf('gingerbreadmansion', 'full', [place('gingerbreadmansion', 1, 0, 0), farm(5, 0), farm(6, 1)], people([]), { crops: beds }), 10, 'capped');
  const ice = [place('icepalace', 1, 0, 0), place('igloo', 2, 2, 0), place('snowfence', 3, 2, 1)];
  assert.equal(rentOf('icepalace', 'full', ice), 4);
  assert.equal(rentOf('icepalace', 'running', ice), 2);
  assert.equal(liftOf(bonusOf('icepalace', 'full', [ice[0], ...near], people([20], { 20: 'skater' })), 'h20'), 1.5);
  const factory = [place('toyfactory', 1, 0, 0), place('postoffice', 2, 2, 2), ...near];
  assert.equal(rentOf('toyfactory', 'full', factory, people([20, 21, 22], { 20: 'elf' })), 2 + 2, 'one elf, and two within the post round');
});

test('withSpecialEffects: a want stood in for, one hate let go, boosts added', () => {
  const result = { id: 'a', home: 3, needs: [], wants: [{ id: 'amenity', type: 'library', met: false }], hates: [{ id: 'noise', met: true, triggered: true }, { id: 'crowding', met: true, triggered: true }], dream: null, boost: 0.5, boosts: [], happy: false, points: 0 };
  const [out] = withSpecialEffects([result], { boosts: { a: [{ source: 'nutcracker', by: 1, value: 1 }] }, served: { a: [{ by: 1, types: ['library'] }] }, calmed: ['a'] });
  assert.equal(out.boost, 1.5);
  assert.equal(out.wants[0].reason, 'special-served');
  assert.deepEqual(out.hates.map((hate) => hate.triggered), [false, true]);
});

test('a busy Arcology: Full Workshop with Santa inside, scored by the Worker', () => {
  const made = santaPlan({ count: 12 });
  const bonuses = workerScore(made);
  assert.equal(bonuses.rent, Math.round((54 + 24) * 1.05) + 6, 'one elf at work in the bunkhouse');
  assert.equal(bonuses.santasList, true);
  assert.equal(listed(made), true);
  for (const leave of ['santa', 'reindeerstable', 'elfbunkhouse', 'toyassembly']) assert.equal(listed(santaPlan({ count: 12, leave: [leave] })), false, `without ${leave}`);
  assert.equal(listed(santaPlan({ count: 12, leave: ['elf'] })), true, 'the bunkhouse stands in for an elf');
  // Lines gone: no power, so not even Running
  const dark = santaPlan({ count: 12 });
  dark.plan.wires = { connections: [], cuts: [] };
  assert.equal(listed(dark), false);
  assert.equal(workerScore(dark).rent, 0);
  // Santa on his way out counts for nothing
  const left = santaPlan({ count: 12 });
  left.residents[0].status = 'collection';
  assert.equal(listed(left), false);
});

test('the Toy assembly line stops being industry only beside a Full Workshop', () => {
  const hater = residentRow(50, { hates: [{ id: 'industry', cells: 2 }] });
  const score = (made) => {
    const context = filingContext(made.plan, made.pieces, made.residents, {}, null);
    const records = made.residents.map((row) => ({ ...JSON.parse(row.data), rarity: row.rarity, id: A.residentKey(row.id) }));
    const puzzle = A.arcologyPuzzle({ seed: SEED, groups: context.groups, residents: records, effects: A.effectsSpec(context.groups, context.residents), core: [0, 0] });
    return A.onArcologyPlinth(() => scoreArcologyLoose(puzzle, A.planLayout(made.plan))).evaluations.find((entry) => entry.id === 'o50').hates[0].triggered;
  };
  const spot = { extra: [['studio', [0, 3, 0]]], more: [[hater, 'studio']] };
  assert.equal(score(santaPlan({ count: 6, ...spot })), false);
  assert.equal(score(santaPlan({ count: 6, leave: ['santa'], ...spot })), true);
});

test('the Elf bunkhouse sleeps one more elf beside the whole set, and only an elf', () => {
  const set = [place('workshop', 1, 0, 0), place('reindeerstable', 2, 2, 0), place('elfbunkhouse', 3, 0, 2), place('toyassembly', 4, 0, 3)];
  const housed = [{ at: set[0], festive: 'santa' }, { at: set[2], festive: 'elf' }];
  assert.deepEqual(extraBunks(set, housed), { 3: 1 });
  assert.deepEqual(extraBunks(set.slice(0, 3), housed), {});
  assert.deepEqual(extraBunks(set, housed.slice(1)), {});
  const bunk = set[2];
  const full = Array(residentCapacity(bunk) + 1).fill('common');
  const homes = { 3: { wards: 0, rooms: 0, elves: 1 } };
  assert.equal(homeFits(bunk, full, homes, ['elf']), true);
  assert.equal(homeFits(bunk, full, homes, [null]), false);
  assert.equal(homeFits(bunk, [...full, 'common'], homes, ['elf', 'elf']), false);
});

test("Sleigh bells: Santa's own, on top of his rolls; every festive neighbour is happier and every neighbour pays", () => {
  const old = perksOfRow({ perks: null, data: JSON.stringify({ festive: 'santa' }) });
  assert.deepEqual(old.perks.map((perk) => perk.id), ['sleighbells'], 'a Santa from before');
  const rolled = rollPerks(5, 'exotic');
  const kept = perksOfRow({ perks: JSON.stringify(rolled), data: JSON.stringify({ festive: 'santa' }) });
  assert.deepEqual(kept.perks.slice(0, -1), perksOfRow({ perks: JSON.stringify(rolled), data: '{}' }).perks, 'nothing he has goes');
  const again = perksOfRow({ perks: JSON.stringify(kept), data: JSON.stringify({ festive: 'santa' }) });
  assert.equal(again.perks.filter((perk) => perk.id === 'sleighbells').length, 1, 'never twice');
  assert.equal(perksOfRow({ perks: null, data: JSON.stringify({ festive: 'elf' }) }), null);
  assert.ok(withFestivePerk(rolled, { festive: 'santa', rarity: 'exotic' }, 9).perks.some((perk) => perk.id === 'sleighbells'));
  const modules = Array.from({ length: 14 }, (unused, index) => home(1 + index, index % 3, 0, Math.floor(index / 5)));
  modules.push(home(30, 9, 0));
  const residents = [{ key: 's', home: 1, rarity: 'exotic', perks: old, festive: 'santa' }, ...modules.slice(1).map((instance) => ({ key: `n${instance.id}`, home: instance.id, rarity: 'common', perks: null, festive: instance.id === 2 ? 'elf' : null }))];
  const { residents: out } = computeEffects({ modules, residents, arcology: true });
  assert.equal(out.n2.boost, 1);
  for (let id = 2; id <= 14; id++) assert.equal(out[`n${id}`].rent.flat, 1, 'no limit on neighbours');
  assert.equal(out.n3.boost || 0, 0);
  assert.equal((out.n30.rent || { flat: 0 }).flat, 0, 'out of reach');
  assert.equal(out.s.rent.flat, 0, 'not himself');
});

test('no resident a special needs can roll a hate that blocks it; an older one sets it aside there', () => {
  for (const [kind, rule] of Object.entries(SPECIAL_RESIDENTS)) {
    assert.ok(FROST_SPECIALS[rule.fv], kind);
    for (const hate of rule.hates) assert.ok(FESTIVE_NEVER[kind].includes(`hate:${hate}`), `${kind} ${hate}`);
  }
  const shop = place('workshop', 1, 0, 0);
  const far = home(2, 4, 0);
  assert.equal(hateSetAside([shop, far], shop, 'santa', { id: 'cables' }), true);
  assert.equal(hateSetAside([shop, far], far, 'santa', { id: 'cables' }), false, 'living elsewhere it counts');
  assert.equal(hateSetAside([shop, far], shop, 'santa', { id: 'glare' }), false, 'other hates still count');
  assert.equal(hateSetAside([shop, far], shop, null, { id: 'cables' }), false);
});

test("Santa's list: Holiday spirit on both Daily chances after the multiplier, the same dice", () => {
  const residents = [{ id: 'r1', name: 'A', looks: 1, rarity: 'common' }];
  const roll = (more) => rollRewards({ residents, happiness: { r1: 3 }, percent: 100, seed: 5, ...more });
  const near = (first, second) => assert.ok(Math.abs(first - second) < 1e-9, `${first} ${second}`);
  const [plain, helped] = [roll({}), roll({ spirit: HOLIDAY_SPIRIT, deliverySpirit: HOLIDAY_SPIRIT, santasList: true })];
  near(helped.residents[0].chance - plain.residents[0].chance, HOLIDAY_SPIRIT);
  near(helped.delivery.chance - plain.delivery.chance, HOLIDAY_SPIRIT);
  assert.equal(helped.residents[0].roll, plain.residents[0].roll, 'the same dice');
  assert.equal(helped.santasList, true);
  assert.ok(!('santasList' in plain) && !('spirit' in plain.residents[0]), 'nothing new stored without it');
  assert.ok(residentTerms(helped.residents[0]).some((term) => term.kind === 'spirit'));
  assert.ok(deliveryTerms(helped.delivery).some((term) => term.kind === 'spirit'));
  assert.ok(deliveryChance(1000, 0, [], HOLIDAY_SPIRIT).chance <= 1);
});

test('Elves at work: 5% each in the Workshop or a companion, four at most, on its rent and cheer only', () => {
  const set = [place('workshop', 1, 0, 0), place('reindeerstable', 2, 2, 0), place('elfbunkhouse', 3, 0, 2), place('toyassembly', 4, 0, 3), home(20, 2, 2)];
  const living = (places) => ({ residents: [...places.map((id, index) => ({ id: `e${index}`, festive: 'elf' })), { id: 'n', festive: null }], assignments: { ...Object.fromEntries(places.map((id, index) => [`e${index}`, id])), n: 20 } });
  const full = (places) => bonusOf('workshop', 'full', set, living(places));
  const companions = 6;
  const two = full([3, 3]);
  assert.equal(two.byId[1].elves, 2);
  assert.equal(two.byId[1].rent, Math.round((54 + 6) * 1.1));
  assert.equal(two.rent, two.byId[1].rent + companions, 'companion rent is not raised');
  assert.equal(two.boosts.n.find((boost) => boost.source === 'workshop').value, 1.1);
  assert.equal(full([20]).byId[1].elves, undefined, 'an elf living elsewhere does not count');
  assert.equal(full([1, 3, 3, 3, 4, 2]).byId[1].elves, ELVES_AT_WORK.most);
  assert.equal(bonusOf('workshop', 'running', set, living([3])).byId[1].rent, Math.round(18 * 1.05), 'at Running too');
});
