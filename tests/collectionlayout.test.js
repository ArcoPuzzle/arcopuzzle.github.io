import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/arco.css', import.meta.url), 'utf8');

test('four resident cards a row at desktop sizes', () => {
  assert.match(css, /@media \(min-width: 1240px\) \{[^@]*\.archive-resident-cards \{ grid-template-columns: repeat\(4,/);
});

test('the ID card keeps an ID-1 shape and its row a set width', () => {
  const card = css.match(/\n\.resident-id \{[^}]*\}/)[0];
  assert.match(card, /min-height: calc\(100cqw \/ 1\.586\)/);
  // Sized by its contents, the row never settled and the page froze
  assert.match(css, /\.resident-pair \{[^}]*width: min\(100%, var\(--pair-width\)\)/);
});
