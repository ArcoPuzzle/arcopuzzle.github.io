import test from 'node:test';
import assert from 'node:assert/strict';
import { PERKS, PIECE_TRAITS, MORE_TRAITS_FROM, SERVICE_CATEGORIES, FESTIVE_PERK_POOL, FESTIVE_TRAIT_CLASHES, DELIVERY_FAMILIES } from '../js/config.js';
import { computeEffects, perkReach } from '../js/core/perkeffects.js';
import { rollTraits, traitPool, idleTrait } from '../js/core/piecetraits.js';
import { rollPerks, perkRange } from '../js/core/perks.js';
import { evaluateResidents, structureResults } from '../js/core/residents.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { festiveVariant } from '../js/core/festive.js';
import { perkLine, perkDownside, perkName, perkValue } from '../js/ui/perktext.js';
import { traitInfo, servesTags, detailLines } from '../js/ui/piecedetails.js';
import { statEntries } from '../js/ui/statchips.js';
import { traitSummary } from '../js/ui/traitsummary.js';
import { COPY } from '../js/ui/copy.js';

// Perks and traits added in Run B2
const NEW_PERKS = ['cheerful', 'stargazer', 'doorkeeper', 'shopkeeper', 'florist', 'draughtproofer', 'leakfixer', 'bookkeeper', 'bookclub', 'towncrier', 'quartermaster', 'mistletoe', 'snowshoveller'];
const NEW_TRAITS = Object.keys(PIECE_TRAITS).filter((id) => PIECE_TRAITS[id].fromId === MORE_TRAITS_FROM);
const RARITIES = ['common', 'rare', 'landmark', 'exotic'];

const place = (family, id, x, y, z = 0, more = {}) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0, ...more });
const low = (id) => Object.fromEntries(Object.entries(PERKS[id].up).map(([stat, range]) => [stat, range[0]]));
const holder = (id, homeId = 1, values = low(id)) => ({ key: 'a', home: homeId, rarity: 'common', perks: { v: 1, perks: [{ id, values }], prefers: null } });
const other = (key, home) => ({ key, home, rarity: 'common', perks: null });
const run = (id, modules, others = [], values) => computeEffects({ modules, residents: [holder(id, 1, values), ...others], arcology: true });
const HOME = place('housing', 1, 0, 0);

test('every new perk has a name, a filled line at every rarity and a short value; the seeded draw reaches each', () => {
  for (const id of NEW_PERKS) {
    assert.ok(COPY.perkNameOf[id] && perkName(id) !== id, id);
    for (const rarity of RARITIES) {
      const values = Object.fromEntries(Object.keys(PERKS[id].up).map((stat) => [stat, perkRange(id, stat, rarity)[1]]));
      assert.doesNotMatch(perkLine(id, values, rarity), /[{}]|undefined|NaN/, id);
      assert.ok(perkLine(id, values, rarity).length > 0);
      assert.doesNotMatch(perkValue(id, values), /[{}]|undefined|NaN/, id);
    }
    if (PERKS[id].tier === 'festive') assert.ok(FESTIVE_PERK_POOL.includes(id));
  }
  const drawn = new Set(Array.from({ length: 3000 }, (unused, index) => rollPerks((index * 2654435761) >>> 0, RARITIES[index % 4], null, { chance: false }).perks.map((perk) => perk.id)).flat());
  for (const id of NEW_PERKS.filter((perk) => PERKS[perk].tier !== 'festive')) assert.ok(drawn.has(id), id);
  assert.ok(perkDownside('doorkeeper') && perkDownside('shopkeeper'));
});

test('their own rent and mood: Cheerful, Stargazer, Doorkeeper, Shopkeeper, Florist, Snow shoveller', () => {
  assert.equal(run('cheerful', [HOME]).residents.a.boost, 0.25);
  assert.equal(run('stargazer', [{ ...HOME, z: 3 }]).residents.a.boost, 0.5, 'floor 4');
  const below = run('stargazer', [{ ...HOME, z: 2 }]);
  assert.deepEqual([below.residents.a.boost, below.perks[0].reason], [0, 'too-low']);
  assert.equal(run('doorkeeper', [HOME]).residents.a.rent.flat, 1);
  assert.equal(run('doorkeeper', [{ ...HOME, z: 1 }]).perks[0].reason, 'not-ground');
  assert.equal(run('shopkeeper', [HOME, place('library', 2, 1, 0)]).residents.a.rent.flat, 1);
  assert.equal(run('shopkeeper', [HOME, place('library', 2, 2, 0)]).perks[0].reason, 'no-amenity');
  const plots = [2, 3, 4].map((id) => place('farm', id, 1, id - 3));
  assert.equal(run('florist', [HOME, plots[0]]).residents.a.rent.flat, 1);
  assert.equal(run('florist', [HOME, ...plots]).residents.a.rent.flat, PERKS.florist.most, 'capped');
  assert.equal(run('florist', [HOME]).perks[0].reason, 'no-plots');
  const fences = [2, 3, 4, 5].map((id) => ({ ...normalizeVariant(festiveVariant('snowfence', id)), id, x: 1, y: id - 3, z: 0, rot: 0 }));
  assert.equal(run('snowshoveller', [HOME, ...fences]).residents.a.rent.flat, PERKS.snowshoveller.most, 'capped');
  assert.equal(run('snowshoveller', [HOME]).perks[0].reason, 'no-snowy');
});

test('neighbours: insulation touches, the Bookkeeper stops at a count, the Town Crier stops at 4 cells', () => {
  const homes = [HOME, place('housing', 2, 1, 0), place('housing', 3, 2, 0), place('housing', 4, 0, 2), place('housing', 5, 9, 0)];
  const others = [2, 3, 4, 5].map((id) => other(`n${id}`, id));
  assert.deepEqual([run('draughtproofer', homes).extra.power[2], run('draughtproofer', homes).extra.power[3]], [-0.25, undefined]);
  assert.deepEqual([run('leakfixer', homes).extra.water[2], run('leakfixer', homes).extra.power[2]], [-0.25, undefined]);
  const books = run('bookkeeper', homes, others);
  assert.deepEqual(['a', 'n2', 'n3', 'n4', 'n5'].map((key) => books.residents[key].rent.flat), [0, 1, 1, 0, 0], 'two nearest');
  assert.deepEqual(perkReach('bookkeeper', low('bookkeeper'), { key: 'a', at: HOME }, homes.map((at, index) => ({ key: index ? `n${at.id}` : 'a', at })), homes).residents, ['n2', 'n3']);
  const cry = run('towncrier', homes, others);
  assert.deepEqual(['a', 'n2', 'n4', 'n5'].map((key) => cry.residents[key].boost), [0, 0.25, 0.25, 0]);
  const edge = (x) => run('towncrier', [HOME, place('housing', 2, x, 0)], [other('n2', 2)]).residents.n2.boost;
  assert.deepEqual([edge(PERKS.towncrier.reach), edge(PERKS.towncrier.reach + 1)], [0.25, 0]);
  const kiss = run('mistletoe', homes, others);
  assert.deepEqual(['a', 'n2', 'n3'].map((key) => kiss.residents[key].boost), [0.25, 0.25, 0]);
  assert.equal(run('quartermaster', homes).capacity, 3);
  assert.deepEqual([run('bookclub', homes, others).residents.n3.serves, run('bookclub', homes, others).residents.n5.serves], [['culture'], []]);
});

test('older pieces roll from the old pools only; every new trait rolls on newer ones', () => {
  const seen = new Set();
  for (const family of DELIVERY_FAMILIES) for (const rarity of RARITIES) {
    for (let id = 1; id < MORE_TRAITS_FROM; id += 7) assert.ok(!rollTraits({ family, rarity, id }).some((trait) => NEW_TRAITS.includes(trait)), `${family} ${id}`);
    for (let id = MORE_TRAITS_FROM; id < MORE_TRAITS_FROM + 60; id++) for (const trait of rollTraits({ family, rarity, id, fv: 'gingerbreadhouse' })) seen.add(trait);
  }
  for (const trait of NEW_TRAITS) assert.ok(seen.has(trait), trait);
  assert.ok(!traitPool('common', 'bridge', MORE_TRAITS_FROM - 1).includes('doorstep'));
});

test('a newer piece never carries a trait another one covers, nor one that clashes', () => {
  assert.equal(idleTrait('porchlamp', ['brightlamp']), true);
  assert.equal(idleTrait('cardtable', ['gamescorner']), true);
  assert.equal(idleTrait('gamescorner', ['cardtable']), false, 'it reaches further');
  assert.equal(idleTrait('pleasant', ['courtyard']), false, 'happiness adds up');
  for (let id = MORE_TRAITS_FROM; id < MORE_TRAITS_FROM + 2000; id++) {
    const list = rollTraits({ family: 'bridge', rarity: id % 2 ? 'landmark' : 'rare', id });
    assert.ok(list.filter((trait) => PIECE_TRAITS[trait].lamp).length <= 1, `${id}`);
    assert.ok(!(list.includes('gamescorner') && list.includes('cardtable')), `${id}`);
    const cave = rollTraits({ family: 'housing', rarity: 'landmark', id, fv: 'humbugcave' });
    assert.ok(!cave.some((trait) => FESTIVE_TRAIT_CLASHES.humbugcave.includes(trait)), `${id}`);
  }
});

test('trait steps grow by tier, and the summed line counts the new ones', () => {
  const grows = (stat, ids) => ids.every((id, index) => index === 0 || PIECE_TRAITS[id][stat] > PIECE_TRAITS[ids[index - 1]][stat]);
  assert.ok(grows('rent', ['smalllet', 'fairlet', 'primelet']));
  assert.ok(grows('cut', ['easybuild', 'quickbuild', 'bargainbuild']));
  assert.ok(grows('upTo', ['doorstep', 'goodaddress', 'finestaddress']));
  assert.ok(grows('lamp', ['porchlamp', 'brightlamp']) && grows('less', ['lowdraw', 'leanbuild']) && grows('cells', ['thickwalls', 'quietquarter']));
  const rows = ['primelet', 'fairlet', 'bargainbuild'].map((id) => traitInfo(id));
  assert.match(traitSummary({ rows }), /\+7 rent · \u22124 Bricks to place/);
});

test('a library want is met by a Book Club or a Reading nook, not by a leisure perk', () => {
  const homes = [HOME, place('housing', 2, 1, 0)];
  const wants = [{ id: 'amenity', type: 'library' }];
  const met = (perk) => {
    const effects = run(perk, homes, [other('b', 2)]);
    const resident = { id: 'b', needs: ['water', 'power'], wants, hates: [], dream: null };
    const [result] = evaluateResidents(homes, structureResults(homes, 'perks', {}, { decor: false }), [resident], { b: 2 }, effects);
    return result.wants[0].met;
  };
  assert.equal(met('bookclub'), true);
  assert.equal(met('musician'), false);
});

test('a Pantry meets every food want and the farm want, near it only', () => {
  const homes = [HOME, place('bridge', 2, 1, 0)];
  const met = (want, x, trait = 'pantry') => {
    const modules = [homes[0], { ...homes[1], x }];
    const effects = computeEffects({ modules, residents: [other('b', 1)], info: (id) => (id === 2 ? { owned: true, rarity: 'rare', fn: null, traits: [trait] } : { owned: false }), arcology: true });
    const resident = { id: 'b', needs: ['water', 'power'], wants: [want], hates: [], dream: null };
    return evaluateResidents(modules, structureResults(modules, 'perks', {}, { decor: false }), [resident], { b: 1 }, effects)[0].wants[0].met;
  };
  for (const type of SERVICE_CATEGORIES.food) {
    assert.equal(met({ id: 'amenity', type }, 1), true, type);
    assert.equal(met({ id: 'amenity', type }, 6), false, `${type} far away`);
  }
  assert.equal(met({ id: 'farm' }, 1), true);
  assert.equal(met({ id: 'amenity', type: 'library' }, 1), false);
  assert.equal(met({ id: 'amenity', type: 'canteen' }, 1, 'gamescorner'), false);
});

test('a piece whose traits count as amenities carries their category tags, never its own or one twice', () => {
  const tags = (family, traits, fn = null) => servesTags({ family }, traits, fn).map((tag) => tag.category);
  assert.deepEqual(tags('bridge', ['everythingclose']), ['food', 'leisure', 'social']);
  assert.deepEqual(tags('bridge', ['pantry', 'cookout']), ['food', 'social'], 'each once');
  assert.deepEqual(tags('bridge', ['frontsteps']), ['social'], 'company has its own tag');
  assert.deepEqual(tags('canteen', ['frontsteps']), [], 'a food place is company already');
  assert.deepEqual(tags('bridge', ['readingnook', 'cardtable']), ['learning', 'leisure']);
  assert.deepEqual(tags('arcade', ['everythingclose']), ['food', 'social'], 'its own tag shows already');
  assert.deepEqual(tags('smokestack', [], 'landmarkview'), ['leisure']);
  assert.deepEqual(tags('bridge', ['smalllet', 'courtyard']), []);
  // Every trait that serves something has a tag with a name, in the row right after the rent
  for (const id of Object.keys(PIECE_TRAITS).filter((trait) => PIECE_TRAITS[trait].serves)) assert.ok(servesTags({ family: 'bridge' }, [id]).every((tag) => tag.text && tag.title === COPY.traitNames[id]) && tags('bridge', [id]).length > 0, id);
  const { head } = detailLines({ variant: place('bridge', 2, 0, 0), traits: ['smalllet', 'everythingclose'] }).find((line) => line.head);
  const row = statEntries(place('bridge', 2, 0, 0), { units: String, rent: head.rent, serves: head.serves });
  assert.deepEqual(row.slice(0, 4).map((entry) => entry.category || entry.text), [COPY.amenityRentOne, 'food', 'leisure', 'social']);
});
