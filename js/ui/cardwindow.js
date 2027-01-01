import { COPY } from './copy.js';

// A long card list drawn a few rows at a time: what fills the screen plus a row, then more as its end comes into view
const ROW_PX = 190; // a card row with its gap, roughly
const COLUMN_PX = 130; // a card column with its gap, for a list not laid out yet
const GROW_ROWS = 4; // rows added each time the end is near

// Columns the list has now, or a guess while it is hidden
function columnsOf(list) {
  const laid = globalThis.getComputedStyle && list.clientWidth > 0 ? getComputedStyle(list).gridTemplateColumns.split(' ').filter((track) => parseFloat(track) > 0).length : 0;
  return laid > 0 ? laid : Math.max(2, Math.ceil(Math.min(globalThis.innerWidth || 0, 760) / COLUMN_PX));
}

// Cards put in place of the same residents' old ones, the keyboard focus kept
export function swapCards(list, cards) {
  const old = new Map([...list.children].map((card) => [card.dataset.id, card]));
  for (const card of [...cards]) {
    const before = old.get(card.dataset.id);
    if (!before) continue;
    const focused = globalThis.document.activeElement === before;
    before.replaceWith(card);
    if (focused && card.focus) card.focus({ preventScroll: true });
  }
}

// draw(items, from): puts the cards of these items in the list; from above 0 adds them after the ones there
// more(): true while the server has further items; fetchMore() asks for them
export function cardWindow(list, draw, { more = () => false, fetchMore = async () => {} } = {}) {
  let items = [];
  let shown = 0;
  let key = null;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'plain show-more';
  button.textContent = COPY.showMore;
  button.hidden = true;
  button.addEventListener('click', () => grow());
  const watcher = globalThis.IntersectionObserver ? new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) grow();
  }) : null;
  // Without a watcher nothing would add the rest, so everything is drawn
  const screenful = (columns) => (watcher ? columns * (Math.ceil(globalThis.innerHeight / ROW_PX) + 1) : Infinity);

  // The row before the last one starts the next step, so the end is rarely seen
  function watch() {
    if (!button.parentNode && list.parentNode && list.after) list.after(button);
    button.hidden = shown >= items.length && !more();
    if (!watcher) return;
    watcher.disconnect();
    if (button.hidden) return;
    const near = list.children[Math.max(0, list.children.length - columnsOf(list) - 1)];
    if (near) watcher.observe(near);
    watcher.observe(button);
  }
  function extend(count) {
    const from = shown;
    shown = Math.min(items.length, Math.max(shown, count));
    if (shown > from) draw(items.slice(from, shown), from);
    watch();
  }
  function grow() {
    if (shown < items.length) extend(shown + columnsOf(list) * GROW_ROWS);
    else if (more()) fetchMore();
  }
  return {
    // The whole list again; a new key (another filter or sort) goes back to the first screen
    show(next, nextKey = '') {
      if (key !== nextKey || shown === 0) shown = screenful(columnsOf(list));
      // A list shown to its end takes in the next few that join it
      else if (shown >= items.length) shown = Math.max(shown + Math.min(next.length - items.length, columnsOf(list) * GROW_ROWS), screenful(columnsOf(list)));
      key = nextKey;
      items = next;
      shown = Math.min(shown, items.length) || 0;
      draw(items.slice(0, shown), 0);
      watch();
    },
    // Draws far enough for one item to have its card
    cover(index) {
      if (index >= shown) extend(index + columnsOf(list));
    },
    shown: () => items.slice(0, shown),
    hide(hidden) {
      button.hidden = hidden || (shown >= items.length && !more());
    },
  };
}
