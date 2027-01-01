import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, settle } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { dailyId, easternDate } from '../js/core/daily.js';

installFakeDom();
const { setupBoard, happinessOf } = await import('../js/ui/board.js');

const today = dailyId(easternDate());
const report = { layout: { pieces: [], residents: {} }, score: { points: 40, percent: 80 } };
function fakeApi() {
  let user = null;
  const listeners = [];
  const api = {
    sent: [],
    user: () => user,
    onChange: (listener) => listeners.push(listener),
    signIn(name) {
      user = { username: name, playerId: '#000-003' };
      for (const listener of listeners) listener(user);
    },
    submit: (entry) => {
      api.sent.push(entry);
      return Promise.resolve({ ok: true, data: {} });
    },
    leaderboard: () => Promise.resolve({ ok: true, data: { top: [], you: null } }),
  };
  return api;
}

test('a signed out Daily offers sign in or sign up, then posts that same layout once signed in', async () => {
  const api = fakeApi();
  const opened = [];
  const posted = [];
  const section = document.createElement('section');
  const board = setupBoard(api, { section, openProfile: (tab) => opened.push(tab), onPosted: (game) => posted.push(game.puzzle.id) });
  await board.post({ puzzle: { id: today } }, report);
  const buttons = section.querySelectorAll('.results-board-enter button');
  assert.deepEqual(buttons.map((button) => button.textContent), [COPY.boardSignInButton, COPY.boardSignUpButton]);
  buttons[1].click();
  assert.deepEqual(opened, ['signup']);
  assert.equal(api.sent.length, 0);
  api.signIn('Ken');
  await settle();
  await settle();
  assert.equal(api.sent.length, 1);
  // Run F1: the submit also carries each resident's meter, for the server's offer rolls
  assert.deepEqual(api.sent[0], { puzzleId: today, layout: report.layout, points: 40, percent: 80, happiness: happinessOf(report) });
  assert.deepEqual(posted, [today]);
});

test('a result from an older day waits for nobody: signing in later does not post it', async () => {
  const api = fakeApi();
  const section = document.createElement('section');
  const board = setupBoard(api, { section, openProfile: () => {} });
  await board.post({ puzzle: { id: 'arco-2026-11-01' } }, report);
  api.signIn('Ken');
  await settle();
  assert.equal(api.sent.length, 0);
});

// Ken, 0.5.33: rewards missing behind "can't reach the server"
const offline = { ok: false, data: {}, error: 'offline' };
async function postWith(answers) {
  const api = fakeApi();
  api.signIn('Ken');
  api.submit = (entry) => {
    api.sent.push(entry);
    return Promise.resolve(answers[Math.min(api.sent.length, answers.length) - 1]);
  };
  const seen = { rewards: [], saved: 0 };
  const section = document.createElement('section');
  const board = setupBoard(api, { section, openProfile: () => {}, pauses: [0, 0], onReward: (reward) => seen.rewards.push(reward), onSaved: () => { seen.saved += 1; } });
  await board.post({ puzzle: { id: today } }, { ...report, treat: { piece: 'milk', supplied: true } });
  return { api, seen, section, again: section.querySelector('.results-board-again'), note: section.querySelector('.results-board-note') };
}

test('a submit with no answer is sent again, and its reward shows without a refresh', async () => {
  const { api, seen, again, note } = await postWith([offline, { ok: true, data: { reward: { id: 1 } } }]);
  assert.equal(api.sent.length, 2);
  assert.deepEqual(api.sent[0], api.sent[1]);
  assert.equal(api.sent[0].supplied, true);
  assert.deepEqual(seen.rewards, [{ id: 1 }]);
  assert.equal(again.hidden, true);
  assert.equal(note.textContent, '');
});

test('a lost answer to a saved result asks for the stored reward', async () => {
  const { seen, note } = await postWith([offline, { ok: false, data: {}, error: 'already-submitted' }]);
  assert.equal(seen.saved, 1);
  assert.equal(note.textContent, '');
});

test('a server that stays silent leaves a Try again button that sends the same result', async () => {
  const { api, again, note } = await postWith([offline]);
  assert.equal(api.sent.length, 3);
  assert.equal(again.hidden, false);
  assert.equal(note.textContent, COPY.boardUnsent);
  api.submit = (entry) => {
    api.sent.push(entry);
    return Promise.resolve({ ok: true, data: {} });
  };
  again.click();
  await settle();
  await settle();
  assert.equal(api.sent.length, 4);
  assert.equal(again.hidden, true);
});

test('a refusal is final and is not sent again', async () => {
  const { api, note } = await postWith([{ ok: false, data: {}, error: 'bad-score' }]);
  assert.equal(api.sent.length, 1);
  assert.equal(note.textContent, COPY.boardRefused);
});
