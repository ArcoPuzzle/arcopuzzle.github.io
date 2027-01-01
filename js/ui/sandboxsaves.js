import { SANDBOX_SLOTS } from '../config.js';
import { COPY } from './copy.js';
import { confirmAt } from './confirm.js';
import { packSave, readSave } from '../core/sandboxsaves.js';

const DAY = { month: 'short', day: 'numeric' }; // save date on a slot
const WHEN = { ...DAY, hour: 'numeric', minute: '2-digit' }; // save time in its tooltip
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name]));

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// Saved builds: the account's Sandbox slots
// hooks: api, signIn(), build() the build on the plinth, open(build) puts one there
export function setupSandboxSaves(app, { api, signIn, build, open }) {
  const list = document.querySelector('#sandboxSlots');
  const status = document.querySelector('#sandboxSaveStatus');
  let slots = new Map(); // slot to {modules, saved}
  let ready = false;
  let busy = false;
  let current = null; // slot this build was opened from or saved to

  const errorText = (error) => COPY.sandboxSaveErrors[error] || COPY.sandboxSaveErrors.server;
  const countText = (count) => fill(count === 1 ? COPY.sandboxSlotPiece : COPY.sandboxSlotPieces, { count });

  // One thing at a time; buttons wait for the answer
  async function run(work, working) {
    if (busy) return;
    busy = true;
    status.textContent = working;
    render();
    try {
      status.textContent = await work();
    } catch {
      status.textContent = errorText('server');
    } finally {
      busy = false;
      render();
    }
  }

  async function save(slot, button) {
    const packed = packSave(build());
    if (packed.modules.length === 0) {
      status.textContent = COPY.sandboxNothingToSave;
      return;
    }
    // The slot this build came from is saved over without asking
    if (slots.has(slot) && slot !== current && !(await confirmAt(button, fill(COPY.sandboxConfirmSave, { slot }), COPY.sandboxSlotSave))) return;
    await run(async () => {
      const result = await api.saveSandbox(slot, packed);
      if (!result.ok) return errorText(result.error);
      slots.set(slot, { modules: packed.modules.length, saved: result.data.saved });
      current = slot;
      return fill(COPY.sandboxSaved, { slot });
    }, COPY.sandboxSaving);
  }

  async function load(slot, button) {
    if (build().modules.length > 0 && !(await confirmAt(button, COPY.sandboxConfirmOpen, COPY.sandboxSlotOpen))) return;
    await run(async () => {
      const result = await api.sandboxBuild(slot);
      if (!result.ok) return errorText(result.error);
      const found = readSave(result.data.build);
      if (!found) return COPY.sandboxUnreadable;
      if (app.mode !== 'generate') return '';
      open(found);
      current = slot;
      return found.dropped > 0 ? fill(COPY.sandboxOpenedPart, { count: found.dropped }) : fill(COPY.sandboxOpened, { slot });
    }, COPY.sandboxOpening);
  }

  async function clear(slot, button) {
    if (!(await confirmAt(button, fill(COPY.sandboxConfirmDelete, { slot })))) return;
    await run(async () => {
      const result = await api.clearSandbox(slot);
      if (!result.ok) return errorText(result.error);
      slots.delete(slot);
      if (current === slot) current = null;
      return fill(COPY.sandboxDeleted, { slot });
    }, '');
  }

  function press(text, label, onPress, off = false) {
    const button = node('button', 'plain', text);
    button.type = 'button';
    button.disabled = busy || off;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => onPress(button));
    return button;
  }

  function render() {
    if (!api.user()) {
      const row = node('li', 'sandbox-slot is-note');
      row.append(node('p', 'hint', fill(COPY.sandboxSavesSignIn, { count: SANDBOX_SLOTS })), press(COPY.sandboxSignIn, COPY.sandboxSignIn, () => signIn()));
      list.replaceChildren(row);
      return;
    }
    list.replaceChildren(...Array.from({ length: SANDBOX_SLOTS }, (unused, index) => {
      const slot = index + 1;
      const held = slots.get(slot);
      const name = fill(COPY.sandboxSlot, { slot });
      const row = node('li', `sandbox-slot${current === slot ? ' is-current' : ''}`);
      const words = node('div', 'sandbox-slot-words');
      words.append(node('strong', '', name), node('small', '', held ? new Date(held.saved).toLocaleDateString('en-US', DAY) : ready ? COPY.sandboxSlotEmpty : ''));
      if (held) words.title = `${countText(held.modules)}, ${new Date(held.saved).toLocaleString('en-US', WHEN)}`;
      const actions = node('div', 'sandbox-slot-actions');
      actions.append(press(COPY.sandboxSlotSave, `${COPY.sandboxSlotSave}, ${name}`, (button) => save(slot, button), !ready), press(COPY.sandboxSlotOpen, `${COPY.sandboxSlotOpen}, ${name}`, (button) => load(slot, button), !held), press('×', `${COPY.sandboxSlotDelete}, ${name}`, (button) => clear(slot, button), !held));
      row.append(words, actions);
      return row;
    }));
  }

  // What each slot holds, asked once per account when the Sandbox opens, again after a failure
  let asking = false;
  async function refresh() {
    const user = api.user();
    render();
    if (!user || ready || asking) return;
    asking = true;
    const result = await api.sandboxSaves();
    asking = false;
    if (!api.user() || api.user().id !== user.id) return;
    if (result.ok) {
      slots = new Map(result.data.slots.map(({ slot, ...held }) => [slot, held]));
      ready = true;
      status.textContent = '';
    } else status.textContent = errorText(result.error);
    render();
  }

  app.modeListeners.push((mode) => mode === 'generate' && refresh());
  let player = api.user() ? api.user().id : null;
  api.onChange((user) => {
    const next = user ? user.id : null;
    if (next === player) return;
    player = next;
    slots = new Map();
    ready = false;
    current = null;
    status.textContent = '';
    render();
    if (app.mode === 'generate') refresh();
  });
  render();

  return {
    refresh,
    // A fresh generated structure belongs to no slot
    leave() {
      if (current === null) return;
      current = null;
      render();
    },
  };
}
