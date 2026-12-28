import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { VERSION } from '../js/config.js';

installFakeDom();
const { openFeedback, feedbackLink } = await import('../js/ui/feedback.js');
const { openAbout } = await import('../js/ui/titlescreen.js');
const { setupAccount } = await import('../js/ui/account.js');

// Ken, Run E1: text up to 2000 characters, Bug or Idea, Send; version and tab go along
test('the feedback form opens in a new tab with the player id and version filled in', () => {
  const link = new URL(feedbackLink({ playerId: '#000-002' }));
  assert.equal(link.hostname, 'docs.google.com');
  assert.equal(link.hash, '', 'the # of the id is encoded');
  assert.equal(link.searchParams.get('entry.1080053549'), '#000-002');
  assert.equal(link.searchParams.get('entry.431350980'), VERSION);
  assert.equal(new URL(feedbackLink(null)).searchParams.get('entry.1080053549'), 'signed out');
  assert.equal(feedbackLink({ playerId: '#000-002' }, 'https://example.org/form'), 'https://example.org/form', 'a plain link stays as it is');
  const opened = [];
  window.open = (...args) => opened.push(args);
  openFeedback({ playerId: '#000-002' });
  assert.deepEqual(opened, [[link.href, '_blank', 'noopener']]);
});

test('Send feedback on the About sheet leads to the same form', () => {
  const sheet = openAbout(null, feedbackLink({ playerId: '#000-002' }));
  const entry = sheet.element.querySelector('.note-sheet-link');
  assert.equal(entry.textContent, COPY.aboutFeedback);
  assert.equal(entry.href, feedbackLink({ playerId: '#000-002' }));
  assert.equal(entry.target, '_blank');
  sheet.close();
});

test('the profile menu ends with Report a bug or idea and the version, signed in or out', () => {
  let user = null;
  let opened = 0;
  const api = { user: () => user, onChange() {}, refresh() {}, signIn: async () => ({ ok: true }), signUp: async () => ({ ok: true }) };
  const button = document.createElement('button');
  const panel = document.createElement('div');
  const account = setupAccount(api, { button, panel, feedback: () => opened++ });
  account.open();
  assert.ok(panel.querySelector('.account-version').textContent.includes(VERSION));
  panel.querySelector('.account-feedback').click();
  assert.equal(opened, 1);
  assert.equal(panel.hidden, true, 'the menu closes');
  user = { username: 'ken', playerId: '#000-002', avatar: null };
  account.open();
  assert.ok(panel.querySelector('.account-feedback'));
  assert.ok(panel.querySelector('.account-version'));
});
