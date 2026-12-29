import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';

installFakeDom();
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { COPY } = await import('../js/ui/copy.js');
const { createInspector } = await import('../js/ui/inspector.js');
const { ARCOLOGY_BASIC } = await import('../js/config.js');
const { attachFx } = await import('../js/core/fx.js');
const { computeEffects } = await import('../js/core/perkeffects.js');

const basic = (id, pieceId, x, y, z) => {
  const entry = ARCOLOGY_BASIC.find((row) => row.id === pieceId);
  return { id, family: entry.family, fp: entry.fp, h: entry.h, seed: entry.seed, x, y, z, rot: 0, mask: 15, roof: false };
};
// Two towers two floors tall, one cell apart, an arch between them on floor 2
const TOWERS = [basic(1, 'home', 0, 0, 0), basic(2, 'home', 0, 0, 1), basic(3, 'home', 2, 0, 0), basic(4, 'home', 2, 0, 1)];
const ARCH = basic(5, 'arch1', 1, 0, 1);

// Inspector body for one selected module; arcology false is the puzzle layout
function inspect(given, chosen, { arcology = true, play = true, flows = null, residents = [] } = {}) {
  const modules = arcology ? attachFx(given.map((instance) => ({ ...instance })), computeEffects({ modules: given, arcology: true })) : given;
  const selected = modules.find((instance) => instance.id === chosen.id);
  const body = document.createElement('div');
  const state = { structure: { modules, seed: 's' }, play, arcology, bricks: arcology ? 4 : null, printOf: () => null, socketsOf: () => null, occupantsOf: () => residents, flows, rentAt: () => 7 };
  createInspector(body, 'test.inspector', { fresh: () => true }).render(state, selected);
  return body;
}
// Water and power reports of one module
const flowsOf = (id, water, power = null) => ({ services: { water: { consumers: { [id]: water } }, power: { consumers: power ? { [id]: power } : {} } } });
const chips = (body) => body.querySelectorAll('.stat-chips .chip').map((chip) => chip.textContent);
const needsShown = (body) => body.querySelectorAll('.need-line').map((line) => [line.querySelector('.need-label').textContent, line.querySelector('.need-amount').textContent, line.querySelector('.need-amount').classList.contains('need-full')]);
const sections = (body) => body.querySelectorAll('.inspector-section-title').map((title) => title.textContent);
const bridgeRow = (body) => {
  const line = body.querySelector('.bridge-line');
  if (!line) return null;
  // Run T6C: what a bridge is shows always; the reason sits on its own line, green when it counts, red when not
  const why = line.querySelector('.bridge-why');
  return { label: line.querySelector('dt').textContent, value: line.querySelector('dd').textContent, more: line.querySelector('.bridge-about').textContent, why: why ? why.textContent : null, good: why ? why.classList.contains('is-bridge') : null };
};
const tops = (body) => body.querySelector('.inspector-head').querySelectorAll('dt').map((term) => term.textContent);

test('Run T6A: an arch shows one bridge row, Yes, with what a bridge is on hover or tap, and nothing else', () => {
  const body = inspect([...TOWERS, ARCH], ARCH);
  assert.deepEqual(bridgeRow(body), { label: COPY.bridgeRow, value: COPY.yes, more: COPY.bridgeAbout, why: COPY.bridgeWorks, good: true });
  assert.equal(COPY.bridgeAbout, "An arch counts as a bridge when it's the only link between two buildings and nothing with walls is built on top. Open pieces like planters or a market are fine.");
  assert.deepEqual(sections(body), [], 'no Needs, Receiving or Residents');
  assert.deepEqual(tops(body), [COPY.bridgeRow], 'only the bridge row under the name');
  assert.ok(body.querySelector('details.drawer'), 'Advanced stays');
});

test('Run T6A: a No arch gives its reason after what a bridge is', () => {
  const built = bridgeRow(inspect([...TOWERS, ARCH, basic(6, 'home', 1, 0, 2)], ARCH));
  assert.equal(built.value, COPY.no);
  assert.equal(built.more, COPY.bridgeAbout);
  assert.deepEqual([built.why, built.good], ['A home is built on top.', false]);
  const linked = bridgeRow(inspect([...TOWERS, ARCH, basic(7, 'slab', 1, 0, 0)], ARCH));
  assert.equal(linked.value, COPY.no);
  assert.deepEqual([linked.more, linked.why, linked.good], [COPY.bridgeAbout, COPY.bridgeReasons.linked, false]);
  const loose = bridgeRow(inspect([TOWERS[0], TOWERS[1], ARCH], ARCH));
  assert.deepEqual([loose.more, loose.why, loose.good], [COPY.bridgeAbout, COPY.bridgeReasons['one-side'], false]);
});

test('Run T6A: a bridge piece always counts; other pieces have no bridge row', () => {
  const walkway = basic(8, 'bridge1', 1, 0, 2);
  assert.equal(bridgeRow(inspect([...TOWERS, walkway], walkway)).value, COPY.yes);
  assert.equal(bridgeRow(inspect(TOWERS, TOWERS[0])), null);
});

test('Run T6A: slabs, stairs and decor show only name, floor and cost; a home shows its needs and how many it houses', () => {
  for (const pieceId of ['slab', 'stair', 'fins', 'panel', 'brise']) {
    const piece = basic(9, pieceId, 4, 4, 0);
    const body = inspect([piece], piece);
    assert.deepEqual(sections(body), [], pieceId);
    assert.deepEqual(tops(body), [], `${pieceId}: no rows under the name`);
    assert.ok(body.querySelector('.inspector-sub').textContent.includes('4'), `${pieceId}: the cost line`);
  }
  const home = inspect(TOWERS, TOWERS[0], { flows: flowsOf(1, { demand: 0.75, received: 0.75, status: 'full' }, { demand: 1, received: 0.5, status: 'partial' }) });
  assert.deepEqual(sections(home), [COPY.needs]);
  assert.deepEqual(needsShown(home), [['Water', '0.75 / 0.75', true], ['Power', '0.5 / 1', false]]);
  assert.deepEqual(chips(home), ['Houses 0/2'], 'the residents count is a chip');
});

test('Run T6A: a planter shows needs but no residents; a supply piece needs nothing and shows its output as chips', () => {
  const farm = basic(10, 'farm', 4, 4, 0);
  const planter = inspect([farm], farm, { flows: flowsOf(10, { demand: 1, received: 0, status: 'dry' }) });
  assert.deepEqual(sections(planter), [COPY.needs]);
  assert.deepEqual(needsShown(planter), [['Water', '0 / 1', false]], 'only what it needs');
  assert.ok(!chips(planter).some((text) => text.startsWith('Houses')));
  for (const pieceId of ['scrapwater', 'cistern', 'water', 'scrapsolar', 'solararray', 'power']) {
    const source = basic(11, pieceId, 4, 4, 0);
    const body = inspect([source], source, { flows: { services: { water: { consumers: {} }, power: { consumers: {} } } } });
    assert.deepEqual(sections(body), [], pieceId);
    assert.ok(body.querySelectorAll('.amenity-effect').some((line) => line.textContent === COPY.needsNothing), `${pieceId}: needs nothing`);
    // The water main's output is read from the solved network, checked in the live page
    if (pieceId === 'water') continue;
    assert.ok(chips(body).some((text) => /^(Makes|Gives) /.test(text)), `${pieceId}: ${chips(body)}`);
    assert.equal(body.querySelector('.need-line'), null, `${pieceId}: no empty need rows`);
  }
});

test('Run T6A: puzzles have no bridge row', () => {
  const slab = basic(12, 'slab', 4, 4, 0);
  assert.deepEqual(sections(inspect([slab], slab, { arcology: false })), []);
  assert.equal(bridgeRow(inspect([...TOWERS, ARCH], ARCH, { arcology: false })), null);
});

test('Run T6A: the Sandbox inspector shows the bridge row too', () => {
  const body = inspect([...TOWERS, ARCH], ARCH, { arcology: false, play: false });
  assert.equal(bridgeRow(body).value, COPY.yes);
});

test('milk and cookies say what they are, cost and bring in the puzzle inspector', () => {
  for (const [fv, family] of [['milk', 'foodstall'], ['cookies', 'barber']]) {
    const piece = { id: 1000, family, fp: '1x1', h: 1, seed: 1, x: 0, y: 0, z: 0, rot: 0, mask: 15, roof: false, fv };
    assert.match(inspect([piece], piece, { arcology: false }).querySelector('.inspector-about').textContent, /4 points/);
  }
  assert.equal(inspect(TOWERS, TOWERS[0], { arcology: false }).querySelector('.inspector-about'), null);
});

test('facts are one line, and a home shows its rent and who lives there as chips, with a plain count in puzzles', () => {
  const lived = inspect(TOWERS, TOWERS[0], { residents: ['Ada'] });
  assert.equal(lived.querySelector('.inspector-sub').textContent, 'Floor 1 · 1×1×1 · Costs 4 Bricks');
  assert.deepEqual(chips(lived), ['+7 Bricks', 'Houses 1/2']);
  const puzzle = inspect(TOWERS, TOWERS[0], { arcology: false });
  assert.equal(puzzle.querySelector('.inspector-sub').textContent, 'Floor 1 · 1×1×1');
  assert.deepEqual(chips(puzzle), ['Houses 2']);
});
