import { COPY } from './copy.js';
import { treatValues, treatRule } from './cards.js';
import { easternDate } from '../core/daily.js';
import { treatNeedsSupply } from '../core/festivedaily.js';

export const FESTIVE_TIP_KEY = 'arco.festiveTip'; // on this device: the last Daily whose tip was shown
const CHECK_MS = 200; // how often the tip looks for its card
const GAP_PX = 12; // space between the tip and what it points at
const EDGE_PX = 8; // the tip stays this far inside the window

// The festive piece on a Daily's tray, or null
export const festiveEntryOf = (puzzle) => (puzzle && Array.isArray(puzzle.tray) ? puzzle.tray.find((entry) => entry.festive) || null : null);

// Tip text for a piece, its numbers from the rules
export const festiveTipText = (fv, date = easternDate()) => `${COPY.festiveTips[fv].replace(/\{(\w+)\}/g, (match, name) => String(treatValues(fv)[name]))}${treatNeedsSupply(date) ? ` ${treatRule(fv, date)}` : ''}`;

// Where the tip goes beside a box: right of it, above it or below it
export function tipSpot(box, size, view) {
  const clamp = (value, most) => Math.max(EDGE_PX, Math.min(most - EDGE_PX, value));
  const midX = box.left + box.width / 2;
  const midY = box.top + box.height / 2;
  if (box.right + GAP_PX + size.width <= view.width - EDGE_PX) {
    const top = clamp(midY - size.height / 2, view.height - size.height);
    return { side: 'right', left: box.right + GAP_PX, top, point: midY - top };
  }
  const left = clamp(midX - size.width / 2, view.width - size.width);
  if (box.top - GAP_PX - size.height >= EDGE_PX) return { side: 'above', left, top: box.top - GAP_PX - size.height, point: midX - left };
  return { side: 'below', left, top: clamp(box.bottom + GAP_PX, view.height - size.height), point: midX - left };
}

// Once per Daily with milk or cookies on its tray: what the piece costs and brings
// daily(): the Daily on show or null; ready(): nothing covers it; cardOf(key): its tray card; tab: opens the tools on phones
export function setupFestiveTip({ storage, daily, ready, cardOf, tab, every = setInterval }) {
  let tip = null;
  let shownFor = null;
  let seen = null;
  let turnedTo = false;
  try {
    seen = storage.getItem(FESTIVE_TIP_KEY);
  } catch {
    // storage blocked: once per page
  }
  const close = () => {
    if (tip) tip.remove();
    tip = null;
    shownFor = null;
  };
  const drawn = (element) => !!element && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';

  // The card while it can be seen, else the tab that opens the tools
  function target(entry) {
    const card = cardOf(entry.key);
    if (drawn(card)) {
      if (!turnedTo) card.scrollIntoView({ block: 'nearest' });
      turnedTo = true;
      const box = card.getBoundingClientRect();
      const body = card.closest('.drawer-body');
      const frame = body ? body.getBoundingClientRect() : box;
      const top = Math.max(box.top, frame.top);
      const bottom = Math.min(box.bottom, frame.bottom);
      return bottom > top ? { left: box.left, right: box.right, width: box.width, top, bottom, height: bottom - top } : null;
    }
    return drawn(tab) ? tab.getBoundingClientRect() : null;
  }

  function make(entry) {
    tip = document.createElement('aside');
    tip.className = 'touch-tip festive-tip';
    tip.setAttribute('role', 'status');
    const text = document.createElement('p');
    text.textContent = festiveTipText(entry.festive);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'plain touch-tip-close';
    button.textContent = COPY.festiveTipClose;
    button.addEventListener('click', close);
    const row = document.createElement('div');
    row.className = 'touch-tip-row';
    row.append(button);
    tip.append(text, row);
    document.body.append(tip);
  }

  function check() {
    const puzzle = daily();
    const entry = festiveEntryOf(puzzle);
    if (!entry || !ready() || (tip && shownFor !== puzzle.id)) {
      if (tip) close();
      return;
    }
    if (!tip && seen === puzzle.id) return;
    const box = target(entry);
    if (tip) tip.hidden = !box;
    if (!box) return;
    if (!tip) {
      seen = puzzle.id;
      shownFor = puzzle.id;
      turnedTo = false;
      try {
        storage.setItem(FESTIVE_TIP_KEY, puzzle.id);
      } catch {
        // storage blocked: once per page
      }
      make(entry);
    }
    const spot = tipSpot(box, { width: tip.offsetWidth, height: tip.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
    tip.dataset.side = spot.side;
    tip.style.left = `${spot.left}px`;
    tip.style.top = `${spot.top}px`;
    tip.style.setProperty('--point', `${spot.point}px`);
  }
  every(check, CHECK_MS);
  return { check, close, isShown: () => !!tip };
}
