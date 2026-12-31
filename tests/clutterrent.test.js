import test from 'node:test';
import assert from 'node:assert/strict';
import { CABLE_CLUTTER_RENT, CABLE_CLUTTER_CELLS, PIECE_ID_BASE, CELL_MM } from '../js/config.js';
import { basicById, capacityOf, rentOf, residentFacts, cleanFacts, tidyHome, planProblems } from '../js/core/arcology.js';
import { rollResident } from '../js/core/residents.js';
import { traitFocus } from '../js/core/focus.js';
import { traitDetail, setCategoryStandIn } from '../js/ui/residentview.js';
import { tidiedOf } from '../server/src/arcology.js';

const evaluation = (hate) => ({ home: 1, needs: [{ met: true }, { met: true }], wants: [], hates: hate ? [hate] : [], happy: true, dream: null });
const clear = { id: 'cables', met: false, triggered: false };

test('Cable clutter kept clear pays 2 Bricks more; triggered, waved away or not hated pays nothing', () => {
  assert.equal(CABLE_CLUTTER_RENT, 2);
  assert.equal(rentOf('rare', { tidy: true }) - rentOf('rare'), 2);
  assert.equal(tidyHome(evaluation(clear)), true);
  assert.equal(tidyHome(evaluation({ ...clear, triggered: true })), false);
  assert.equal(tidyHome(evaluation({ ...clear, ignored: true })), false);
  assert.equal(tidyHome(evaluation({ id: 'noise', met: false, triggered: false })), false);
  assert.equal(tidyHome({ ...evaluation(clear), home: null }), false);
});

test('a filing carries it, and the server pays it only to a served resident who hates Cable clutter', () => {
  const facts = residentFacts(evaluation(clear), 5);
  assert.equal(cleanFacts(facts).tidy, true);
  assert.equal(residentFacts(evaluation(null), 5).tidy, undefined);
  assert.equal(cleanFacts({ ...facts, tidy: 'yes' }), null);
  const rows = [{ id: 1, data: JSON.stringify({ hates: [{ id: 'cables' }] }) }, { id: 2, data: JSON.stringify({ hates: [{ id: 'noise' }] }) }];
  assert.deepEqual([...tidiedOf({ o1: { tidy: true }, o2: { tidy: true } }, rows)], ['o1']);
  assert.equal(tidiedOf({ o1: {} }, rows).size, 0);
  const plan = { pieces: [{ key: basicById('home').key, cell: [3, 0, 0], rot: 0 }], residents: { o1: PIECE_ID_BASE }, wires: { connections: [], cuts: [] }, skins: {}, core: [0, 0] };
  const residents = { o1: { rarity: 'rare', status: 'arcology', perks: null } };
  const total = (served) => planProblems(plan, { groups: [], residents, served: new Set(served), tidied: new Set(['o1']) }).capacity.total;
  assert.equal(total(['o1']) - capacityOf(['rare']).total, 2);
  assert.equal(total([]), capacityOf([]).total);
});

test('Cable clutter is rolled about half as often as another hate', () => {
  const counts = {};
  for (let seed = 1; seed <= 12000; seed++) for (const hate of rollResident(seed, 'r1', { amenities: ['library'], others: ['r2'] }).hates) counts[hate.id] = (counts[hate.id] || 0) + 1;
  const share = counts.cables / counts.view;
  assert.ok(share > 0.4 && share < 0.6, `share ${share}`);
});

test('hovering Cable clutter boxes its reach round the home, by the puzzle\'s own reach', () => {
  const home = { id: 1, family: 'housing', fp: '1x1', h: 1, x: 0, y: 0, z: 0, rot: 0 };
  const width = (more) => { const [shape] = traitFocus('hate', { id: 'cables' }, { modules: [home], home, homeOf: () => null, analysis: {}, ...more }).shapes; return (shape.max[0] - shape.min[0]) / CELL_MM; };
  assert.equal(width({}), 1 + 2 * CABLE_CLUTTER_CELLS);
  assert.equal(width({ cableCells: 2 }), 5);
  assert.equal(width({ cableCells: 0 }), 1);
});

test('the hate names its rent in the Arcology only', () => {
  assert.doesNotMatch(traitDetail('hate', { id: 'cables' }), /rent/);
  setCategoryStandIn(true);
  assert.match(traitDetail('hate', { id: 'cables' }), /pay 2 Bricks more rent\.$/);
  setCategoryStandIn(false);
});
