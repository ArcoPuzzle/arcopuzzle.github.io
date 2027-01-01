import test from 'node:test';
import assert from 'node:assert/strict';
import { FROST_LINE, CORE_SKINS, FESTIVE_MODULES, CELL_MM, CONNECTOR_CLEARANCE_MM } from '../js/config.js';
import { normalizeCode, rewardsOf, rollPromo, codeProblem, dateOk, CODE_TEXT } from '../js/core/promo.js';
import { UNIQUE_KINDS } from '../js/core/festiveresidents.js';
import { TRAY_FESTIVE_IDS, festiveFits } from '../js/core/festive.js';
import { coreInstance, coreDressed, coreVariant, cleanPlan, withoutCoreSkin } from '../js/core/arcology.js';
import { instanceMounts } from '../js/core/mounts.js';
import { fitModules, meshKey } from '../js/core/amenityfit.js';
import { variantKey } from '../js/core/grid.js';
import { createKit } from '../js/core/kit.js';
import { coreLook, signStart, signWidth } from '../js/core/corelook.js';
import { boundsOf } from '../js/core/facefit.js';
import { COPY } from '../js/ui/copy.js';
import { planOf, commandArgs, lineOf } from '../tools/codes.js';

const REWARDS = ['festive-module', 'festive-resident', 'skin:frostline']; // what the first code gives
const SEEDS = 1500; // rolls checked
const [SIGN_LOW_MM, SIGN_UNIT_MM, SIGN_TALL_UNITS] = [15.2, 0.82, 7]; // the lettering's place on the east face

const SKINNED = coreDressed(coreInstance([0, 0]), 'frostline');
const fittedCore = (others = []) => fitModules([SKINNED, ...others])[0];
const block = (id, x, y, z = 0) => ({ family: 'studio', fp: '1x1', h: 1, seed: 5, mask: 15, roof: false, id, x, y, z, rot: 0 });
const opsOf = (variant, forms) => {
  const kit = createKit(variant);
  kit.forms = forms;
  kit.ports = [];
  coreLook(kit);
  return kit.ops;
};

test('case and spaces never matter in a typed code', () => {
  for (const typed of ['FROSTLINE26', ' frostline26 ', 'Frost Line 26', 'f r o s t l i n e 2 6', '\tFROSTLINE26\n']) assert.equal(normalizeCode(typed), 'FROSTLINE26');
  assert.ok(CODE_TEXT.test('FROSTLINE26'));
  for (const typed of [null, undefined, '', "A';--"]) assert.ok(!CODE_TEXT.test(normalizeCode(typed)));
});

test('a reward is always valid: a Delivery module, a festive resident, never Santa or the Humbug', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= SEEDS; seed++) {
    const { piece, resident, skins } = rollPromo(REWARDS, seed);
    assert.ok(TRAY_FESTIVE_IDS.includes(piece.fv) && festiveFits(piece.fv, piece.family) && piece.rarity === FESTIVE_MODULES[piece.fv].rarity);
    assert.ok(!UNIQUE_KINDS.includes(resident.festive), resident.festive);
    assert.equal(resident.event, FROST_LINE.id);
    assert.ok(skins.length === 1 && Object.hasOwn(CORE_SKINS, skins[0]));
    kinds.add(resident.festive);
  }
  assert.ok(kinds.size > 5, 'every other category can come');
});

test('stored rewards and code windows are read strictly', () => {
  assert.deepEqual(rewardsOf(JSON.stringify(REWARDS)), REWARDS);
  for (const text of ['[]', 'null', 'x', '["santa"]', '["skin:gold"]', '["festive-module","festive-module"]']) assert.equal(rewardsOf(text), null, text);
  const row = { code: 'A', active: 1, event: null, starts: '2027-01-02', ends: '2027-01-03' };
  assert.deepEqual(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map((today) => codeProblem(row, { today })), ['code-early', null, null, 'code-ended']);
  assert.equal(codeProblem(row, { today: '2027-01-02', claimed: true }), 'code-used');
  assert.equal(dateOk('2027-02-30'), false);
});

test('every refusal has its own words', () => {
  for (const code of ['code-wrong', 'code-used', 'code-ended', 'code-early', 'code-slow', 'code-full']) assert.ok(COPY.codeErrors[code]);
  for (const skin of Object.keys(CORE_SKINS)) assert.ok(COPY.coreSkinNames[skin] && COPY.coreSkinAbout[skin]);
});

test('a Core skin never changes the Core: same key, ports and printed body', () => {
  const plain = coreInstance([0, 0]);
  assert.equal(variantKey(SKINNED), variantKey(plain));
  assert.deepEqual(instanceMounts(fittedCore()), instanceMounts(plain));
  assert.deepEqual(opsOf(fittedCore(), false), opsOf(plain, false));
  assert.ok(opsOf(fittedCore(), true).length > opsOf(plain, true).length);
  assert.notEqual(meshKey(fittedCore()), meshKey(plain));
  // Back to Default it is the plain Core again
  assert.deepEqual(coreDressed(SKINNED, null), plain);
  assert.deepEqual(fitModules([plain])[0], plain);
  assert.deepEqual(coreDressed(plain, 'gold'), plain);
});

test('a skin card draws the tree and never stands in for a fitted Core', () => {
  assert.equal(coreVariant('frostline').ct, 3);
  assert.notEqual(meshKey(SKINNED), meshKey(fittedCore()));
  assert.equal(meshKey(coreVariant()), meshKey(coreInstance([0, 0])));
});

test('nothing of the skin covers the ARCO lettering', () => {
  const from = signStart(CELL_MM, CONNECTOR_CLEARANCE_MM / 2);
  const to = from + signWidth() * SIGN_UNIT_MM;
  const [low, high] = [SIGN_LOW_MM, SIGN_LOW_MM + SIGN_TALL_UNITS * SIGN_UNIT_MM];
  const plainCount = opsOf(coreInstance([0, 0]), true).length;
  for (const op of opsOf(fittedCore(), true).slice(plainCount)) {
    const { min, max } = boundsOf(op.shape);
    assert.ok(!(max[0] > CELL_MM - 1 && max[1] > from && min[1] < to && max[2] > low && min[2] < high), op.group);
  }
});

test('the tree takes a face with nothing against it, and stays away when none is free', () => {
  assert.equal(fittedCore().ct, 3);
  assert.equal(fittedCore([block(1000, 0, -1)]).ct, 1);
  assert.equal(fittedCore([block(1000, 0, -1), block(1001, 0, 1)]).ct, 2);
  assert.equal(fittedCore([block(1000, 0, -1), block(1001, 0, 1), block(1002, -1, 0)]).ct, -1);
  assert.equal(fittedCore([block(1000, 0, 0, 1)]).crown, 0, 'no snow under a piece on top');
});

test('a plan keeps a known Core skin and drops any other', () => {
  const plan = { pieces: [], residents: {}, core: [0, 0] };
  assert.equal(cleanPlan({ ...plan, coreSkin: 'frostline' }).coreSkin, 'frostline');
  for (const coreSkin of ['gold', 'constructor', 7, null]) assert.ok(!('coreSkin' in cleanPlan({ ...plan, coreSkin })));
  assert.ok(!('coreSkin' in withoutCoreSkin(cleanPlan({ ...plan, coreSkin: 'frostline' }))));
});

test('the codes tool checks everything before it writes SQL', () => {
  const add = planOf(['add', 'winter gift', '--reward', 'festive-module,skin:frostline', '--from', '2027-01-01', '--to', '2027-01-05', '--dry'], 5);
  assert.equal(add.dry, true);
  assert.equal(add.sql, `INSERT INTO promo_codes (code, reward, event, starts, ends, created) VALUES ('WINTERGIFT', '["festive-module","skin:frostline"]', NULL, '2027-01-01', '2027-01-05', 5) RETURNING code, reward, event, starts, ends, active`);
  assert.match(planOf(['off', 'winterGIFT']).sql, /SET active = 0 WHERE code = 'WINTERGIFT'/);
  assert.match(planOf(['list']).sql, /^SELECT /);
  for (const args of [[], ['drop'], ['add', "x'; DROP"], ['add', 'GOOD1'], ['add', 'GOOD1', '--reward', 'santa'], ['add', 'GOOD1', '--reward', 'skin:frostline', '--from', "2027'"], ['add', 'GOOD1', '--reward', 'skin:frostline', '--from', '2027-02-02', '--to', '2027-02-01'], ['add', 'GOOD1', '--reward', 'skin:frostline', '--event', 'x'], ['off', 'GOOD1', '--force']]) assert.ok(planOf(args).error, args.join(' '));
  assert.ok(commandArgs('SELECT 1').includes('--remote') && commandArgs('SELECT 1', true).includes('--local'));
  assert.match(lineOf({ code: 'A1B2', active: 1, event: 'frostline', reward: '["skin:frostline"]', claims: 3 }), /A1B2 {2}on {2}while frostline runs {2}skin:frostline {2}3 redeemed/);
});
