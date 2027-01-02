import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';

installFakeDom();
const { COPY } = await import('../js/ui/copy.js');
const { createSkipButton, useTouchState } = await import('../js/ui/skipbutton.js');
const { festiveVariant } = await import('../js/core/festive.js');
const { createInspector } = await import('../js/ui/inspector.js');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('a finger never skips: it brings the button, and only the button skips', () => {
  let skips = 0;
  useTouchState(() => false);
  const skip = createSkipButton(() => { skips++; });
  assert.equal(skip.button.textContent, 'Skip animation');
  assert.equal(skip.button.hidden, true, 'hidden for a mouse');
  assert.equal(skip.touched({ pointerType: 'mouse' }), false);
  assert.equal(skip.button.hidden, true);
  assert.equal(skip.touched({ pointerType: 'touch' }), true);
  assert.equal(skip.button.hidden, false);
  assert.equal(skips, 0);
  skip.button.click();
  assert.equal(skips, 1);
});

test('with touch controls on the button is there from the start', () => {
  useTouchState(() => true);
  assert.equal(createSkipButton(() => {}).button.hidden, false);
  useTouchState(() => false);
});

test('every reward sequence asks the skip button before it skips', () => {
  for (const file of ['application', 'movein', 'revealview']) assert.match(read(`../js/ui/${file}.js`), /skip\.touched\(event\)/, file);
});

test('the inspector says under the needs whether milk and cookies give their roll', () => {
  const lineOf = (treat) => {
    const body = document.createElement('div');
    const piece = { ...festiveVariant(treat.piece, 1), id: 1, x: 0, y: 0, z: 0, rot: 0 };
    const state = { structure: { modules: [piece], seed: 's' }, play: true, arcology: false, bricks: null, printOf: () => null, socketsOf: () => null, occupantsOf: () => [], flows: null, rentAt: () => 0, treatOf: () => treat };
    createInspector(body, 'test.inspector', { fresh: () => true }).render(state, piece);
    const line = body.querySelector('.treat-standing');
    return [line.textContent, line.classList.contains('is-supplied'), line.classList.contains('is-dry')];
  };
  assert.deepEqual(lineOf({ piece: 'milk', supplied: true }), ["Watered: you'll get a festive module roll when you submit.", true, false]);
  assert.deepEqual(lineOf({ piece: 'milk', supplied: false }), ['Not watered: no festive roll yet.', false, true]);
  assert.deepEqual(lineOf({ piece: 'cookies', supplied: true }), ["Powered: you'll get a festive resident roll when you submit.", true, false]);
  assert.deepEqual(lineOf({ piece: 'cookies', supplied: false }), ['Not powered: no festive roll yet.', false, true]);
});

test('a revealed module brings its traits, and both card lists share their columns', () => {
  const owned = read('../js/ui/ownedarchive.js');
  assert.match(owned, /archive\.showPiece\(revealVariant\(piece\), infoOf\(piece\)\)/);
  const css = read('../css/arco.css');
  assert.match(css, /orientation: portrait\) \{ \.archive \.archive-cards, \.archive \.archive-resident-cards \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
});
