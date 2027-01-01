import test from 'node:test';
import assert from 'node:assert/strict';
import { NEW_YEAR, NEW_YEAR_RESIDENTS, FESTIVE_RESIDENTS, PERKS } from '../js/config.js';
import { rollReveller, withFestivePerk } from '../js/core/festiveresidents.js';
import { festiveOutfit } from '../js/core/festivelooks.js';
import { eventKindOf, festiveKindOf, isFestiveResident } from '../js/core/festive.js';
import { eventOf } from '../js/core/events.js';
import { makeResidentFigure } from '../js/core/figure.js';
import { computeEffects } from '../js/core/perkeffects.js';
import { rollPerks } from '../js/core/perks.js';
import { residentRecord } from '../js/core/roster.js';
import { normalizeVariant } from '../js/core/catalog.js';
import { residentSpec } from '../js/core/residentcard.js';
import { perkLine, perkName } from '../js/ui/perktext.js';
import { COPY } from '../js/ui/copy.js';
import { starCorners } from '../js/core/figuremesh.js';

const ROLLS = Array.from({ length: 300 }, (unused, index) => rollReveller(index * 7919 + 1, `ny-${index}`));

test('a Reveller rolls like any resident, with its own name form, event and edition', () => {
  assert.deepEqual([...new Set(ROLLS.map((record) => record.rarity))].sort(), ['common', 'landmark', 'rare']);
  for (const record of ROLLS) {
    assert.match(record.name, /^Reveller \S/);
    assert.ok(record.wants.length > 0);
    const kept = residentRecord(record, null);
    assert.deepEqual([kept.festive, kept.edition, eventOf(kept), eventKindOf(kept)], ['reveller', NEW_YEAR.edition, NEW_YEAR.id, 'reveller']);
  }
  assert.ok(new Set(ROLLS.map((record) => record.name)).size > 50);
});

test('a Reveller is never counted as a Frost Line resident', () => {
  assert.ok(!Object.keys(NEW_YEAR_RESIDENTS).some((kind) => FESTIVE_RESIDENTS[kind]));
  assert.ok(!isFestiveResident(ROLLS[0]) && festiveKindOf(ROLLS[0]) === null);
});

test('one solid colour, star glasses, two lit hands: a sparkler and a sparkler or a rocket', () => {
  const others = new Set();
  const colours = new Set();
  for (const record of ROLLS) {
    const { params, parts } = makeResidentFigure(record);
    const own = festiveOutfit('reveller', record.looks);
    assert.equal(params.accent, params.bottom);
    assert.ok(!params.pattern && !parts.some((part) => part.pattern));
    others.add(own.other);
    colours.add(params.accent);
    assert.equal(parts.filter((part) => part.spark).length, own.other === 'sparkler' ? 2 : 1);
    const spec = JSON.stringify(residentSpec(record.looks, record.festive));
    assert.match(spec, /starglasses/);
    assert.match(spec, own.other === 'rocket' ? /sparklerrocket/ : /sparklers/);
  }
  assert.deepEqual([...others].sort(), ['rocket', 'sparkler']);
  assert.ok(colours.size > 6);
});

test('Fresh start comes on top of the normal perks and is never drawn by anyone else', () => {
  const [record] = ROLLS;
  const rolled = rollPerks(record.looks, record.rarity, null, { chance: false });
  const own = withFestivePerk(rolled, record, record.looks);
  assert.deepEqual(own.perks.map((perk) => perk.id), [...rolled.perks.map((perk) => perk.id), 'freshstart']);
  for (let seed = 0; seed < 3000; seed++) for (const rarity of ['common', 'landmark', 'exotic']) assert.ok(!rollPerks(seed * 2654435, rarity, null, { chance: false }).perks.some((perk) => perk.id === 'freshstart'));
  assert.equal(perkName('freshstart'), 'Fresh start');
  assert.match(perkLine('freshstart', { ignore: 1 }, 'common'), /within 2 cells ignore one/);
});

test('Fresh start: others within 2 cells ignore one hate, never more than a Mediator gives', () => {
  const home = (id, x) => ({ ...normalizeVariant({ family: 'housing', fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y: 0, z: 0, rot: 0 });
  const person = (key, at, id = null) => ({ key, home: at, rarity: 'common', perks: id ? { v: 1, perks: [{ id, values: { ignore: 1 } }], prefers: null } : null });
  const ignores = (id) => {
    const { residents } = computeEffects({ modules: [home(1, 0), home(2, 2), home(3, 3)], residents: [person('a', 1, id), person('b', 2), person('c', 3)], arcology: true });
    return ['a', 'b', 'c'].map((key) => (residents[key] && residents[key].ignore) || 0);
  };
  assert.deepEqual(ignores('freshstart'), [0, 1, 0]);
  assert.deepEqual(ignores('mediator'), [1, 1, 0]);
  assert.equal(PERKS.freshstart.reach, PERKS.mediator.reach);
});

const HELD_BEFORE = [['sparkler', 0x2a5aa0], ['sparkler', 0x2f4a7a], ['sparkler', 0x2a2a2c], ['sparkler', 0xe0b030], ['rocket', 0x2f4a7a], ['sparkler', 0xd4688a], ['sparkler', 0xf0efe8], ['sparkler', 0x2e5a46]]; // rolled by 0.5.30

test('star glasses: two see-through lenses in the rarity colour, clear of the face, with no dark eyes', () => {
  const lenses = new Set();
  for (const rarity of ['common', 'rare', 'landmark']) for (const record of ROLLS.slice(0, 20)) {
    const { parts } = makeResidentFigure({ ...record, rarity });
    const head = parts.find((part) => part.name === 'head');
    const stars = parts.filter((part) => part.kind === 'star');
    assert.equal(stars.length, 2);
    assert.ok(stars.every((star) => star.glass));
    lenses.add(stars[0].hex);
    assert.ok(!parts.some((part) => part.bone === 'head' && part.kind === 'sphere' && part.hex === 0x2a2a2c), 'no bead eyes');
    for (const star of stars) for (const corner of starCorners(star)) assert.ok(Math.hypot(...corner.map((value, axis) => value - head.c[axis])) > head.r);
  }
  assert.equal(lenses.size, 3);
});

test('new glasses change nothing else a Reveller holds or wears', () => {
  assert.deepEqual(ROLLS.slice(0, 8).map((record) => [festiveOutfit('reveller', record.looks).other, festiveOutfit('reveller', record.looks).suit[0]]), HELD_BEFORE);
});
