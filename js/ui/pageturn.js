import { node } from './svgkit.js';

// One leaf of a magazine turning over between two spreads, always lifting towards the reader
const COVER_SHAPE = 400 / 540; // cover width over height
const copyOf = (sheets) => {
  const copy = sheets.cloneNode(true);
  copy.classList.remove('is-under');
  for (const card of copy.querySelectorAll('.cat-order-layer')) card.remove();
  // The cover fills its page; the book is narrowed to match while it is shut
  if (copy.classList.contains('is-cover')) for (const art of copy.querySelectorAll('.exchange-cover')) art.setAttribute('preserveAspectRatio', 'none');
  return copy;
};
const isCover = (sheets) => sheets.classList.contains('is-cover');

// Which half of which spread each part shows: what lies still, and the two sides of the leaf
export function leafParts(on) {
  return on
    ? { left: ['old', 'left'], right: ['new', 'right'], front: ['old', 'right'], back: ['new', 'left'] }
    : { left: ['new', 'left'], right: ['old', 'right'], front: ['old', 'left'], back: ['new', 'right'] };
}

// from, to: spreads already drawn; to is hidden under the turn until the leaf lands
// onLand() runs when the leaf is down
export function turnPage(magazine, from, to, on, { copy = copyOf, onLand = () => {} } = {}) {
  const spreads = { old: from, new: to };
  const half = (className, [which, side]) => {
    const box = node('div', `${className} shows-${side}`);
    const view = node('div', 'turn-view');
    view.append(copy(spreads[which]));
    box.append(view);
    return box;
  };
  const parts = leafParts(on);
  const stage = node('div', `mag-turning is-${on ? 'on' : 'back'}`);
  stage.setAttribute('aria-hidden', 'true');
  stage.setAttribute('inert', '');
  const book = node('div', 'turn-book');
  // Nothing lies to the left of a shut cover
  if (!isCover(spreads[parts.left[0]])) book.append(half('turn-half is-left', parts.left));
  book.append(half('turn-half is-right', parts.right));
  const leaf = node('div', 'turn-leaf');
  leaf.append(half('turn-face is-front', parts.front), half('turn-face is-back', parts.back));
  book.append(leaf);
  stage.append(book);
  to.classList.add('is-under');
  magazine.append(stage);
  if (isCover(from) || isCover(to)) {
    stage.classList.add(isCover(from) ? 'is-opening' : 'is-shutting');
    stage.style.setProperty('--cover-scale', String(stage.offsetWidth ? (stage.offsetHeight * COVER_SHAPE) / (stage.offsetWidth / 2) : 1));
  }
  leaf.addEventListener('animationend', (event) => {
    if (event.target !== leaf) return;
    stage.remove();
    to.classList.remove('is-under');
    onLand();
  });
  return stage;
}
