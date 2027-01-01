import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';

installFakeDom();

const { rollFestiveResident, rollReveller, UNIQUE_KINDS } = await import('../js/core/festiveresidents.js');
const { residentRecord, parseResident, sexFor } = await import('../js/core/roster.js');
const { sexOfName } = await import('../js/core/names.js');
const { markPerk } = await import('../js/ui/eventcard.js');
const { newestFirst } = await import('../js/ui/ownedarchive.js');
const { rollPromo } = await import('../js/core/promo.js');
const { pieceVariant } = await import('../js/core/owned.js');
const { COPY } = await import('../js/ui/copy.js');

const SEEDS = Array.from({ length: 300 }, (unused, index) => index * 7919 + 5);

// Ken, 0.5.32: event residents all read X
test('event residents get their first name\'s sex, and saved X records are put right', () => {
  for (const roll of [(seed) => rollFestiveResident(seed, 'p1'), (seed) => rollReveller(seed, 'p1')]) {
    const seen = { F: 0, M: 0, X: 0 };
    for (const seed of SEEDS) {
      const record = residentRecord(roll(seed));
      seen[record.sex] += 1;
      if (!UNIQUE_KINDS.includes(record.festive)) assert.equal(record.sex, sexOfName(record.name.split(' ').pop()));
      assert.equal(parseResident({ ...record, sex: 'X' }).sex, record.sex);
    }
    assert.ok(seen.F > 90 && seen.M > 90 && seen.X < 30, JSON.stringify(seen));
  }
  assert.equal(sexFor({ name: 'Snowman Olivia', festive: 'snowman', sex: 'X' }), 'F');
  for (const [name, festive] of [['Santa', 'santa'], ['The Humbug', 'humbug']]) assert.equal(sexFor({ name, festive, sex: 'X' }), 'M');
});

test('a special New Year perk is marked, an ordinary one is not', () => {
  const marked = markPerk(document.createElement('span'), 'freshstart', true);
  assert.ok(marked.classList.contains('perk-special'));
  assert.equal(marked.querySelector('.perk-special-tag').textContent, COPY.perkEventTags.newyear27);
  assert.ok(!markPerk(document.createElement('span'), 'plumber', true).classList.contains('perk-special'));
});

test('owned pieces show newest first', () => {
  assert.deepEqual(newestFirst([{ id: 1, acquired: 5 }, { id: 2, acquired: 9 }, { id: 3, acquired: 9 }]).map((piece) => piece.id), [3, 2, 1]);
});

test('the New Year stall counts as a market stall', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    const { piece } = rollPromo(['newyear-stall'], seed);
    const variant = pieceVariant({ id: 1, ...piece });
    assert.equal(variant.family, 'market');
    assert.ok(variant.es);
  }
});
