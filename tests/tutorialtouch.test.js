import test from 'node:test';
import assert from 'node:assert/strict';
import { BASICS_TUTORIAL } from '../js/tutorial/basics.js';
import { createTutorialRun, flattenChapters } from '../js/tutorial/engine.js';
import { createTouchGestures } from '../js/tutorial/gestures.js';
import { textOf, actOf, noteOf, demoOf } from '../js/tutorial/words.js';
import { SKIP_AFTER_MS } from '../js/tutorial/pace.js';
import { createInputMode } from '../js/ui/inputmode.js';
import { TUTOR_COPY } from '../js/ui/tutorialcopy.js';

const MOUSE_WORDS = /\b(click|hover|press|wheel|right drag|scroll|shift|key)\b/i; // words that ask for a mouse or a key
const steps = flattenChapters(BASICS_TUTORIAL.chapters);
const quietClock = { now: () => 0, setTimeout: () => 0, clearTimeout: () => {} };

test('one finger turns the camera, two move or zoom it, and a tap is neither', () => {
  const fingers = createTouchGestures();
  fingers.down(1, 100, 100);
  assert.deepEqual(fingers.lift(1), [], 'a tap');
  fingers.down(1, 100, 100);
  fingers.move(1, 140, 104);
  assert.deepEqual(fingers.lift(1), ['rotate']);
  fingers.down(1, 100, 100);
  fingers.down(2, 180, 100);
  for (const y of [120, 150]) {
    fingers.move(1, 100, y);
    fingers.move(2, 180, y);
  }
  assert.deepEqual(fingers.lift(1), ['pan']);
  assert.deepEqual(fingers.lift(2), []);
  fingers.down(1, 100, 100);
  fingers.down(2, 180, 100);
  fingers.move(1, 70, 100);
  fingers.move(2, 210, 100);
  assert.deepEqual(fingers.lift(2), ['zoom']);
});

test('on touch no step asks for a mouse or a key, in its words or its demo', () => {
  for (const step of steps) {
    const note = noteOf(step, true);
    for (const text of [textOf(step, true), actOf(step, true), note ? note.text : '']) {
      assert.ok(!MOUSE_WORDS.test(text), `${step.chapterId}: ${text}`);
      assert.ok(!/[{}\u2013\u2014]/.test(text), text);
    }
    assert.ok(textOf(step, true).length <= 90, textOf(step, true));
    if (step.mode !== 'do') continue;
    assert.ok(step.touchAct && step.touchAct.length <= 50, `${step.chapterId}: ${step.act} has touch words`);
    assert.ok(!demoOf(step, true).some((move) => move.key || move.drag), `${step.chapterId}: ${step.touchAct}`);
  }
  for (const text of [TUTOR_COPY.identBannerTouch, ...Object.values(TUTOR_COPY.ident.touch)]) assert.ok(!MOUSE_WORDS.test(text), text);
});

test('the pan step names Shift + drag, which a trackpad can do', () => {
  const pan = steps.find((step) => step.wait && step.wait.action && step.wait.action.gesture === 'pan');
  assert.match(actOf(pan, false), /^Shift \+ drag/);
});

test('the input in use follows the last press; made-up keys from on-screen buttons do not count', () => {
  const on = {};
  const mode = createInputMode({ target: { addEventListener: (type, run) => { on[type] = run; } } });
  const heard = [];
  mode.onChange((touch) => heard.push(touch));
  assert.equal(mode.touch(), false);
  on.pointerdown({ pointerType: 'touch' });
  on.keydown({ isTrusted: false });
  on.pointermove({ pointerType: 'mouse', movementX: 0, movementY: 0 });
  assert.equal(mode.touch(), true);
  on.pointermove({ pointerType: 'mouse', movementX: 3, movementY: 0 });
  on.pointerdown({ pointerType: 'touch' });
  on.keydown({ isTrusted: true });
  assert.deepEqual(heard, [true, false, true, false]);
});

test('Skip this step passes any hands-on step with its outcome, and the steps joined to it', () => {
  assert.equal(SKIP_AFTER_MS, 20000);
  for (const step of steps.filter((entry) => entry.mode === 'do')) {
    const applied = [];
    const run = createTutorialRun({ chapters: BASICS_TUTORIAL.chapters, clock: quietClock, scene: { snapshot: () => ({}), restore: () => {}, apply: (op) => applied.push(op) } });
    run.start(step.index);
    applied.length = 0;
    assert.equal(run.skip(), true);
    const now = run.state();
    assert.ok(now.index > step.index && !now.step.joined, `${step.chapterId}: ${step.act}`);
    assert.ok(now.done.has(step.index));
    for (const op of step.result || []) assert.ok(applied.includes(op), `${step.chapterId}: ${op.op}`);
  }
  const run = createTutorialRun({ chapters: BASICS_TUTORIAL.chapters, clock: quietClock, scene: { snapshot: () => ({}), restore: () => {}, apply: () => {} } });
  run.start(0);
  assert.equal(run.skip(), false, 'a step that only reads has Next');
});
