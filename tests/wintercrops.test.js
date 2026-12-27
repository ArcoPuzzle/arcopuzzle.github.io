import test from 'node:test';
import assert from 'node:assert/strict';
import { PIECE_ID_BASE, CROP_ROWS, WINTER_CROP_ROWS, FESTIVE_SEED_CHANCE } from '../js/config.js';
import { basicById, coreInstance, planEffects } from '../js/core/arcology.js';
import { createBuild } from '../js/core/build.js';
import { plotFacts, neighboursOf, matchAt } from '../js/core/breeding.js';
import { CROPS, CROP_IDS, WINTER_CROP_IDS, WINTER_SEED_IDS, ALL_CROP_IDS, isWinterCrop, knownCrops } from '../js/core/crops.js';
import { festiveVariant } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { festiveDelivery } from '../js/core/festivedaily.js';
import { makeRng } from '../js/core/rng.js';
import { cropsView, gardenCheck } from '../server/src/farming.js';
import { createFarm } from '../js/ui/farm.js';

const DAY = 86400000;
const NOW = 1_800_000_000_000;
const CORE = [-4, -4];
const grown = (crop) => ({ c: crop, t: NOW - 10 * DAY });
const grownBy = (slot) => slot.t <= NOW - DAY;

function onePlot() {
  const core = coreInstance(CORE);
  const build = createBuild([core], { cap: Infinity });
  build.setRules({ locked: new Set([core.id]), keepMasks: true, idBase: PIECE_ID_BASE, cutLines: true, arcology: true });
  const ghost = build.ghostCell(basicById('plot').variant, 2, 2, 0);
  assert.ok(ghost.ok && build.place(ghost.instance).ok);
  const plot = build.modules.at(-1);
  plot.pid = 1;
  return { modules: build.modules, plot };
}
const festiveAt = (fv, id, x, y) => ({ ...normalizeVariant(festiveVariant(fv, id)), id, x, y, z: 0, rot: 0 });

test('the winter tree is its own: 11 crops, never crossing with the main tree, the main tree unchanged', () => {
  assert.equal(WINTER_CROP_IDS.length, 11);
  assert.deepEqual(CROP_IDS, CROP_ROWS.map(([id]) => id), 'the main tree list is as it was');
  assert.deepEqual(ALL_CROP_IDS, [...CROP_IDS, ...WINTER_CROP_IDS]);
  assert.deepEqual(WINTER_SEED_IDS, ['holly', 'peppermint', 'snowdrop', 'wintercabbage']);
  for (const id of WINTER_CROP_IDS) {
    assert.ok(isWinterCrop(id) && CROPS[id].form && CROPS[id].leaf !== undefined, `${id} has a look`);
    assert.ok(['soil', 'water', 'both'].includes(CROPS[id].grows), `${id} has a tag`);
    const recipe = CROPS[id].recipe;
    if (recipe) for (const parent of Object.keys(recipe.near)) assert.ok(isWinterCrop(parent), `${id} crosses only from winter crops`);
  }
  for (const id of CROP_IDS) {
    assert.ok(!isWinterCrop(id));
    const recipe = CROPS[id].recipe;
    if (recipe) for (const parent of Object.keys(recipe.near)) assert.ok(!isWinterCrop(parent), `${id} never needs a winter crop`);
  }
  assert.equal(CROPS.cranberry.grows, 'water');
  for (const [id, , , , , , , recipe] of WINTER_CROP_ROWS) if (recipe) assert.ok(recipe.warm || recipe.lights || recipe.snow, `${id} asks for warmth, lights or snow`);
});

test('winter crosses need their conditions: warmth, string lights, snow', () => {
  const { modules, plot } = onePlot();
  const slots = Array(9).fill(null);
  const slotAt = (pid, index) => (pid === 1 ? slots[index] : null);
  const facts = () => plotFacts(modules);
  const around = neighboursOf(facts(), facts()[0], 4);
  slots[around[0].index] = grown('holly');
  slots[around[1].index] = grown('holly');
  slots[around[2].index] = grown('snowdrop');
  assert.equal(matchAt(facts(), facts()[0], 4, slotAt, grownBy), null, 'poinsettia needs warmth');
  modules.push(festiveAt('hearth', PIECE_ID_BASE + 50, plot.x + 1, plot.y + 1));
  assert.ok(facts()[0].warm);
  assert.equal(matchAt(facts(), facts()[0], 4, slotAt, grownBy).crop, 'poinsettia');
  modules.pop();
  slots[around[0].index] = grown('holly');
  slots[around[1].index] = grown('peppermint');
  slots[around[2].index] = null;
  assert.equal(matchAt(facts(), facts()[0], 4, slotAt, grownBy), null, 'mistletoe needs string lights');
  modules.push(festiveAt('stringlights', PIECE_ID_BASE + 51, plot.x + 2, plot.y));
  assert.ok(facts()[0].lights && !facts()[0].snow);
  assert.equal(matchAt(facts(), facts()[0], 4, slotAt, grownBy).crop, 'mistletoe');
  modules.push(festiveAt('snowfence', PIECE_ID_BASE + 52, plot.x, plot.y + 2));
  assert.ok(facts()[0].snow);
  slots[around[1].index] = grown('wheat');
  assert.equal(matchAt(facts(), facts()[0], 4, slotAt, grownBy), null, 'holly and wheat cross into nothing');
});

test('the browser farm tick counts warmth, string lights and snow from the whole plan, like the Worker', () => {
  const { modules, plot } = onePlot();
  const probe = createFarm();
  probe.load(modules, [{ pid: 1, plot: [] }]);
  const around = neighboursOf(plotFacts(modules), plotFacts(modules)[0], 4);
  const long = Date.now() - 10 * DAY;
  const slots = Array(9).fill(null);
  slots[around[0].index] = { c: 'holly', t: long };
  slots[around[1].index] = { c: 'holly', t: long };
  slots[around[2].index] = { c: 'snowdrop', t: long };
  const tickWith = (extra) => {
    const farm = createFarm();
    const all = [...modules, ...extra];
    farm.load(all, [{ pid: 1, plot: slots }]);
    farm.tick(all, null);
    return farm.gardens.get(1).plot[4];
  };
  assert.equal(tickWith([]), null, 'no warmth, no poinsettia');
  const warm = tickWith([festiveAt('hearth', PIECE_ID_BASE + 50, plot.x + 1, plot.y + 1)]);
  assert.equal(warm && warm.c, 'poinsettia', 'a hearth beside the plot warms the cross');
  assert.equal(warm.q, 1);
});

test('seed packets: some festive Deliveries bring a common winter seed; a found winter seed is plantable and unlocks no plot', () => {
  let packets = 0;
  const runs = 400;
  for (let seed = 1; seed <= runs; seed++) {
    const contents = festiveDelivery(makeRng(seed));
    if (contents.winterSeed) {
      packets += 1;
      assert.ok(WINTER_SEED_IDS.includes(contents.winterSeed));
    }
  }
  assert.ok(Math.abs(packets / runs - FESTIVE_SEED_CHANCE) < 0.1, `${packets} of ${runs}`);
  assert.ok(knownCrops(['holly']).includes('holly'));
  const rows = WINTER_CROP_IDS.map((crop) => ({ crop, found_at: NOW, tries: 0, last_try: null }));
  assert.equal(cropsView(rows).found.length, WINTER_CROP_IDS.length);
  const plan = { core: CORE, residents: {}, pieces: [{ key: basicById('hydro').key, cell: [2, 2, 0], rot: 0, pid: 1 }] };
  assert.ok(gardenCheck(plan, rows).includes('plot-locked'), 'winter finds never unlock a hydroponic');
});

test('winter crops carry the Frost Line tag: offer luck only while the event is live', () => {
  const plan = { core: CORE, residents: { a: PIECE_ID_BASE }, pieces: [{ key: basicById('home').key, cell: [0, 0, 0], rot: 0 }, { key: basicById('plot').key, cell: [2, 2, 0], rot: 0, pid: 1, plot: [grown('holly'), grown('snowdrop'), null, null, null, null, null, null, null] }] };
  const residents = { a: { rarity: 'common', status: 'arcology', perks: null, wants: [], hates: [] } };
  const live = planEffects(plan, [], residents, {}, { frost: true });
  const off = planEffects(plan, [], residents, {}, { frost: false });
  assert.ok(live.luck.offer > off.luck.offer, 'two winter crops add offer luck while live');
  assert.equal(planEffects({ ...plan, pieces: [plan.pieces[0]] }, [], residents, {}, { frost: true }).luck.offer, off.luck.offer, 'no winter crops, no tag luck');
});
