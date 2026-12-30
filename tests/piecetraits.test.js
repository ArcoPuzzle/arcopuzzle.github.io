import test from 'node:test';
import assert from 'node:assert/strict';
import { PIECE_TRAITS, PIECE_TRAIT_COUNTS, PERKS, DELIVERY_FAMILIES, FESTIVE_FAVOURITE_HAPPY, TRAIT_LEAST_DEMAND } from '../js/config.js';
import { rollTraits, traitPool, traitBricks } from '../js/core/piecetraits.js';
import { rollFunction, lightIds } from '../js/core/modfunctions.js';
import { ownedGroups } from '../js/core/arcology.js';
import { computeEffects, FAVOURITE_HOME } from '../js/core/perkeffects.js';
import { pieceTraits, pieceFunction } from '../js/core/piecefacts.js';
import { pieceVariant } from '../js/core/owned.js';
import { revealVariant } from '../js/core/reveal.js';
import { variantKey } from '../js/core/grid.js';
import { meshKey, fitModules } from '../js/core/amenityfit.js';
import { festiveVariant } from '../js/core/festive.js';
import { COPY } from '../js/ui/copy.js';
import { traitInfo } from '../js/ui/piecedetails.js';

const IDS = Array.from({ length: 300 }, (unused, index) => index + 1);
const tiers = (list) => list.reduce((sum, id) => ({ ...sum, [PIECE_TRAITS[id].tier]: (sum[PIECE_TRAITS[id].tier] || 0) + 1 }), { top: 0, strong: 0, common: 0, festive: 0 });

test('every rarity gets its trait count, the function or special it had counted in', () => {
  for (const id of IDS) for (const rarity of Object.keys(PIECE_TRAIT_COUNTS)) for (const has of [false, true]) {
    const rule = PIECE_TRAIT_COUNTS[rarity];
    const list = rollTraits({ family: 'bridge', rarity, id, has });
    assert.equal(new Set(list).size, list.length, 'no trait twice');
    const got = tiers(list);
    if (has) got[rule.strong > 0 ? 'strong' : 'common'] += 1;
    assert.equal(got.strong, rule.strong);
    assert.ok(got.common >= rule.common[0] && got.common <= rule.common[1]);
    assert.ok(rarity === 'exotic' ? got.top === 1 : rule.top > 0 ? got.top <= 1 : got.top === 0);
    assert.equal(got.festive, 0);
  }
  const top = IDS.filter((id) => tiers(rollTraits({ family: 'bridge', rarity: 'landmark', id })).top === 1).length;
  assert.ok(top > 0 && top < IDS.length, 'a chance, not a promise');
});

test('a festive module rolls the same traits and one festive trait on top; the same id always rolls the same', () => {
  const plain = rollTraits({ family: 'housing', rarity: 'rare', id: 20 });
  const festive = rollTraits({ family: 'housing', rarity: 'rare', id: 20, fv: 'gingerbreadhouse' });
  assert.deepEqual(festive.slice(0, plain.length), plain);
  assert.equal(tiers(festive).festive, 1);
  assert.deepEqual(rollTraits({ family: 'housing', rarity: 'rare', id: 20, fv: 'gingerbreadhouse' }), festive);
});

test('the trait a piece already had stays: its function roll is untouched and the group agrees with the card', () => {
  const piece = { id: 4, family: 'ramp', fp: '1x2', rarity: 'landmark', seed: 25757520 };
  assert.equal(pieceFunction(piece), rollFunction(piece));
  assert.equal(pieceFunction(piece), 'prefab', 'as it was live before the top-up');
  const [group] = ownedGroups([piece]);
  assert.equal(group.fn, 'prefab');
  assert.deepEqual(group.traits, pieceTraits(piece));
});

test('every trait fits some piece, and has a name and a line with every number filled', () => {
  for (const id of Object.keys(PIECE_TRAITS)) {
    assert.ok(DELIVERY_FAMILIES.some((family) => traitPool(PIECE_TRAITS[id].tier, family).includes(id)), id);
    const info = traitInfo(id);
    assert.ok(info.name && info.effect, id);
    assert.doesNotMatch(info.effect, /[{}]|undefined/, id);
    assert.ok(COPY.traitNames[id]);
  }
});

// One piece with one trait beside a home with a resident
const place = (family, id, x, more = {}) => ({ ...pieceVariant({ family, fp: '1x1', seed: 5 }), id, x, y: 0, z: 0, rot: 0, ...more });
function effectsOf(trait, { x = 1, resident = {}, home = 'housing', homeMore = {}, modules = [] } = {}) {
  const pieces = [place(home, 1, 0, homeMore), place('bridge', 2, x), ...modules];
  return computeEffects({ modules: pieces, residents: [{ key: 'a', home: 1, rarity: 'common', perks: null, ...resident }], info: (id) => (id === 2 ? { owned: true, rarity: 'rare', fn: null, traits: trait ? [trait] : [] } : { owned: false }), arcology: true });
}
const festivePerk = Object.keys(PERKS).find((id) => PERKS[id].tier === 'festive' && id === 'icesculptor');

test('trait effects are local: beside the home they work, far away they do not', () => {
  const near = (id) => effectsOf(id);
  const far = (id) => effectsOf(id, { x: 6 });
  assert.equal(near('smalllet').moduleRent, PIECE_TRAITS.smalllet.rent);
  assert.equal(near('easybuild').bricks.cut[2], PIECE_TRAITS.easybuild.cut);
  assert.equal(near('neatlines').fx[2].bends.power, PIECE_TRAITS.neatlines.bends);
  assert.equal(near('cabletray').fx[1].bends.water, PIECE_TRAITS.cabletray.bends);
  for (const id of ['pleasant', 'courtyard', 'grandsquare', 'cookout']) {
    assert.equal(near(id).residents.a.boost, PIECE_TRAITS[id].happy, id);
    assert.equal(far(id).residents.a.boost, 0, id);
  }
  for (const id of ['goodaddress', 'finestaddress']) {
    assert.equal(near(id).residents.a.rent.flat, PIECE_TRAITS[id].perResident, id);
    assert.equal(far(id).residents.a.rent.flat, 0, id);
  }
  for (const id of ['pantry', 'gamescorner', 'everythingclose', 'cookout']) assert.deepEqual([near(id).residents.a.serves, far(id).residents.a.serves], [PIECE_TRAITS[id].serves, []], id);
  assert.deepEqual([near('thickwalls').residents.a.ignore, far('thickwalls').residents.a.ignore], [1, 0]);
  assert.deepEqual([near('cistern').extra.water[1], near('cistern').extra.power[1]], [-PIECE_TRAITS.cistern.less, undefined]);
  assert.equal(near('battery').extra.power[1], -PIECE_TRAITS.battery.less);
  assert.equal(near('servicecore').extra.water[1], -PIECE_TRAITS.servicecore.less);
  assert.equal(far('cistern').extra.water[1], undefined);
  assert.deepEqual(near('emberglow').warm, [{ home: 2, radius: PIECE_TRAITS.emberglow.warmth }]);
  assert.equal(near('porchlamp').fx[2].lamp, PIECE_TRAITS.porchlamp.lamp);
  assert.ok(lightIds([place('bridge', 2, 1)], () => null, () => ['porchlamp']).has(2));
});

test('festive traits: cheer and rent for festive residents only, snow proud only with snow near', () => {
  const guest = { perks: { perks: [{ id: festivePerk, values: {} }] } };
  assert.equal(effectsOf('festivecheer').residents.a.boost, 0);
  assert.equal(effectsOf('festivecheer', { resident: guest }).residents.a.boost, PIECE_TRAITS.festivecheer.happy);
  assert.equal(effectsOf('winterlet', { resident: guest }).residents.a.rent.flat, 1);
  assert.equal(effectsOf('winterlet').residents.a.rent.flat, 0);
  assert.equal(effectsOf('snowproud').residents.a.boost, 0);
  const fence = { ...festiveVariant('snowfence', 5), id: 3, x: 1, y: 1, z: 0, rot: 0 };
  assert.equal(effectsOf('snowproud', { modules: [fence] }).residents.a.boost, PIECE_TRAITS.snowproud.happy);
});

test('an eased amenity still draws a little, never less than nothing', () => {
  const modules = [place('bridge', 2, 0), place('bathhouse', 3, 1)];
  const effects = computeEffects({ modules, info: (id) => ({ owned: true, rarity: 'common', fn: null, extra: [], traits: id === 2 ? ['servicecore'] : [] }), arcology: true });
  for (const amount of [...Object.values(effects.extra.water), ...Object.values(effects.extra.power)]) assert.ok(amount >= TRAIT_LEAST_DEMAND);
});

test('gingerbread residents love a Gingerbread house, elves a bunkhouse; in the Arcology only', () => {
  const house = { ...festiveVariant('gingerbreadhouse', 5), id: 1, x: 0, y: 0, z: 0, rot: 0 };
  const run = (festive, arcology = true) => computeEffects({ modules: [house], residents: [{ key: 'a', home: 1, rarity: 'rare', festive }], arcology }).residents.a;
  assert.equal(run('gingerbread').boost, FESTIVE_FAVOURITE_HAPPY);
  assert.equal(run('gingerbread').boosts[0].source, FAVOURITE_HOME);
  assert.equal(run('elf').boost, 0);
  assert.equal(run('gingerbread', false).boost, 0, 'Ladder rungs score as before');
});

test('an owned bridge or balcony is drawn in full; its key stays the same and a built-up face drops its detail', () => {
  for (const family of ['bridge', 'balcony', 'housing', 'deck']) {
    const piece = { family, fp: '1x1', seed: 7 };
    assert.equal(pieceVariant(piece).df, 1, family);
    assert.equal(revealVariant(piece).df, 1, family);
    assert.match(meshKey(pieceVariant(piece)), /\|d/);
  }
  const { df, ...plain } = pieceVariant({ family: 'bridge', fp: '1x1', seed: 7 });
  assert.equal(variantKey(plain), variantKey({ ...plain, df }));
  const [fitted] = fitModules([place('bridge', 1, 0), place('housing', 2, 1)]);
  assert.equal(fitted.trim, 1, 'the side built against');
});

test('a cheaper piece costs at least 1 Brick and a free one stays free', () => {
  assert.deepEqual([24, 2, 1, 0].map((price) => traitBricks(['easybuild'], price)), [23, 1, 1, 0]);
});
