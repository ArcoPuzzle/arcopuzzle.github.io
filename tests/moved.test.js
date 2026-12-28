import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { SITE_URL, MOVED_NOTE_UNTIL } from '../js/config.js';
import { COPY } from '../js/ui/copy.js';
import { noteArrival, returningVisitor, forgetMove, signInNote } from '../js/ui/moved.js';
import { installFakeDom } from './fakedom.js';

installFakeDom();
const { setupTitleScreen } = await import('../js/ui/titlescreen.js');
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const memory = () => { const items = new Map(); return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, String(value)), removeItem: (key) => items.delete(key) }; };

// Runs a redirect page's script at an old link; the address it goes to
function follow(page, link, session = null) {
  const at = new URL(link);
  let to = null;
  const location = { origin: at.origin, pathname: at.pathname, search: at.search, hash: at.hash, replace: (url) => { to = url; } };
  runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(page)[1], { location, localStorage: { getItem: () => session } });
  return to;
}

test('the old address forwards any link to the same place, path, query and hash included', () => {
  const page = read('redirect-old-address/404.html');
  assert.equal(page, read('redirect-old-address/index.html'), 'both pages are the same');
  const old = 'https://kenchollacoop2005.github.io';
  assert.equal(follow(page, `${old}/Arco/`), SITE_URL);
  assert.equal(follow(page, `${old}/Arco`), SITE_URL);
  assert.equal(follow(page, `${old}/Arco/#player=000-002`), `${SITE_URL}#player=000-002`);
  assert.equal(follow(page, `${old}/Arco/admin.html#players`), `${SITE_URL}admin.html#players`);
  assert.equal(follow(page, `${old}/arco/?seed=slab&mode=1#winter26-test`), `${SITE_URL}?seed=slab&mode=1#winter26-test`);
  assert.equal(follow(page, `${old}/Arco/`, '{}'), `${SITE_URL}?moved=1`, 'signed in there: marked');
  assert.equal(follow(page, `${old}/Arco/?seed=slab#boards`, '{}'), `${SITE_URL}?seed=slab&moved=1#boards`);
  assert.equal(follow(page, `${SITE_URL}redirect-old-address/`), SITE_URL, 'never a loop on the new address');
});

test('the mark is kept, taken out of the link, and forgotten after signing in', () => {
  const store = memory();
  const links = [];
  const past = { replaceState: (state, title, url) => links.push(url) };
  noteArrival(store, { search: '', pathname: '/', hash: '' }, past);
  assert.equal(returningVisitor(store), false, 'a new visitor');
  assert.equal(links.length, 0);
  noteArrival(store, { search: '?seed=slab&moved=1', pathname: '/', hash: '#boards' }, past);
  assert.deepEqual(links, ['/?seed=slab#boards']);
  assert.equal(returningVisitor(store), true);
  forgetMove(store);
  assert.equal(returningVisitor(store), false);
});

test('the title shows the line only to a returning visitor who is signed out', () => {
  let user = null;
  let back = false;
  const screen = document.createElement('section');
  const api = { user: () => user, onChange() {} };
  const title = setupTitleScreen(api, { screen, reducedMotion: () => true, hooks: { today: () => '2026-12-29', accountDailies: () => null, afterSignIn() {}, moved: () => back } });
  const line = screen.querySelector('.title-moved');
  title.show();
  assert.equal(line.hidden, true, 'brand new');
  back = true;
  title.render();
  assert.equal(line.hidden, false);
  assert.equal(line.textContent, COPY.movedLine);
  user = { username: 'ken', playerId: '#000-002', avatar: null };
  title.render();
  assert.equal(line.hidden, true, 'signed in');
  title.hide();
});

test('the sign-in form mentions the move only at the new address, for a while', () => {
  assert.equal(signInNote('arcopuzzle.github.io', '2026-12-29'), true);
  assert.equal(signInNote('kenchollacoop2005.github.io', '2026-12-29'), false);
  assert.equal(signInNote('localhost', '2026-12-29'), false);
  assert.equal(signInNote('arcopuzzle.github.io', MOVED_NOTE_UNTIL), false);
});

test('nothing in the game assumes a folder: page, styles and app files use relative paths', () => {
  for (const page of ['index.html', 'admin.html']) {
    assert.doesNotMatch(read(page), /(?:href|src)="\//, page);
  }
  for (const sheet of ['arco', 'profile', 'title', 'tutorial', 'frost', 'admin']) assert.doesNotMatch(read(`css/${sheet}.css`), /url\(['"]?\//, sheet);
  assert.equal(new URL('../../puzzles/2026-12-29.json', `${SITE_URL}js/workers/puzzle.worker.js`).href, `${SITE_URL}puzzles/2026-12-29.json`);
});
