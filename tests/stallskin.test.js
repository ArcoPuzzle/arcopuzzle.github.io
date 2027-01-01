import test from 'node:test';
import assert from 'node:assert/strict';
import { STALL_SKINS } from '../js/config.js';
import { cleanPlan, keptSkins, wornKeptSkins, stallVariant, skinVariantOf } from '../js/core/arcology.js';
import { stallSkinFits, eventOfSkin } from '../js/core/events.js';
import { buildRecipe } from '../js/core/recipes.js';
import { meshKey } from '../js/core/amenityfit.js';
import { variantKey } from '../js/core/grid.js';
import { variantMounts } from '../js/core/mounts.js';
import { wornSkin } from '../js/core/basiclooks.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { COPY } from '../js/ui/copy.js';
import { coreSkinLines } from '../js/ui/redeem.js';
import { createInspector } from '../js/ui/inspector.js';
import { installFakeDom } from './fakedom.js';

const stall = (fp, seed = 5) => normalizeVariant({ family: 'market', fp, h: 1, seed, mask: 15, roof: false });
const plan = (pieces) => ({ pieces, residents: {}, core: [0, 0], ports: 3 });
const piece = { key: variantKey(stall('1x1')), cell: [1, 1, 0], rot: 0 };

test('the New Year skin has its words and fits market stalls only', () => {
  for (const id of Object.keys(STALL_SKINS)) assert.ok(COPY.coreSkinNames[id] && COPY.coreSkinAbout[id] && eventOfSkin(id));
  assert.ok(stallSkinFits('newyear27', 'market') && !stallSkinFits('newyear27', 'shop') && !stallSkinFits('frostline', 'market'));
  assert.equal(skinVariantOf('newyear27').family, 'market');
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

test('a plan keeps a stall skin only while the account owns it', () => {
  const worn = cleanPlan(plan([{ ...piece, es: 'newyear27' }, { ...piece, cell: [3, 1, 0], es: 'constructor' }]));
  assert.deepEqual(worn.pieces.map((entry) => entry.es), ['newyear27', undefined]);
  assert.deepEqual(wornKeptSkins(worn), ['newyear27']);
  assert.equal(keptSkins(worn, ['newyear27']).pieces[0].es, 'newyear27');
  assert.ok(!('es' in keptSkins(worn, ['frostline']).pieces[0]));
});

test('another copy of a dressed stall keeps the skin', () => {
  assert.deepEqual(wornSkin({ ...stallVariant('newyear27') }), { es: 'newyear27' });
});

test('the Collection panel says what each kept skin is and where it goes', () => {
  installFakeDom();
  for (const skin of ['newyear27', 'frostline']) {
    const body = document.createElement('div');
    createInspector(body, 'test.skin').render({ printOf: () => null, socketsOf: () => null, pieceLines: coreSkinLines({ skin, from: 'promo' }) }, skinVariantOf(skin));
    assert.ok(body.textContent.includes(COPY.coreSkinAbout[skin]), skin);
  }
});
