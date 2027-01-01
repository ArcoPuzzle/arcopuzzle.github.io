import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { FESTIVE_RESIDENTS } from '../js/config.js';
import { residentSpec, hexColour } from '../js/core/residentcard.js';
import { figureParams, makeResidentFigure } from '../js/core/figure.js';
import { residentRecord } from '../js/core/roster.js';
import { ghostDogs, alreadyRun, stampSql } from '../tools/ghost-dog.js';

installFakeDom();
const { renderResidentCard } = await import('../js/ui/residentcard.js');
const KINDS = Object.keys(FESTIVE_RESIDENTS);
const LOOKS = Array.from({ length: 60 }, (unused, index) => 11 + index * 97);
const options = { nameOf: (id) => id, equipped: () => false, equip: async () => ({ ok: true }) };
const record = (festive, looks, extra = {}) => ({ v: 1, id: 'p1', name: 'Olivia', sex: 'X', looks, needs: [], wants: [], hates: [], dream: null, start: null, home: null, festive, ...extra });

test('the File of every festive kind describes what the figure wears and holds', () => {
  for (const kind of KINDS) for (const looks of LOOKS) {
    const spec = residentSpec(looks, kind);
    const figure = makeResidentFigure({ looks, festive: kind, rarity: 'common' });
    const own = figure.params.outfit;
    const label = `${kind} ${looks}`;
    // The garment's colour is on the figure
    const colours = new Set([figure.params.accent, figure.params.skin, ...figure.parts.map((part) => part.hex)].filter(Number.isInteger).map(hexColour));
    assert.ok(colours.has(spec.clothing), `${label} ${spec.clothing}`);
    // Every value has its words
    assert.ok(COPY.cardColours[spec.clothing], `${label} ${spec.clothing}`);
    assert.ok(COPY.cardGarments[spec.garment], label);
    assert.ok(COPY.cardFeatures[spec.accessory], `${label} ${spec.accessory}`);
    assert.ok(COPY.cardCarried[spec.held], `${label} ${spec.held}`);
    if (own.held) assert.equal(spec.held, own.held, label);
    if (own.hat) assert.equal(spec.accessory, own.hat === 'pail' ? 'buckethat' : own.hat, label);
    const height = spec.bars.find((bar) => bar.key === 'height');
    assert.equal(height.value, figure.params.height, label);
    assert.ok(height.min <= height.value && height.value <= height.max, label);
    assert.ok(COPY.cardHeads[String(spec.bars[0].value)], `${label} head ${spec.bars[0].value}`);
    assert.equal(spec.bars[2].name, figure.params.build, label);
    assert.notEqual(spec.held, 'dog');
  }
});

test('an ordinary resident keeps the File they had', () => {
  for (const looks of LOOKS) {
    const [spec, params] = [residentSpec(looks), figureParams(looks)];
    assert.deepEqual([spec.clothing, spec.garment, spec.accessory, spec.held], [hexColour(params.accent), null, params.feature, params.accessory]);
  }
});

test('the ID card shows a Ghost dog stamp only on a stamped record', () => {
  const body = document.createElement('div');
  renderResidentCard(body, record('snowman', 11, { ghostDog: true }), options);
  const stamp = body.querySelector('.rid-ghost');
  assert.equal(stamp.querySelector('.rid-ghost-name').textContent, COPY.ghostDogStamp);
  assert.equal(stamp.querySelector('.rid-ghost-tip').textContent, COPY.ghostDogTip);
  assert.equal(stamp.tabIndex, 0, 'a tap focuses it');
  const plain = document.createElement('div');
  renderResidentCard(plain, record('snowman', 11), options);
  assert.equal(plain.querySelector('.rid-ghost'), null);
  // A newly signed record never carries the mark
  assert.equal(residentRecord(record('snowman', 11, { ghostDog: true })).ghostDog, undefined);
});

test('the stamp tool picks festive residents whose File showed a dog, once', () => {
  const dog = LOOKS.concat(Array.from({ length: 300 }, (unused, index) => index + 1)).find((looks) => figureParams(looks).accessory === 'dog');
  const other = LOOKS.find((looks) => figureParams(looks).accessory !== 'dog');
  const rows = [{ id: 4, looks: dog, festive: 'elf' }, { id: 5, looks: other, festive: 'elf' }, { id: 6, looks: dog, festive: null }];
  assert.deepEqual(ghostDogs(rows).map((row) => row.id), [4]);
  assert.equal(alreadyRun(rows), false);
  assert.equal(alreadyRun([...rows, { id: 7, looks: dog, festive: 'elf', stamped: 1 }]), true);
  assert.match(stampSql(ghostDogs(rows)), /json_set\(data, '\$\.ghostDog', json\('true'\)\) WHERE id IN \(4\);$/);
});
