// On-screen controls: Undo, Redo, a zoom slider, Reset view, and buttons for what is held, for players without a wheel or shortcuts
import { CAMERA_ZOOM_MIN, CAMERA_ZOOM_MAX } from '../config.js';
import { COPY } from './copy.js';
import { readSetting, writeSetting } from './legend.js';

const STORE_KEY = 'arco.onscreenControls'; // on this device: 'on' or 'off'
const SHOWN_MODES = ['puzzle', 'arcology', 'generate']; // puzzle, Arcology and Sandbox screens
const SLIDER_STEPS = 200; // slider positions across the zoom range
const LOG_MIN = Math.log(CAMERA_ZOOM_MIN); // the slider moves in even zoom ratios, as the wheel does
const LOG_SPAN = Math.log(CAMERA_ZOOM_MAX) - LOG_MIN;
export const zoomToSlider = (zoom) => Math.round(((Math.log(zoom) - LOG_MIN) / LOG_SPAN) * SLIDER_STEPS);
export const sliderToZoom = (value) => Math.exp(LOG_MIN + (value / SLIDER_STEPS) * LOG_SPAN);

// The setting: device first, the account's value wins when signed in
export function createControlsSetting(api) {
  const listeners = [];
  let on = readSetting(STORE_KEY, 'off') === 'on';
  const apply = (next) => {
    if (next === on) return;
    on = next;
    writeSetting(STORE_KEY, on ? 'on' : 'off');
    for (const listener of listeners) listener(on);
  };
  const fromAccount = () => {
    const user = api.user();
    if (user && user.settings && typeof user.settings.onscreenControls === 'boolean') apply(user.settings.onscreenControls);
  };
  api.onChange(fromAccount);
  fromAccount();
  return {
    on: () => on,
    set(next) {
      apply(!!next);
      if (api.user()) api.saveSettings({ onscreenControls: on });
    },
    onChange: (listener) => listeners.push(listener),
  };
}

const button = (label, title) => {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'screen-control';
  element.textContent = label;
  element.title = title;
  element.setAttribute('aria-label', title);
  return element;
};
// Undo and Redo go through the same path as Ctrl+Z and Ctrl+Y
const press = (key, shiftKey = false) => window.dispatchEvent(new KeyboardEvent('keydown', { key, code: `Key${key.toUpperCase()}`, ctrlKey: true, shiftKey, bubbles: true, cancelable: true }));

// A shortcut key without Ctrl, for the buttons that stand in for one
const tapKey = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
// Buttons by what the player is doing: a held piece, a carried resident, a line being drawn, one selected piece
export const HELD_BUTTONS = { piece: ['turn', 'lower', 'higher', 'cancel'], resident: ['cancel'], line: ['bend', 'cancel'], selected: ['move'] };

// hands: held() names one of HELD_BUTTONS or null; move() picks up the selected piece
const TUTORIAL_SKIPS = ['lower', 'higher']; // held buttons whose keys the tutorial uses itself
// used(action): what the bar did to the camera, for the tutorial
// The bar at the bottom centre; hidden on other screens
export function setupScreenControls(app, rig, setting, hands = null) {
  const bar = document.createElement('div');
  bar.className = 'screen-controls';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', COPY.controlsBar);
  const undo = button('\u21B6', COPY.controlsUndo);
  const redo = button('\u21B7', COPY.controlsRedo);
  const zoom = document.createElement('input');
  zoom.type = 'range';
  zoom.className = 'screen-zoom';
  zoom.min = '0';
  zoom.max = String(SLIDER_STEPS);
  zoom.setAttribute('aria-label', COPY.controlsZoom);
  zoom.title = COPY.controlsZoom;
  const reset = button(COPY.controlsReset, COPY.controlsResetTitle);
  reset.classList.add('is-word');
  const word = (label, title, act) => {
    const element = button(label, title);
    element.classList.add('is-word', 'is-held');
    element.addEventListener('click', act);
    element.hidden = true;
    return element;
  };
  const held = {
    turn: word(COPY.controlsTurn, COPY.controlsTurnTitle, () => tapKey('r')),
    lower: word(COPY.controlsLower, COPY.controlsLowerTitle, () => tapKey('q')),
    higher: word(COPY.controlsHigher, COPY.controlsHigherTitle, () => tapKey('e')),
    bend: word(COPY.controlsBend, COPY.controlsBendTitle, () => tapKey('Backspace')),
    cancel: word(COPY.controlsCancel, COPY.controlsCancelTitle, () => tapKey('Escape')),
    move: word(COPY.controlsMove, COPY.controlsMoveTitle, () => hands.move()),
  };
  bar.append(undo, redo, zoom, reset, ...Object.values(held));
  let holding = null;
  function showHeld() {
    const now = (hands && hands.held()) || null;
    if (now === holding) return;
    holding = now;
    const guided = document.body.classList.contains('tutorial-on');
    for (const [id, element] of Object.entries(held)) element.hidden = !(HELD_BUTTONS[now] || []).includes(id) || (guided && TUTORIAL_SKIPS.includes(id));
    measure();
  }
  bar.hidden = true;
  document.body.append(bar);
  undo.addEventListener('click', () => press('z'));
  redo.addEventListener('click', () => press('y'));
  const used = (action) => hands && hands.used && hands.used(action);
  reset.addEventListener('click', () => {
    rig.home(false);
    used({ kind: 'home-view' });
  });
  let sliding = false;
  zoom.addEventListener('input', () => {
    sliding = true;
    rig.zoomTo(sliderToZoom(Number(zoom.value)));
  });
  zoom.addEventListener('change', () => {
    sliding = false;
    used({ kind: 'camera', gesture: 'zoom' });
  });
  // The wheel, a pinch or a glide moves the slider too
  let frame = 0;
  function follow() {
    frame = 0;
    if (bar.hidden) return;
    showHeld();
    if (!sliding) zoom.value = String(zoomToSlider(rig.zoom()));
    frame = requestAnimationFrame(follow);
  }
  // Bars docked at the bottom sit just above this one
  function measure() {
    if (!bar.hidden && bar.offsetHeight > 0) document.body.style.setProperty('--screen-controls-height', `${bar.offsetHeight}px`);
  }
  function refresh() {
    const shown = setting.on() && SHOWN_MODES.includes(app.mode) && !document.body.classList.contains('has-title');
    bar.hidden = !shown;
    document.body.classList.toggle('has-screen-controls', shown);
    measure();
    if (shown && !frame) follow();
  }
  setting.onChange(refresh);
  app.modeListeners.push(refresh);
  if (typeof MutationObserver === 'function') new MutationObserver(refresh).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-mode'] });
  refresh();
  return { refresh, element: bar };
}
