import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';
import { SUBMIT_CHECK_PERCENT } from '../js/config.js';
import { asksBeforeSubmit } from '../js/core/puzzleplay.js';
import { BASICS_LESSONS } from '../js/tutorial/basics.js';
import { COPY } from '../js/ui/copy.js';
import { TUTOR_COPY } from '../js/ui/tutorialcopy.js';
import { HELP_PAGES } from '../js/ui/helppages.js';

// New-player walkthrough fixes (Run M14)
installFakeDom();
const { setupTutorial } = await import('../js/ui/tutorial.js');
const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');

test('a first ranked Daily far below par asks before it goes on the board; later, unranked and Infinite never ask', () => {
  const daily = { kind: 'daily', ranked: true };
  assert.equal(asksBeforeSubmit(daily, 0, false), true, 'an untouched Daily');
  assert.equal(asksBeforeSubmit(daily, SUBMIT_CHECK_PERCENT - 1, false), true);
  assert.equal(asksBeforeSubmit(daily, SUBMIT_CHECK_PERCENT, false), false);
  assert.equal(asksBeforeSubmit(daily, 0, true), false, 'a second try today never asks');
  assert.equal(asksBeforeSubmit({ kind: 'daily', ranked: false }, 0, false), false, 'a past Daily is not ranked');
  assert.equal(asksBeforeSubmit({ kind: 'infinite', ranked: false }, 0, false), false);
  assert.equal(asksBeforeSubmit(null, 0, false), false);
  assert.ok(COPY.confirmLowSubmit.includes('{percent}') && COPY.confirmLowSubmitOk);
  const source = read('js/arco.js');
  assert.ok(source.includes('asksBeforeSubmit(app.game, report.score.percent, dailyDone())'), 'Submit runs the check');
});

test('the first-Daily explainer waits for the fresh Daily count instead of reading the one a submit cleared', () => {
  const source = read('js/arco.js');
  const reward = source.slice(source.indexOf('onReward: (reward, game) => {'), source.indexOf('submission: (puzzle, layout)'));
  assert.ok(!reward.includes('firstDaily.maybeShow()'), 'not on the reward, when the count is still empty');
  const posted = source.slice(source.indexOf('onPosted: async () => {'), source.indexOf('onReward: (reward, game) => {'));
  assert.ok(posted.indexOf('await loadAccountDailies()') < posted.indexOf('firstDaily.maybeShow()'), 'after the count is read again');
  assert.ok(COPY.firstDailyLine1.includes('Collection'), 'it says the application also waits in the Collection');
});

test('the How to play menu keeps the head note until the water lesson has been opened', () => {
  const show = (states) => {
    const menu = setupTutorial({ hooks: { lessons: { list: () => BASICS_LESSONS.map((lesson) => ({ ...lesson, topics: lesson.chapters })), state: (index) => states[index], start: () => {} } } });
    menu.show();
    const note = document.querySelector('.lesson-sheet .lesson-note');
    const text = note ? note.textContent : null;
    document.querySelector('.lesson-sheet .sheet-close').click();
    return text;
  };
  assert.equal(show(['new', 'new', 'new', 'new']), null, 'a new player sees no head note');
  assert.equal(show(['done', 'done', 'started', 'new']), TUTOR_COPY.howTo.head);
  assert.equal(show(['done', 'done', 'done', 'done']), TUTOR_COPY.howTo.head);
});

test('first screens: Sign up in view on short screens, open drawers, and copy that says what to do', () => {
  const title = read('css/title.css');
  assert.match(title, /--title-rest: \d+px;/, 'the menu keeps its height');
  assert.match(title, /\.title-art-wrap \{ flex: none; width: max\(var\(--title-art-least\), min\(var\(--title-art-width\), 82%, \(100dvh [^;]*var\(--title-rest\)[^;]*var\(--title-art-shape\)\)\); \}/, 'the drawn title takes only the height left over');
  const html = read('index.html');
  assert.match(html, /id="residentsDrawer" data-drawer-key="arco\.drawer\.residents" data-drawer-default="open"/);
  assert.match(html, /id="buildDrawer" data-drawer-key="arco\.drawer\.build" data-drawer-default="open"/);
  assert.match(read('css/profile.css'), /\.arcology-help \.tutorial-text \{ height: auto; min-height:/, 'a long Arcology card is never cut');
  assert.ok(COPY.signText.includes('Click'), 'the signature sheet says how to pick');
  assert.notEqual(TUTOR_COPY.offer.start, 'Start', 'the welcome button is not a second plain Start beside the Daily card');
  const controls = HELP_PAGES.find((page) => page.id === 'start').sections.find((section) => section.id === 'controls').text.join(' ');
  assert.ok(controls.includes('Settings') && !controls.includes('The controls in the bottom right undo'), 'on-screen buttons are named as a setting');
});
