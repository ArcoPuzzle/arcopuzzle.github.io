import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCOLOGY_WATER_SUPPLY, ARCOLOGY_POWER_SUPPLY, ARCOLOGY_SCRAPPY_SUPPLY, ARCOLOGY_MID_SUPPLY, ARCOLOGY_HIGH_SUPPLY, PIECE_ID_BASE, GRAVITY_HEAD, WATER_SOURCES, SOLAR_FLOOR_SUPPLY, TURBINE_FLOOR_SUPPLY } from '../js/config.js';
import { basicById } from '../js/core/arcology.js';
import { powerRole, floorSupply } from '../js/core/power.js';
import { arcologyHeightShare, gravityHead, attachFx } from '../js/core/fx.js';
import { serviceBase } from '../js/core/wiring.js';
import { planServices } from '../js/core/services.js';
import { computeEffects } from '../js/core/perkeffects.js';
import { portCard } from '../js/core/portcard.js';
import { rolesOf } from '../js/core/water.js';
import { headAt } from '../js/core/drawn.js';
import { statEntries } from '../js/ui/statchips.js';

const arc = { supply: { water: ARCOLOGY_WATER_SUPPLY, power: ARCOLOGY_POWER_SUPPLY }, slot: { water: 1, power: 1 } };
const at = (variant, z, ruled = true) => ({ ...variant, id: PIECE_ID_BASE, x: 0, y: 0, z, rot: 0, ...(ruled ? { fx: { arc, power: 0, budget: 0 } } : {}) });
const owned = (family) => ({ family, fp: '1x1', h: 1, seed: 7, mask: 15, roof: false });
const quarterDown = (value) => Math.floor(value * 4 + 1e-9) / 4;

// Ken, Run T6B: +10% of the piece's own output per floor above the plinth, at most +50%, Arcology only
test('Arcology height bonus: a share of each solar and wind source\'s own output, capped at +50%', () => {
  const sources = [[basicById('scrapsolar').variant, ARCOLOGY_SCRAPPY_SUPPLY], [basicById('solararray').variant, ARCOLOGY_MID_SUPPLY], [owned('solar'), ARCOLOGY_POWER_SUPPLY.solar], [owned('turbine'), ARCOLOGY_POWER_SUPPLY.turbine]];
  for (const [variant, base] of sources) {
    for (let z = 0; z <= 8; z++) {
      const share = Math.min(0.5, 0.1 * z);
      assert.ok(Math.abs(arcologyHeightShare(at(variant, z)) - share) < 1e-9);
      assert.equal(powerRole(at(variant, z)).supply, quarterDown(base * (1 + share)), `${variant.family} ${base} on floor ${z + 1}`);
    }
  }
  assert.equal(powerRole(at(basicById('solararray').variant, 5)).supply, 4.5);
  assert.equal(powerRole(at(basicById('scrapsolar').variant, 5)).supply, 1.5);
  assert.ok(powerRole(at(basicById('solararray').variant, 3)).supply - ARCOLOGY_MID_SUPPLY > powerRole(at(basicById('scrapsolar').variant, 3)).supply - ARCOLOGY_SCRAPPY_SUPPLY, 'a higher tier gains more from the same height');
  assert.equal(powerRole(at(basicById('power').variant, 4)).supply, ARCOLOGY_HIGH_SUPPLY, 'the generator room has no height bonus');
});

test('puzzles keep the floor tables: solar and turbines outside the Arcology are unchanged', () => {
  for (let z = 0; z <= 8; z++) {
    assert.equal(powerRole(at(owned('solar'), z, false)).supply, floorSupply(SOLAR_FLOOR_SUPPLY, z + 1));
    assert.equal(powerRole(at(owned('turbine'), z, false)).supply, floorSupply(TURBINE_FLOOR_SUPPLY, z + 1));
  }
  assert.equal(powerRole(at(owned('solar'), 5, false)).supply, 1.5);
  assert.equal(powerRole(at(owned('turbine'), 2, false)).supply, 2);
});

// Ken, Dec 31: rain catchers gain water and head the way a solar array gains power, Arcology only
const wet = (variant, z) => ({ ...at(variant, z), fx: { arc, power: 0, budget: 0, head: 0, supply: 0, boost: 0, spring: 0, rain: 0, bends: { power: 0, water: 0 }, heads: {} } });
const rainOf = (piece) => rolesOf(piece, null).find((role) => role.kind === 'source');

test('Arcology rain catchers gain 10% water and head per floor, capped at +50%', () => {
  const sources = [[basicById('scrapwater').variant, ARCOLOGY_SCRAPPY_SUPPLY, 3], [basicById('cistern').variant, ARCOLOGY_MID_SUPPLY, 4], [owned('raincatcher'), ARCOLOGY_WATER_SUPPLY.rain, 4]];
  for (const [variant, base, head] of sources) {
    for (let z = 0; z <= 8; z++) {
      const share = Math.min(0.5, 0.1 * z);
      const piece = wet(variant, z);
      assert.equal(rainOf(piece).supply, quarterDown(base * (1 + share)), `water ${base} on floor ${z + 1}`);
      assert.equal(rainOf(piece).still, quarterDown(head * (1 + share)), `head ${head} on floor ${z + 1}`);
      assert.equal(headAt([piece], [], { module: piece.id }).head, gravityHead(piece), 'drawn pipes get the same head');
    }
  }
  assert.equal(rainOf(wet(basicById('cistern').variant, 5)).supply, powerRole(at(basicById('solararray').variant, 5)).supply, 'the same as a solar array');
  assert.equal(gravityHead(wet(basicById('water').variant, 5)), 5, 'the water main has no height bonus');
});

test('the inspector shows a cistern\'s height bonus and raised head', () => {
  const texts = statEntries(wet(basicById('cistern').variant, 5), { units: String, arcology: true }).map((entry) => entry.text);
  assert.ok(texts.some((text) => text.includes('+50%')), texts.join(' | '));
  assert.ok(texts.some((text) => text.includes('head 6')), texts.join(' | '));
});

test('puzzle rain catchers make the same water and head on every floor', () => {
  for (let z = 0; z <= 8; z++) {
    assert.equal(rainOf(at(owned('raincatcher'), z, false)).supply, WATER_SOURCES.rain[0]);
    assert.equal(gravityHead(at(owned('raincatcher'), z, false)), GRAVITY_HEAD);
  }
});

test('a floor 7 cistern in a full solve gives 4.5 water, and its port card says head 6', () => {
  const place = (id, key, z) => ({ ...basicById(id).variant, id: key, x: 0, y: 0, z, rot: 0 });
  const modules = [...Array.from({ length: 6 }, (unused, z) => place('block', PIECE_ID_BASE + z, z)), place('cistern', PIECE_ID_BASE + 9, 6)];
  const base = serviceBase(modules);
  const effects = computeEffects({ modules, residents: [], arcology: true });
  attachFx(modules, effects);
  attachFx(base.modules, effects);
  const services = planServices(modules, 1, { base, wiring: { connections: [], cuts: [] }, auto: false });
  const port = { module: PIECE_ID_BASE + 9, index: 0, type: 'water-out' };
  const node = services.water.nodes.find((entry) => entry.module === port.module);
  assert.deepEqual([node.supply, node.still], [4.5, 6]);
  const card = JSON.stringify(portCard(port, { modules, services, arcology: true }));
  assert.match(card, /"key":"head","value":6/);
  assert.match(card, /"value":"\+50%"/);
});
