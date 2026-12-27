import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { refusedName, readings } from '../js/core/namefilter.js';
import { newNameProblem, usernameProblem } from '../js/core/username.js';
import { NAME_WORDS } from '../js/namewords.js';
import { COPY } from '../js/ui/copy.js';
import { REFUSED, ALLOWED } from './fixtures/usernames.js';


test('the filter refuses slurs, hate terms, sexual terms and abuse, with swapped and spaced out letters', () => {
  for (const name of REFUSED) assert.equal(refusedName(name), true, name);
});

test('ordinary names and words, including ones that hold a refused word inside them, stay allowed', () => {
  for (const name of ALLOWED) assert.equal(refusedName(name), false, name);
});

test('sign up and rename refuse a filtered name with the filter\'s message, even when its shape is also wrong', () => {
  assert.equal(newNameProblem('Sh1t_Lord'), 'blocked-username');
  assert.equal(newNameProblem('f u c k'), 'blocked-username', 'the word comes first, before the no-spaces rule');
  assert.equal(newNameProblem('concrete_99'), null);
  assert.equal(newNameProblem('a b'), 'bad-username');
  assert.equal(COPY.accountErrors['blocked-username'], "That username isn't allowed. Please choose another.");
  // Sign in and lookups keep the shape check only, so an existing name is never locked out
  assert.equal(usernameProblem('Sh1t_Lord'), null);
});

test('a 1 or | reads as both i and l, marks split parts', () => {
  const { joined, parts } = readings('C1ay_Pot');
  assert.deepEqual(new Set(joined), new Set(['ciaypot', 'claypot']));
  assert.ok(parts.includes('clay') && parts.includes('pot'));
  assert.deepEqual(new Set(readings('sh|t').joined), new Set(['shit', 'shlt']));
});

test('the word list lives in one file the game never shows, and both sides read it through the one filter', () => {
  assert.ok(NAME_WORDS.contains.length > 50 && NAME_WORDS.whole.length > 30);
  const browser = ['js/ui/account.js', 'js/ui/settingspage.js'].map((path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
  for (const source of browser) assert.ok(source.includes('newNameProblem(name)'));
  const worker = readFileSync(new URL('../server/src/index.js', import.meta.url), 'utf8');
  assert.ok(worker.includes('const problem = newNameProblem(username);'));
  const shown = ['js/ui/copy.js', 'js/ui/helppages.js', 'index.html'].map((path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')).join('\n');
  assert.ok(!shown.includes('namewords'), 'no screen reads the list');
});
