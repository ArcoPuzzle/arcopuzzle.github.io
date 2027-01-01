import { COPY } from './copy.js';
import { makeThumb } from './collection.js';
import { sandboxTray, drawnLamps, sandboxStamp } from '../core/sandboxtray.js';
import { meshKey } from '../core/amenityfit.js';
import { variantKey } from '../core/grid.js';

const MODE = 'generate'; // the Sandbox's screen mode
const PICTURE_BATCH = 6; // card pictures built at a time, ahead of waiting builds
export const trayInputs = () => [...document.querySelectorAll('input[name="arcologyTray"]')];
const tabNow = () => (trayInputs().find((input) => input.checked) || { value: 'basic' }).value;

// The Sandbox's Build tray: basic and decor pieces, then everything the account owns or has saved
// hooks: api, builder, collectionPanel, moduleView, lampsChanged()
export function setupSandboxTray(app, { api, builder, collectionPanel, moduleView, lampsChanged = () => {} }) {
  let owned = [];
  let saved = [];
  let tray = [];
  let ownedKeys = new Set();
  const thumbs = new Map(); // picture by mesh key
  const asked = new Set();

  builder.setRules({ stamp: sandboxStamp(() => ownedKeys) });

  const emptyText = (tab) => {
    if (tray.some((entry) => entry.tab === tab)) return COPY.sandboxNoMatch;
    if (!api.user()) return COPY.sandboxSignedOut;
    return tab === 'amenities' ? COPY.sandboxNoAmenities : COPY.sandboxNoOwned;
  };

  // Pictures for the tab on show only, a few at a time so they appear as they are built
  let picturing = false;
  async function picture() {
    if (picturing) return;
    picturing = true;
    try {
      for (;;) {
        const wanted = app.mode === MODE ? tray.filter((entry) => entry.tab === tabNow() && !entry.thumb && !asked.has(meshKey(entry.look))).slice(0, PICTURE_BATCH) : [];
        if (wanted.length === 0) return;
        for (const entry of wanted) asked.add(meshKey(entry.look));
        await moduleView.prepare(wanted.map((entry) => entry.look), { first: true }).catch(() => {});
        for (const entry of wanted) {
          const key = meshKey(entry.look);
          const part = moduleView.partOf(key);
          if (part) thumbs.set(key, makeThumb(part, entry.look));
        }
        for (const entry of tray) entry.thumb = thumbs.get(meshKey(entry.look)) || entry.thumb;
        builder.refreshCards();
      }
    } finally {
      picturing = false;
    }
  }

  function rebuild() {
    const pictures = new Map(saved.map((entry) => [entry.key, entry.thumb]));
    tray = sandboxTray({ owned, saved }).map((entry) => ({ ...entry, thumb: thumbs.get(meshKey(entry.look)) || (entry.saved && pictures.get(entry.key)) || '' }));
    ownedKeys = new Set(tray.filter((entry) => entry.rarity).map((entry) => entry.key));
    builder.setSandbox(tray, emptyText);
    picture();
  }

  // The account's pieces, asked again each time the Sandbox opens; a failed ask keeps the last list
  let asking = 0;
  async function load() {
    const token = ++asking;
    const user = api.user();
    if (!user) {
      owned = [];
      rebuild();
      return;
    }
    const result = await api.ownedList();
    if (token !== asking || !api.user() || api.user().id !== user.id || !result.ok) return;
    owned = result.data.pieces || [];
    rebuild();
    lampsChanged();
  }

  // Amenities is a Sandbox tab only
  function fitTabs(mode) {
    const inputs = trayInputs();
    const basic = inputs.find((input) => input.value === 'basic');
    if (mode !== MODE && tabNow() === 'amenities' && basic) basic.checked = true;
  }

  for (const input of trayInputs()) input.addEventListener('change', picture);
  collectionPanel.onChange((list) => {
    saved = list;
    rebuild();
  });
  // First among the mode listeners, so no other screen draws a tray with the wrong tab
  app.modeListeners.unshift(fitTabs);
  app.modeListeners.push((mode) => {
    if (mode === MODE) load();
    picture();
  });
  let player = api.user() ? api.user().id : null;
  api.onChange((user) => {
    const next = user ? user.id : null;
    if (next === player) return;
    player = next;
    owned = [];
    rebuild();
    if (app.mode === MODE) load();
  });

  return {
    load,
    lamps: (modules) => drawnLamps(modules, tray),
    owns: (instance) => !!instance && ownedKeys.has(variantKey(instance)),
  };
}
