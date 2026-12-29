import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTIVE_RESIDENTS } from '../js/config.js';
import { rollFestiveResident } from '../js/core/festiveresidents.js';
import { festiveOutfit } from '../js/core/festivelooks.js';
import { makeResidentFigure } from '../js/core/figure.js';
import { ACCENT_MATERIALS } from '../js/core/figuretier.js';

const PER_KIND = 60; // rolls looked at per category
const SINGLES = Object.keys(FESTIVE_RESIDENTS).filter((kind) => FESTIVE_RESIDENTS[kind].unique);
const rolls = {};
for (let seed = 1; seed < 40000; seed++) {
  const record = rollFestiveResident(seed, `look-${seed}`);
  const list = (rolls[record.festive] ||= []);
  if (list.length < PER_KIND) list.push(record);
}
// What the eye sees: shapes, colours and pattern, without the rolled height
const lookOf = (record) => JSON.stringify([festiveOutfit(record.festive, record.looks), makeResidentFigure(record).params.side]);
const partsOf = (record) => makeResidentFigure(record).parts;
const hexes = (parts) => new Set(parts.map((part) => part.hex));

test('three residents of one category in a row look different from each other', () => {
  // Each look is its own random roll, so a chance twin is allowed once in a category's run
  for (const [kind, records] of Object.entries(rolls)) {
    if (SINGLES.includes(kind)) continue;
    assert.equal(records.length, PER_KIND, kind);
    let twins = 0;
    for (let at = 0; at + 2 < records.length; at++) if (new Set(records.slice(at, at + 3).map(lookOf)).size < 3) twins++;
    assert.ok(twins <= 2, `${kind} repeats in ${twins} runs of three`);
    assert.ok(new Set(records.map(lookOf)).size >= PER_KIND * 0.8, `${kind} varies`);
  }
});

test('the same resident always looks the same', () => {
  for (const [record] of Object.values(rolls)) assert.deepEqual(makeResidentFigure(record).parts, makeResidentFigure(record).parts);
});

test('a snowman has stick arms and no hands; everyone else keeps two hands', () => {
  for (const [kind, records] of Object.entries(rolls)) {
    for (const record of records.slice(0, 10)) {
      const hands = partsOf(record).filter((part) => ['handL', 'handR'].includes(part.name));
      assert.equal(hands.length, kind === 'snowman' ? 0 : 2, kind);
    }
  }
});

test('gingerbread frowns or smiles, elves wear green or red, nutcracker coats vary', () => {
  assert.deepEqual([...new Set(rolls.gingerbread.map((record) => festiveOutfit('gingerbread', record.looks).mouth))].sort(), ['frown', 'smile']);
  assert.ok(new Set(rolls.elf.map((record) => makeResidentFigure(record).params.accent)).size >= 4);
  assert.ok(new Set(rolls.nutcracker.map((record) => makeResidentFigure(record).params.accent)).size >= 4);
});

test('a Rare or Landmark finish sits on one trim piece and never repaints the coat', () => {
  for (const records of Object.values(rolls)) {
    for (const record of records.slice(0, 20)) {
      const parts = partsOf(record);
      for (const part of parts.filter((entry) => entry.name === 'torso' || entry.name === 'shoulders')) assert.ok(!part.finish, `${record.festive} keeps its coat`);
      if (record.rarity === 'rare') assert.ok(hexes(parts).has(ACCENT_MATERIALS.enamel.hex), `${record.festive} shows its rarity`);
    }
  }
});

test('Santa is the grandest festive figure', () => {
  const [santa] = rolls.santa;
  for (const [kind, records] of Object.entries(rolls)) if (kind !== 'santa') for (const record of records) assert.ok(makeResidentFigure(record).params.height <= makeResidentFigure(santa).params.height, kind);
});

test('every festive part has real sizes and stands on the ground', () => {
  for (const records of Object.values(rolls)) for (const record of records.slice(0, 20)) {
    for (const part of partsOf(record)) {
      for (const point of [part.a, part.b, part.c].filter(Boolean)) assert.ok(point.every(Number.isFinite) && point[2] >= -0.5, record.festive);
      for (const size of [part.r, part.r1, part.r2, part.tube, part.h].filter((value) => value !== undefined)) assert.ok(size > 0, record.festive);
    }
  }
});

test('Mall Santa has one prop at a time, crowns are rare, and skaters and carolers vary their hats', () => {
  const outfits = (kind) => rolls[kind].map((record) => festiveOutfit(kind, record.looks));
  const shares = (kind, key) => outfits(kind).reduce((found, own) => ({ ...found, [own[key]]: (found[own[key]] || 0) + 1 / PER_KIND }), {});
  assert.deepEqual(Object.keys(shares('mallsanta', 'prop')).sort(), ['coffee', 'eggnog', 'shades']);
  assert.equal(Object.keys(shares('mallsanta', 'suit')).length, 3);
  const hats = shares('nutcracker', 'hat');
  assert.ok(hats.shako + hats.bearskin > 0.75 && (hats.crown || 0) < 0.25);
  assert.deepEqual(Object.keys(shares('skater', 'hat')).sort(), ['beanie', 'bobble', 'muffs']);
  assert.ok(shares('skater', 'skates').true > 0.2, 'some carry their skates');
  assert.ok(!('bonnet' in shares('caroler', 'hat')));
});

test('a frown stays on the skin along its whole length', () => {
  const seen = new Set();
  for (const [kind, records] of Object.entries(rolls)) for (const record of records) {
    const { parts, joints } = makeResidentFigure(record);
    // The head ball and any arc that starts as a frown does
    const skin = parts.find((part) => part.bone === 'head' && part.kind === 'sphere' && part.c.every((value, axis) => Math.abs(value - joints.head[axis]) < 1e-9));
    for (const frown of parts.filter((part) => part.kind === 'ring' && part.start === Math.PI * 1.16)) {
      seen.add(kind);
      const [, y, z] = frown.axis;
      for (let step = 0; step <= 20; step++) {
        const angle = frown.start + (step / 20) * frown.arc;
        const point = [Math.cos(angle) * frown.r, z * Math.sin(angle) * frown.r, -y * Math.sin(angle) * frown.r];
        const reach = Math.hypot(...point.map((value, axis) => frown.c[axis] + value - joints.head[axis]));
        assert.ok(reach > skin.r, `${kind} sinks at ${step}`);
        assert.ok(reach < skin.r + frown.tube, `${kind} floats at ${step}`);
      }
    }
  }
  assert.deepEqual([...seen].sort(), ['gingerbread', 'humbug', 'mallsanta']);
});
