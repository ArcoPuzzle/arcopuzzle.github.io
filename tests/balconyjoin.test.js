import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL_MM, PIECE_TRAITS } from '../js/config.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { variantKey } from '../js/core/grid.js';
import { createBuild } from '../js/core/build.js';
import { fitModules, meshKey } from '../js/core/amenityfit.js';
import { ownedGroups, skinVariant } from '../js/core/arcology.js';
import { pieceVariant } from '../js/core/owned.js';
import { hasBarbecue, rollTraits } from '../js/core/piecetraits.js';
import { balconyPlan } from '../js/core/balconyplan.js';
import { balconyLook } from '../js/core/balconydecor.js';
import { cardVariant, pieceLit } from '../js/core/piecefacts.js';
import { buildRecipe } from '../js/core/recipes.js';
import { getSolids } from './helpers.js';

// Balconies join, keep their furniture, and a few carry a barbecue with its trait
const block = (id, x, y, h = 1) => ({ ...normalizeVariant({ family: 'housing', fp: '2x2', h, seed: 5, mask: 15 }), id, x, y, z: 0, rot: 0 });
const balcony = (id, fp, [x, y, z, rot = 0], seed = 3) => ({ ...pieceVariant({ family: 'balcony', fp, seed }), id, x, y, z, rot });
const inside = ([x0, y0, x1, y1], x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const covers = (rects, x, y) => rects.some((rect) => inside(rect, x, y));
const EDGE = 0.2; // just inside a cell edge
const HALF = CELL_MM / 2;
const [NEAR, FAR] = [3.8, CELL_MM - 3.8]; // middle of the railings

// Drawn-only groups come from the furniture
const decorOf = (instance) => buildRecipe(instance, undefined, { dress: true }).ops.filter((op) => !['concrete', 'concreteStub'].includes(op.group) || op.shape.kind !== 'box');

test('two balconies side by side share one floor with no railing between', () => {
  const list = [block(1, 0, 0), balcony(2, '1x1', [0, 0, 1]), balcony(3, '1x1', [1, 0, 1])];
  const [, left, right] = fitModules(list);
  const [one, two] = [balconyPlan(left), balconyPlan(right)];
  assert.ok(covers(one.floors, CELL_MM - EDGE, HALF) && covers(two.floors, EDGE, HALF), 'floors reach the edge');
  assert.ok(!covers(one.rails, FAR, HALF) && !covers(two.rails, NEAR, HALF), 'open between them');
  assert.ok(covers(one.rails, NEAR, HALF) && covers(two.rails, FAR, HALF), 'railed at the ends');
  assert.ok(covers(one.rails, CELL_MM - EDGE, NEAR) && covers(two.rails, EDGE, NEAR), 'the front railing runs on');
});

test('balconies join at every turn, and leave no hole where four meet', () => {
  for (let rot = 0; rot < 4; rot++) {
    const list = [block(1, 0, 0), ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], index) => balcony(index + 2, '1x1', [x, y, 1, (rot + index) & 3]))];
    for (const fitted of fitModules(list).slice(1)) {
      const { floors } = balconyPlan(fitted);
      const corners = [[EDGE, EDGE], [CELL_MM - EDGE, EDGE], [CELL_MM - EDGE, CELL_MM - EDGE], [EDGE, CELL_MM - EDGE]].filter(([x, y]) => covers(floors, x, y));
      assert.equal(corners.length, 1, 'one corner filled, at the middle');
    }
  }
});

test('an inside corner keeps its railing where the fourth cell is empty', () => {
  const [, corner] = fitModules([block(1, 0, 0), balcony(2, '1x1', [0, 0, 1]), balcony(3, '1x1', [1, 0, 1]), balcony(4, '1x1', [0, 1, 1])]);
  const plan = balconyPlan(corner);
  assert.ok(!covers(plan.floors, CELL_MM - EDGE, CELL_MM - EDGE));
  assert.ok(covers(plan.rails, CELL_MM - EDGE, FAR) && covers(plan.rails, FAR, CELL_MM - EDGE));
});

test('along a wall the floor is whole from balcony to balcony', () => {
  const list = [block(1, 0, 0, 3), block(5, 2, 0, 3), balcony(2, '1x2', [0, -1, 1]), balcony(3, '1x2', [2, -1, 1])];
  const fitted = fitModules(list);
  assert.ok(covers(balconyPlan(fitted[2]).floors, 2 * CELL_MM - EDGE, CELL_MM - EDGE));
  assert.ok(covers(balconyPlan(fitted[3]).floors, EDGE, CELL_MM - EDGE));
});

test('balconies on different levels stay apart', () => {
  const list = [block(1, 0, 0, 4), balcony(2, '1x1', [0, -1, 1]), balcony(3, '1x1', [1, -1, 2])];
  assert.ok(!covers(balconyPlan(fitModules(list)[1]).floors, CELL_MM - EDGE, HALF));
});

test('joining changes no furniture, and pieces never overlap', async () => {
  const solids = await getSolids();
  for (let seed = 0; seed < 12; seed++) {
    const alone = balcony(2, '1x1', [0, 0, 1], seed);
    const joined = fitModules([block(1, 0, 0), alone, balcony(3, '1x1', [1, 0, 1], seed)])[1];
    assert.notEqual(meshKey(joined), meshKey(alone));
    assert.deepEqual(decorOf(joined), decorOf(alone), `seed ${seed}`);
    const { decor } = buildRecipe(joined, undefined, { dress: true }).anchors;
    assert.ok(decor.some(({ kind }) => ['bistro', 'wooden', 'bench'].includes(kind)), 'somewhere to sit');
    for (const [index, { rect }] of decor.entries()) {
      for (const other of decor.slice(index + 1)) assert.ok(rect[2] <= other.rect[0] || other.rect[2] <= rect[0] || rect[3] <= other.rect[1] || other.rect[3] <= rect[1]);
    }
    if (seed > 1) continue;
    const printed = (shape) => [...solids.buildVariant(shape, { render: false, edges: false }).solid.positions];
    assert.deepEqual(printed(joined), printed({ ...joined, df: undefined }), 'furniture is never printed');
  }
});

test('furniture is one size on small and large balconies', () => {
  for (let seed = 0; seed < 20; seed++) {
    const sizes = ['1x1', '1x2'].map((fp) => {
      const { decor } = buildRecipe(balcony(2, fp, [0, 0, 1], seed), undefined, { dress: true }).anchors;
      return Object.fromEntries(decor.filter(({ kind }) => ['planter', 'post', 'bench'].includes(kind)).map(({ kind, rect }) => [kind, [rect[2] - rect[0], rect[3] - rect[1]].map((side) => side.toFixed(3)).join()]));
    });
    for (const kind of Object.keys(sizes[0])) assert.equal(sizes[1][kind], sizes[0][kind], kind);
  }
});

test('an owned balcony keeps its furniture when placed, and under a design', () => {
  const plain = pieceVariant({ family: 'balcony', fp: '1x2', seed: 3, id: 15 });
  const build = createBuild([block(1, 0, 0)]);
  assert.equal(build.place({ ...plain, x: 0, y: 0, z: 1, rot: 0 }).ok, true);
  const placed = build.modules.at(-1);
  assert.deepEqual([placed.df, placed.gr], [1, 1]);
  const worn = skinVariant(plain, { family: 'balcony', fp: '1x2', h: 1, seed: 9, mask: 15 });
  assert.deepEqual([worn.df, worn.gr, worn.sk], [1, 1, 9]);
  assert.equal(variantKey(plain), variantKey(normalizeVariant({ ...plain, df: undefined, gr: undefined })), 'the key stays plain');
});

test('a barbecue and the Cookout trait always come together, and rarely', () => {
  let count = 0;
  for (let id = 1; id <= 4000; id++) {
    const piece = { family: 'balcony', fp: '1x2', seed: 3, id, rarity: 'common' };
    const has = rollTraits(piece).includes('cookout');
    assert.equal(!!pieceVariant(piece).gr, has);
    const [group] = ownedGroups([piece]);
    assert.equal(!!group.variant.gr, group.traits.includes('cookout'));
    assert.ok(!rollTraits({ ...piece, family: 'terrace' }).includes('cookout'));
    if (has) count += 1;
    if (id < PIECE_TRAITS.cookout.fromId) assert.ok(!has, 'older pieces keep their traits');
  }
  assert.ok(count > 160 && count < 320, `${count} of 4000`);
  assert.ok(hasBarbecue({ family: 'balcony', id: 15 }));
});

test('copies show the barbecue of their oldest', () => {
  const piece = (id) => ({ family: 'balcony', fp: '1x2', seed: 3, id, rarity: 'common' });
  assert.equal(ownedGroups([piece(15), piece(17)])[0].variant.gr, 1);
  assert.equal(ownedGroups([piece(15), piece(14)])[0].variant.gr, undefined);
});

test('the vine frame spans the whole balcony, and nothing stands in its posts or touches its leaves', () => {
  for (let seed = 0; seed < 300; seed++) {
    if (balconyLook(seed) === 0) continue;
    for (const [fp, cells] of [['1x1', 1], ['1x2', 2]]) {
      const { anchors, ops } = buildRecipe(balcony(2, fp, [0, 0, 1], seed), undefined, { dress: true });
      const posts = anchors.decor.filter(({ kind }) => kind === 'post').map(({ rect }) => rect);
      assert.equal(posts.length, 4);
      assert.ok(Math.min(...posts.map((rect) => rect[0])) < 5 && Math.max(...posts.map((rect) => rect[2])) > cells * CELL_MM - 5, 'end to end');
      for (const [index, { rect }] of anchors.decor.entries()) for (const other of anchors.decor.slice(index + 1)) {
        assert.ok(rect[2] <= other.rect[0] + 1e-6 || other.rect[2] <= rect[0] + 1e-6 || rect[3] <= other.rect[1] + 1e-6 || other.rect[3] <= rect[1] + 1e-6, `seed ${seed} ${fp}`);
      }
      const boxes = ops.filter((op) => op.shape.kind === 'box');
      const timber = boxes.filter((op) => ['woodStub', 'timberStub'].includes(op.group) && op.shape.max[2] > 20);
      const leaves = boxes.filter((op) => ['leafGreen', 'mossDeep', 'mossYellow'].includes(op.group));
      for (const leaf of leaves) for (const beam of timber) assert.ok([0, 1, 2].some((axis) => leaf.shape.max[axis] <= beam.shape.min[axis] || beam.shape.max[axis] <= leaf.shape.min[axis]), 'leaves clear of the timber');
    }
  }
});

test('a card draws the balcony as it is placed, with its lamp; only the lamp differs', () => {
  const lit = Array.from({ length: 400 }, (unused, id) => ({ family: 'balcony', fp: '1x2', seed: id, id, rarity: 'common' })).filter(pieceLit);
  assert.ok(lit.length > 5);
  const kinds = new Set();
  for (const piece of lit) {
    const [card, placed] = [cardVariant(piece), pieceVariant(piece)].map((variant) => buildRecipe(variant, undefined, { dress: true }).ops);
    assert.deepEqual(card.slice(0, placed.length), placed);
    assert.ok(card.slice(placed.length).some((op) => op.group === 'glow'), 'a bulb');
    assert.notEqual(meshKey(cardVariant(piece)), meshKey(pieceVariant(piece)));
    kinds.add(card.length - placed.length);
  }
  assert.equal(kinds.size, 2, 'hanging and standing lamps');
  assert.equal(normalizeVariant(cardVariant(lit[0])).lt, undefined, 'a placed piece never carries it');
});
