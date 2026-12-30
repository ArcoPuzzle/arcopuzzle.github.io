import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';

installFakeDom();
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { COPY } = await import('../js/ui/copy.js');
const { renderBuildCards } = await import('../js/ui/cards.js');
const { basicById } = await import('../js/core/arcology.js');

const css = readFileSync(new URL('../css/arco.css', import.meta.url), 'utf8');

test('a locked tray card shows only a padlock in its top left corner, and the unlock condition in its tooltip', () => {
  const condition = COPY.plotLocked.replace('{count}', '15');
  const entry = { key: basicById('hydrofull').key, variant: basicById('hydrofull').variant, countLabel: '6 Bricks', locked: condition, refused: condition };
  const list = document.createElement('ul');
  renderBuildCards(list, [entry], { onPick() {} });
  const [card] = list.children;
  const lock = card.querySelector('.card-lock');
  assert.ok(lock, 'a padlock');
  assert.equal(lock.textContent, '', 'no text on the card');
  assert.equal(lock.getAttribute('aria-label'), condition, 'screen readers still hear the condition');
  assert.equal(card.title, condition, 'the tooltip says when it unlocks');
  assert.equal(card.querySelector('.card-count').textContent, '6 Bricks', 'the Brick cost stays');
  const rule = css.match(/\.card-lock \{([^}]*)\}/)[1];
  assert.match(rule, /position: absolute/);
  assert.match(rule, /left: \d+px/);
  assert.match(rule, /top: \d+px/);
});

test('a card too dear shows its own price, and one with every copy placed shows a green check', () => {
  const { key, variant } = basicById('block');
  const list = document.createElement('ul');
  renderBuildCards(list, [
    { key: 'dear', variant, module: true, cost: 9, refused: COPY.arcologyNoBricks.replace('{cost}', '9 Bricks'), count: 1 },
    { key: 'done', variant, module: true, rarity: 'common', placedMark: true, cost: 9, refused: 'Costs 9 Bricks', count: 0 },
    { key, variant, module: true, cost: 1, count: 1 },
  ], { onPick() {} });
  const [dear, done, open] = list.children;
  assert.equal(dear.querySelector('.card-costs').textContent, 'Costs 9 Bricks');
  assert.equal(dear.querySelector('.card-placed'), null);
  assert.equal(done.querySelector('.card-placed').getAttribute('aria-label'), COPY.cardPlaced);
  assert.equal(done.querySelector('.card-costs'), null);
  assert.ok(!done.classList.contains('is-out'), 'not greyed like a dear one');
  assert.equal(open.querySelector('.card-costs') || open.querySelector('.card-placed'), null);
});
