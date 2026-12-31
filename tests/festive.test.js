import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTIVE_RESIDENTS, FESTIVE_PERKS, FESTIVE_PERK_POOL, PERKS, FROST_LINE, FROST_TAG, FESTIVE_NEVER } from '../js/config.js';
import { readdirSync, readFileSync } from 'node:fs';
import { rollFestiveResident, rollCategory, festivePerk, withFestivePerk, fitFestive, neverPerks } from '../js/core/festiveresidents.js';
import { rollPerks } from '../js/core/perks.js';
import { rollResident } from '../js/core/residents.js';
import { computeEffects, perkReach } from '../js/core/perkeffects.js';
import { residentRecord, parseResident } from '../js/core/roster.js';
import { makeResidentFigure, figureKey } from '../js/core/figure.js';
import { frostTagLuck, isFestiveResident } from '../js/core/festive.js';

const SEEDS = Array.from({ length: 1500 }, (unused, index) => (index * 2654435761 + 7) >>> 0);
const at = (id, family, x, y, z = 0, extra = {}) => ({ id, family, fp: '1x1', h: 1, x, y, z, rot: 0, seed: id, mask: 15, roof: false, ...extra });
const holder = (key, home, id) => ({ key, home, rarity: 'common', perks: { v: 1, perks: [{ id, values: Object.fromEntries(Object.entries(PERKS[id].up).map(([stat, [low]]) => [stat, low])) }], prefers: null }, notice: false, wants: [], hates: [] });
const plain = (key, home) => ({ key, home, rarity: 'common', perks: null, notice: false, wants: [], hates: [] });

test('every festive resident rolls a category and a rarity inside its range, named like Gingerbread Jake', () => {
  const seen = new Set();
  for (const seed of SEEDS) {
    const record = rollFestiveResident(seed, 'frost');
    seen.add(record.festive);
    assert.ok(FESTIVE_RESIDENTS[record.festive].rarities.includes(record.rarity), `${record.festive} ${record.rarity}`);
    assert.equal(record.event, FROST_LINE.id);
    assert.equal(record.edition, FROST_LINE.edition);
    if (FESTIVE_RESIDENTS[record.festive].unique) assert.equal(record.name, FESTIVE_RESIDENTS[record.festive].label, 'a kind of one has no given name');
    else assert.match(record.name, new RegExp(`^${FESTIVE_RESIDENTS[record.festive].label} \\S+$`));
  }
  assert.deepEqual([...seen].sort(), Object.keys(FESTIVE_RESIDENTS).sort(), 'every category turns up');
});

test('Santa is one of a kind: never rolled for an account that has one', () => {
  for (const seed of SEEDS) assert.notEqual(rollCategory(seed, { santaOwned: true }), 'santa');
});

test('The Humbug is one of a kind like Santa, named only The Humbug, with Holiday heist', async () => {
  const { COPY } = await import('../js/ui/copy.js');
  assert.equal(FESTIVE_RESIDENTS.humbug.label, 'The Humbug');
  assert.equal(FESTIVE_RESIDENTS.humbug.unique, true);
  for (const seed of SEEDS) assert.notEqual(rollCategory(seed, { owned: ['humbug'] }), 'humbug');
  for (const seed of SEEDS) assert.ok(!['humbug', 'santa'].includes(rollCategory(seed, { owned: ['humbug', 'santa'] })));
  const humbug = SEEDS.map((seed) => rollFestiveResident(seed, 'frost')).find((record) => record.festive === 'humbug');
  assert.equal(humbug.name, 'The Humbug');
  assert.equal(COPY.perkNameOf.heist, 'Holiday heist');
  assert.equal(COPY.festiveModuleNames.humbugcave, "The Humbug's Cave");
  assert.match(COPY.festiveKindNotes.humbug, /never stolen a holiday/);
  // No name or phrase from the book anywhere in the copy or the tables
  const { FESTIVE_PERKS, FESTIVE_MODULES } = await import('../js/config.js');
  const text = JSON.stringify([COPY, FESTIVE_RESIDENTS, FESTIVE_PERKS, FESTIVE_MODULES]);
  assert.doesNotMatch(text, /grinch|three sizes|seuss|whoville/i);
});

test('Mall Santa wants cocoa and hates the Workshop; the Humbug hates carolers, string lights and the plaza', () => {
  const santa = SEEDS.map((seed) => rollFestiveResident(seed, 'frost')).find((record) => record.festive === 'mallsanta');
  assert.equal(santa.wants[0].id, 'cocoa');
  assert.ok(santa.hates.some((hate) => hate.id === 'amenity' && hate.type === 'workshop'));
  const humbug = SEEDS.map((seed) => rollFestiveResident(seed, 'frost')).find((record) => record.festive === 'humbug');
  assert.deepEqual(humbug.hates.map((hate) => hate.id), ['carolers', 'stringlights', 'plaza']);
  assert.equal(festivePerk(1, 'mallsanta', 'rare').id, 'eggnog');
  assert.equal(festivePerk(1, 'humbug', 'landmark').id, 'heist');
});

test('a festive resident keeps a normal perk beside its festive one; festive perks are never drawn otherwise', () => {
  for (const seed of SEEDS.slice(0, 400)) {
    for (const rarity of ['common', 'rare', 'landmark', 'exotic']) assert.ok(rollPerks(seed, rarity).perks.every((perk) => PERKS[perk.id].tier !== 'festive'));
  }
  const record = rollFestiveResident(SEEDS[3], 'frost');
  const rolled = rollPerks(record.looks, 'landmark');
  const both = withFestivePerk(rolled, { ...record, rarity: 'landmark' }, record.looks);
  assert.equal(both.perks.length, rolled.perks.length + 1);
  assert.equal(PERKS[both.perks.at(-1).id].tier, 'festive');
  assert.ok(FESTIVE_PERK_POOL.every((id) => FESTIVE_PERKS[id]));
  assert.deepEqual(withFestivePerk(rolled, { rarity: 'rare' }, 1), rolled, 'a normal resident gets nothing extra');
});

test('normal residents never roll the festive traits', () => {
  const festiveIds = ['warm', 'cocoa', 'carolers', 'stringlights', 'plaza'];
  for (const seed of SEEDS.slice(0, 500)) {
    const resident = rollResident(seed, 'r1', { amenities: ['canteen', 'library'], others: ['r2'], rarity: 'landmark' });
    assert.ok([...resident.wants, ...resident.hates].every((trait) => !festiveIds.includes(trait.id)));
  }
});

test('records keep the festive category and the Winter 26 edition; the figure key knows the category', () => {
  const record = rollFestiveResident(SEEDS[5], 'frost');
  const kept = parseResident(residentRecord(record));
  assert.equal(kept.festive, record.festive);
  assert.equal(kept.edition, FROST_LINE.edition);
  assert.ok(isFestiveResident(kept));
  assert.ok(figureKey(kept).endsWith(`:${record.festive}`));
  assert.ok(makeResidentFigure(kept).parts.some((part) => part.role === 'festive'));
  assert.equal(parseResident(residentRecord({ ...record, festive: 'reindeer', edition: 'winter99' })).festive, undefined, 'unknown values dropped');
});

test('festive perks act through the usual effects: carols, bell ringer, eggnog, warm hands, snow angel', () => {
  const modules = [at(1, 'housing', 0, 0), at(2, 'housing', 1, 0), at(3, 'housing', 8, 0)];
  const carols = computeEffects({ modules, residents: [holder('a', 1, 'carols'), plain('b', 2), plain('c', 3)], arcology: true });
  assert.equal(carols.residents.b.boost, FESTIVE_PERKS.carols.up.happy[0]);
  assert.equal((carols.residents.c || { boost: 0 }).boost, 0, 'out of reach');
  const bell = computeEffects({ modules, residents: [holder('a', 1, 'bellringer'), plain('b', 2)], arcology: true });
  assert.equal(bell.residents.a.rent.flat, 1);
  const nog = computeEffects({ modules, residents: [holder('a', 1, 'eggnog')], arcology: true });
  assert.equal(nog.residents.a.rent.flat, 1);
  // 1 for each food amenity and 3 for each cocoa stand within 2 cells; the Pool of Milk serves nothing
  const food = [at(5, 'canteen', 0, 2), at(6, 'foodstall', 2, 1, 0, { fv: 'cocoastand' }), at(7, 'foodstall', 1, 2, 0, { fv: 'milk' }), at(8, 'teahouse', 0, 3), at(9, 'library', 0, 1)];
  const fed = computeEffects({ modules: [...modules, ...food], residents: [holder('a', 1, 'eggnog')], arcology: true });
  assert.equal(fed.residents.a.rent.flat, 1 + PERKS.eggnog.near.food + PERKS.eggnog.near.cocoa);
  assert.deepEqual(perkReach('eggnog', { rent: 1 }, { key: 'a', at: modules[0] }, [], [...modules, ...food]).modules, [5, 6]);
  const hands = computeEffects({ modules, residents: [holder('a', 1, 'warmhands')], arcology: true });
  assert.deepEqual(hands.warm, [{ home: 1, radius: 1 }]);
  const covered = computeEffects({ modules: [...modules, at(4, 'housing', 0, 0, 1)], residents: [holder('a', 1, 'snowangel')], arcology: true });
  assert.equal(covered.perks.find((perk) => perk.id === 'snowangel').active, false, 'something built above');
});

test('the Frost Line tag adds its small bonus only while the event is live', () => {
  assert.deepEqual(frostTagLuck({ residents: 3, modules: 2, crops: 2 }, false), { offer: 0, delivery: 0 });
  assert.deepEqual(frostTagLuck({ residents: 3, modules: 2, crops: 2 }, true), { offer: 3 * FROST_TAG.residentOffer + 2 * FROST_TAG.cropOffer, delivery: 2 * FROST_TAG.moduleDelivery });
  assert.equal(frostTagLuck({ residents: 100 }, true).offer, FROST_TAG.most, 'capped');
  const modules = [at(1, 'housing', 0, 0), at(2, 'core', 3, 3, 0, { fv: 'hearth' })];
  const residents = [holder('a', 1, 'carols')];
  assert.equal(computeEffects({ modules, residents, arcology: true }).luck.offer, 0, 'off: nothing');
  const live = computeEffects({ modules, residents, arcology: true, frost: true });
  assert.equal(live.luck.offer, FROST_TAG.residentOffer);
  assert.equal(live.luck.delivery, FROST_TAG.moduleDelivery);
});

const tagsOf = (record) => [...record.wants.map((trait) => ['want', trait]), ...record.hates.map((trait) => ['hate', trait])].flatMap(([kind, trait]) => [`${kind}:${trait.id}`, ...(trait.type ? [`${kind}:${trait.id}:${trait.type}`] : [])]);

test('wants, hates and perks fit the character: nothing on a kind\'s never list is rolled, and Santa is no loner', () => {
  assert.deepEqual(Object.keys(FESTIVE_NEVER).sort(), Object.keys(FESTIVE_RESIDENTS).sort(), 'every kind was looked at');
  for (const tag of ['want:alone', 'hate:crowding', 'perk:recluse', 'perk:hermit']) assert.ok(FESTIVE_NEVER.santa.includes(tag), tag);
  assert.ok(!FESTIVE_NEVER.humbug.includes('want:alone') && FESTIVE_NEVER.caroler.includes('hate:noise'));
  const [seen, perks] = [{}, {}];
  for (let index = 0; index < 12000; index++) {
    const seed = (index * 2654435761 + 11) >>> 0;
    const record = rollFestiveResident(seed, 'fit');
    const own = (seen[record.festive] = seen[record.festive] || new Set());
    for (const tag of tagsOf(record)) own.add(tag);
    assert.ok(record.wants.length > 0, record.festive);
    const drawn = (perks[record.festive] = perks[record.festive] || new Set());
    for (const perk of rollPerks(record.looks, record.rarity, null, { never: neverPerks(record.festive) }).perks) drawn.add(`perk:${perk.id}`);
  }
  for (const [kind, never] of Object.entries(FESTIVE_NEVER)) for (const tag of never) assert.ok(!seen[kind].has(tag) && !perks[kind].has(tag), `${kind} ${tag}`);
  assert.ok(seen.humbug.has('want:alone'), 'the Humbug may live alone');
});

test('a rung resident signs with traits that fit, the same count of each, the same ones every time', () => {
  let swapped = 0;
  for (const file of readdirSync('puzzles/frostline').filter((name) => /^r\d+\.json$/.test(name))) {
    for (const resident of JSON.parse(readFileSync(`puzzles/frostline/${file}`, 'utf8')).residents) {
      const fitted = fitFestive(resident);
      assert.ok(tagsOf(fitted).every((tag) => !(FESTIVE_NEVER[resident.festive] || []).includes(tag)), `${file} ${resident.name}`);
      assert.deepEqual([fitted.wants.length, fitted.hates.length], [resident.wants.length, resident.hates.length], `${file} ${resident.name}`);
      assert.deepEqual(fitFestive(resident), fitted);
      if (fitted !== resident) swapped++;
      if (!resident.festive) assert.equal(fitted, resident);
    }
  }
  assert.ok(swapped > 0);
});
