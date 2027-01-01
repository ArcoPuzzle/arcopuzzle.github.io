import test from 'node:test';
import assert from 'node:assert/strict';
import { STALL_SKINS, NEW_YEAR } from '../js/config.js';
import { ownedGroups, arcologyPuzzle, planLayout, cleanPlan, keptSkins, skinVariantOf } from '../js/core/arcology.js';
import { layoutModules } from '../js/core/puzzle.js';
import { stallSkinFits, eventOf } from '../js/core/events.js';
import { matchesEvent } from '../js/ui/collectionfilter.js';
import { buildRecipe } from '../js/core/recipes.js';
import { meshKey } from '../js/core/amenityfit.js';
import { variantKey } from '../js/core/grid.js';
import { variantMounts } from '../js/core/mounts.js';
import { normalizeVariant, FAMILIES } from '../js/core/catalog.js';
import { wornSkin } from '../js/core/basiclooks.js';
import { pieceVariant } from '../js/core/owned.js';
import { COPY } from '../js/ui/copy.js';
import { pieceName } from '../js/ui/cards.js';
import { coreSkinLines } from '../js/ui/redeem.js';
import { createInspector } from '../js/ui/inspector.js';
import { coreVariant } from '../js/core/arcology.js';
import { installFakeDom } from './fakedom.js';

const stall = (fp, seed = 5) => normalizeVariant({ family: 'market', fp, h: 1, seed, mask: 15, roof: false });
const owned = { id: 7, family: 'market', fp: '1x2', rarity: 'rare', seed: 77, es: NEW_YEAR.skin };

test('the New Year look fits market stalls only', () => {
  for (const id of Object.keys(STALL_SKINS)) assert.ok(COPY.coreSkinNames[id] && COPY.coreSkinAbout[id]);
  assert.ok(COPY.stallNames[NEW_YEAR.skin]);
  assert.ok(stallSkinFits('newyear27', 'market') && !stallSkinFits('newyear27', 'shop') && !stallSkinFits('frostline', 'market'));
  assert.equal(normalizeVariant({ ...stall('1x1'), family: 'shop', es: 'newyear27' }).es, undefined);
});

test('a look only: same key, ports and printed shape; drawn builds change', () => {
  for (const fp of ['1x1', '1x2']) for (let seed = 1; seed < 6; seed++) {
    const plain = stall(fp, seed);
    const worn = { ...plain, es: 'newyear27' };
    assert.equal(variantKey(worn), variantKey(plain));
    assert.notEqual(meshKey(worn), meshKey(plain));
    assert.deepEqual(variantMounts(worn), variantMounts(plain));
    assert.deepEqual(JSON.stringify(buildRecipe(worn).ops), JSON.stringify(buildRecipe(plain).ops), 'print');
    const drawn = (variant) => buildRecipe(variant, undefined, { forms: true, ports: variantMounts(variant) }).ops.length;
    assert.ok(drawn(worn) > drawn(plain) + 40);
  }
});

test('an owned New Year stall keeps its look, its name and its event', () => {
  const variant = pieceVariant(owned);
  assert.equal(variant.es, NEW_YEAR.skin);
  assert.equal(pieceVariant({ ...owned, es: undefined }).es, undefined);
  assert.equal(pieceName(variant), 'Market stall, New Year');
  assert.equal(eventOf(owned), NEW_YEAR.id);
  assert.ok(matchesEvent(owned, NEW_YEAR.id) && !matchesEvent(owned, 'frostline'));
});

test('the look comes with the piece onto the plinth, with nothing extra in the plan', () => {
  const groups = ownedGroups([owned]);
  const puzzle = arcologyPuzzle({ seed: 1, groups, residents: [] });
  const plan = cleanPlan({ pieces: [{ key: groups[0].key, cell: [2, 2, 0], rot: 0, es: 'newyear27' }], residents: {}, core: [0, 0], ports: 3 });
  assert.ok(!('es' in plan.pieces[0]));
  assert.ok(puzzle.tray.some((entry) => entry.variant.es === NEW_YEAR.skin));
  assert.ok(layoutModules(puzzle, planLayout(plan)).some((instance) => instance.family === 'market' && instance.es === NEW_YEAR.skin));
});

test('the Collection panel says what a Core skin is and where it goes', () => {
  installFakeDom();
  const panel = document.createElement('div');
  createInspector(panel, 'test.skin').render({ printOf: () => null, socketsOf: () => null, pieceLines: coreSkinLines({ skin: 'frostline', from: 'promo' }) }, coreVariant('frostline'));
  assert.ok(panel.textContent.includes(COPY.coreSkinAbout.frostline));
});

test('both skins go on every stall size: a look only, and only the 2027 one has the sign', () => {
  for (const fp of FAMILIES.market.footprints) {
    const plain = stall(fp);
    const drawn = (variant) => buildRecipe(variant, undefined, { forms: true, ports: variantMounts(variant) }).ops.length;
    const [dated, undated] = NEW_YEAR.skins.map((ek) => ({ ...plain, ek }));
    for (const worn of [dated, undated]) {
      assert.equal(variantKey(worn), variantKey(plain));
      assert.deepEqual(variantMounts(worn), variantMounts(plain));
      assert.deepEqual(JSON.stringify(buildRecipe(worn).ops), JSON.stringify(buildRecipe(plain).ops), 'print');
    }
    assert.equal(new Set([plain, dated, undated].map(meshKey)).size, 3);
    assert.ok(drawn(dated) > drawn(undated) + 10 && drawn(undated) > drawn(plain) + 40, fp);
    // The dated skin is the look built into the code's own stall; a worn skin goes over that look
    assert.equal(drawn(dated), drawn({ ...plain, es: NEW_YEAR.skin }));
    assert.equal(drawn({ ...plain, es: NEW_YEAR.skin, ek: 'newyear' }), drawn(undated));
  }
});

test('a worn skin stays in the plan, on stalls only, and comes off when it is not kept', () => {
  const { key } = ownedGroups([owned])[0];
  const piece = { cell: [2, 2, 0], rot: 0, ek: 'newyear' };
  const plan = cleanPlan({ pieces: [{ ...piece, key }, { ...piece, key: key.replace('market', 'shop') }, { ...piece, key, ek: 'gold' }], residents: {}, core: [0, 0], ports: 3 });
  assert.deepEqual(plan.pieces.map((entry) => entry.ek), ['newyear', undefined, undefined]);
  assert.equal(keptSkins(plan, ['newyear']).pieces[0].ek, 'newyear');
  assert.ok(!('ek' in keptSkins(plan, ['newyear27']).pieces[0]));
  assert.equal(wornSkin({ ek: 'newyear', lg: 0 }).ek, 'newyear', 'Place another keeps it');
  assert.equal(skinVariantOf('newyear').family, 'market');
});
