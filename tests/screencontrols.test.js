import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMERA_ZOOM_MIN, CAMERA_ZOOM_MAX } from '../js/config.js';

const store = new Map();
globalThis.localStorage = { getItem: (key) => (store.has(key) ? store.get(key) : null), setItem: (key, value) => store.set(key, String(value)) };
const { zoomToSlider, sliderToZoom, createControlsSetting } = await import('../js/ui/screencontrols.js');

test('the zoom slider spans the wheel range, both ways', () => {
  assert.equal(zoomToSlider(CAMERA_ZOOM_MIN), 0);
  assert.equal(zoomToSlider(CAMERA_ZOOM_MAX), 200);
  assert.ok(Math.abs(sliderToZoom(0) - CAMERA_ZOOM_MIN) < 1e-9);
  assert.ok(Math.abs(sliderToZoom(200) - CAMERA_ZOOM_MAX) < 1e-9);
  for (const zoom of [0.5, 1, 2.5, 6]) assert.ok(Math.abs(sliderToZoom(zoomToSlider(zoom)) / zoom - 1) < 0.02, `${zoom}`);
});

test('on-screen controls start off, are kept on the device, and follow the account when signed in', () => {
  let user = null;
  const listeners = [];
  const saved = [];
  const api = { user: () => user, onChange: (listener) => listeners.push(listener), saveSettings: (settings) => saved.push(settings) };
  const setting = createControlsSetting(api);
  assert.equal(setting.on(), false, 'off by default');
  setting.set(true);
  assert.equal(store.get('arco.onscreenControls'), 'on');
  assert.deepEqual(saved, [], 'signed out: device only');
  user = { settings: { onscreenControls: false } };
  for (const listener of listeners) listener();
  assert.equal(setting.on(), false, 'the account wins on sign in');
  setting.set(true);
  assert.deepEqual(saved, [{ onscreenControls: true }]);
  assert.equal(createControlsSetting({ user: () => null, onChange() {}, saveSettings() {} }).on(), true, 'a reload keeps it');
});

// Ken, Run T6C: the pipe-cutting bar sits just above the on-screen controls whenever they show
test('with the on-screen controls on, the wire bar is lifted above them by their measured height', async () => {
  const { installFakeDom } = await import('./fakedom.js');
  const { readFileSync } = await import('node:fs');
  installFakeDom();
  globalThis.requestAnimationFrame = () => 1;
  Object.defineProperty(Object.getPrototypeOf(document.body), 'offsetHeight', { configurable: true, get() { return this.className === 'screen-controls' ? 41 : 0; } });
  const { setupScreenControls } = await import('../js/ui/screencontrols.js');
  setupScreenControls({ mode: 'puzzle', modeListeners: [] }, { zoom: () => 1 }, { on: () => true, onChange() {} });
  assert.ok(document.body.classList.contains('has-screen-controls'));
  assert.equal(document.body.style['--screen-controls-height'], '41px');
  const css = readFileSync(new URL('../css/arco.css', import.meta.url), 'utf8');
  assert.ok(css.includes('body.has-screen-controls .wire-bar { bottom: calc((var(--gap) + var(--screen-controls-height, 38px)) / var(--ui) + var(--gap)); }'));
});

test('the bar offers Turn, Cancel, Undo bend and Move only while they apply, through the usual keys (Run L1B)', async () => {
  const { installFakeDom } = await import('./fakedom.js');
  installFakeDom();
  let frame = null;
  globalThis.requestAnimationFrame = (run) => { frame = run; return 1; };
  globalThis.KeyboardEvent = class { constructor(type, init) { Object.assign(this, { type }, init); } };
  const keys = [];
  window.dispatchEvent = (event) => keys.push(event.key);
  let held = null;
  let moved = 0;
  const { setupScreenControls } = await import('../js/ui/screencontrols.js');
  const { element } = setupScreenControls({ mode: 'puzzle', modeListeners: [] }, { zoom: () => 1 }, { on: () => true, onChange() {} }, { held: () => held, move: () => { moved++; } });
  const shown = () => element.querySelectorAll('.is-held').filter((button) => !button.hidden);
  const now = (state) => { held = state; frame(); return shown().map((button) => button.textContent); };
  assert.deepEqual(now(null), []);
  assert.deepEqual(now('piece'), ['Turn', 'Lower', 'Higher', 'Cancel']);
  for (const button of shown()) button.click();
  assert.deepEqual(keys, ['r', 'q', 'e', 'Escape']);
  assert.deepEqual(now('line'), ['Undo bend', 'Cancel']);
  shown()[0].click();
  assert.equal(keys.at(-1), 'Backspace');
  assert.deepEqual(now('resident'), ['Cancel']);
  assert.deepEqual(now('selected'), ['Move']);
  shown()[0].click();
  assert.equal(moved, 1);
});
