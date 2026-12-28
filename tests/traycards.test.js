import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';

installFakeDom();
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { renderBuildCards, footprintText } = await import('../js/ui/cards.js');
const { pieceCard } = await import('../js/ui/ownedarchive.js');
const { ownedGroups } = await import('../js/core/arcology.js');
const { cardFacts } = await import('../js/ui/functiontext.js');
const { meshKey } = await import('../js/core/amenityfit.js');
const { variantKey } = await import('../js/core/grid.js');
const { normalizeVariant } = await import('../js/core/catalog.js');
const { festiveVariant } = await import('../js/core/festive.js');
const { needShort } = await import('../js/ui/specialview.js');
const { COPY } = await import('../js/ui/copy.js');
const { FROST_SPECIALS } = await import('../js/config.js');

const KEN = [{ id: 1, family: 'laundromat', fp: '1x1', rarity: 'common', seed: 11 }, { id: 12, family: 'clinic', fp: '1x1', rarity: 'common', seed: 13 }]; // stand-ins with Ken's ids

// Ken, Run M2: blank pictures on owned amenity tray cards
test('tray pictures look parts up by mesh key, which an owned amenity\'s entrance makes differ from its plain key', () => {
  for (const group of ownedGroups(KEN)) {
    assert.notEqual(meshKey(group.variant), variantKey(group.variant), `${group.plain.family}: the entrance face is in the mesh key`);
  }
  const source = readFileSync(new URL('../js/ui/puzzle.js', import.meta.url), 'utf8');
  const thumbOf = source.slice(source.indexOf('function thumbOf'), source.indexOf('function thumbOf') + 400);
  assert.match(thumbOf, /const key = meshKey\(variant\)/, 'the tray asks the module view by the key it stores parts under');
});

test('an owned tray card is the Collection card: same parts in the same order, copies in the tooltip', () => {
  const [group] = ownedGroups(KEN.slice(0, 1));
  const entry = { key: group.key, variant: group.variant, count: 2, module: true, rarity: group.rarity, cost: 0, output: 0, thumb: 'data:image/png;base64,AA', facts: cardFacts(group.fn, 'laundromat', 'common', null, '1x1') };
  const list = document.createElement('ul');
  renderBuildCards(list, [entry], { onPick() {} });
  const tray = list.children[0];
  const collection = pieceCard(KEN[0], () => {}, 'data:image/png;base64,AA');
  const parts = (card) => [...card.children].map((child) => `${child.tagName}.${child.className}`);
  assert.deepEqual(parts(tray), parts(collection));
  assert.equal(tray.querySelector('.card-count'), null, 'no copies badge on the card');
  assert.match(tray.title, /Copies left: 2/);
  const labels = (node) => [node.getAttribute ? node.getAttribute('aria-label') || '' : '', ...[...(node.children || [])].map(labels)].join(' ');
  assert.match(labels(tray), /Greywater/, 'the trait symbol and its words show');
});

// Run FL4: a festive card stays short; its long text is in the info card
test('a festive tray card shows its size and whether it stands; a placed special lists its needs in a word or two', () => {
  const cardOf = (fv, state, facts = null) => {
    const list = document.createElement('ul');
    renderBuildCards(list, [{ key: fv, variant: normalizeVariant(festiveVariant(fv, 5)), count: 1, module: !!facts, rarity: 'rare', thumb: '', facts, note: 'A long note' }], { onPick() {}, special: () => state });
    return list.children[0];
  };
  const alone = cardOf('workshop', { special: { fv: 'workshop' } });
  assert.equal(alone.querySelector('.card-size').textContent, footprintText(normalizeVariant(festiveVariant('workshop', 5))));
  assert.equal(alone.querySelector('.card-placing').textContent, COPY.specialNotPlaced);
  assert.doesNotMatch(alone.textContent, /within|needs|note/i);
  const hearth = cardOf('hearth', { special: { fv: 'hearth' }, placed: true }, { category: 'social', categoryName: 'Social', capacity: null, chip: 'Long chip' });
  assert.equal(hearth.querySelector('.card-facts').textContent, footprintText(normalizeVariant(festiveVariant('hearth', 5))));
  assert.equal(hearth.querySelector('.card-placing').textContent, COPY.specialLevels.placed);
  assert.doesNotMatch(hearth.textContent, /warmth|chip/i);
  assert.match(hearth.title, /warmth within/, 'the reach moves to the tooltip');
  const rule = FROST_SPECIALS.workshop;
  const lit = [];
  const placed = cardOf('workshop', { special: { id: 9, fv: 'workshop', level: 'placed', running: rule.running.map((need, index) => ({ ...need, met: index === 0 })), full: rule.full.map((need) => ({ ...need, met: false })) }, placed: true, hover: (focus) => lit.push(focus) });
  const lines = placed.querySelectorAll('.trait-line');
  assert.equal(lines.length, rule.running.length + rule.full.length);
  assert.deepEqual(lines.map((line) => line.classList.contains('is-met')), lines.map((line, index) => index === 0));
  assert.ok(lines.every((line) => line.querySelector('.trait-label').textContent.length <= 20 && !/within/.test(line.querySelector('.trait-label').textContent) && line.title));
  lines[0].dispatch('pointerenter');
  assert.equal(lit.length, 1, 'a hover still lights what meets it');
  for (const special of Object.values(FROST_SPECIALS)) for (const need of [...special.running, ...special.full]) assert.ok(!/[{}]|undefined/.test(needShort(need)), need.id);
});

// Ken, Run M3: the cost reads symbol, number, word
test('a tray card cost reads the Brick symbol, the number, then Brick or Bricks', () => {
  const [group] = ownedGroups(KEN.slice(0, 1));
  const foot = (cost) => {
    const list = document.createElement('ul');
    renderBuildCards(list, [{ key: group.key, variant: group.variant, count: 1, module: true, rarity: 'common', cost, output: 0, thumb: '', facts: null }], { onPick() {} });
    const item = list.children[0].querySelector('.card-cost');
    return [...item.children].map((child) => `${child.tagName.toLowerCase()}:${child.textContent || ''}`.replace(/^svg:.*/, 'svg'));
  };
  assert.deepEqual(foot(1), ['svg', 'span:1', 'span:Brick']);
  assert.deepEqual(foot(3), ['svg', 'span:3', 'span:Bricks']);
  assert.deepEqual(foot(null), [], 'no cost, no words');
  const collection = pieceCard(KEN[0], () => {}, '');
  assert.equal(collection.querySelector('.card-unit'), null, 'Collection cards keep the number alone');
});
