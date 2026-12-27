import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';

installFakeDom();
const { createGiftGreeting } = await import('../js/ui/giftgreeting.js');

test('a waiting gift greets once per visit, names its sender and leads to the present', () => {
  const shown = [];
  const greeting = createGiftGreeting({ onShow: (gift) => shown.push(gift.id) });
  assert.equal(greeting.greet([]), null);
  const card = greeting.greet([{ id: 3, from: 'mira' }]);
  assert.equal(card.querySelector('.gift-greeting-title').textContent, 'mira sent you a gift');
  assert.ok(card.querySelector('.present-art'));
  card.querySelectorAll('button')[0].click();
  assert.deepEqual(shown, [3]);
  assert.equal(document.querySelector('.gift-greeting'), null);
  assert.equal(greeting.greet([{ id: 3, from: 'mira' }]), null, 'not again this visit');
  const next = greeting.greet([{ id: 3, from: 'mira' }, { id: 4, from: null, fromId: '#000-009' }]);
  assert.equal(next.querySelector('.gift-greeting-title').textContent, '#000-009 sent you a gift');
  next.querySelectorAll('button')[1].click();
  assert.equal(document.querySelector('.gift-greeting'), null);
  assert.deepEqual(shown, [3]);
  assert.ok(COPY.giftUnwrap);
});
