import { giftOpening } from './giftscene.js';
import { COPY } from './copy.js';
import { node, pressButton } from './svgkit.js';
import { betaFileArt, frostFileArt, competitionsFileArt } from './shelffiles.js';
import { betaPage } from './betafile.js';
import { createDesk } from './frostdesk.js';
import { frostState, onFrostChange } from './frostevent.js';
import { frostShelfShown } from '../core/frostline.js';

// The events screen (Run FL2): a warehouse shelf of files, the Beta page and the Frost Line desk
const FADE_MS = 320; // one view to the next
const OPENING_MS = 1000; // the wrapped things dropping onto the desk, first visit of a session
const OPENED_KEY = 'arco.frostOpened'; // session key: the opening has played
const BEAMS = [[14.8, 0.95], [23, 1], [57, 0.5], [82, 0.4]]; // pools of light: place across the screen in percent, strength
const MOTES = 30; // dust in the beams

// Dust hanging in the light, each mote with its own slow path
function dust() {
  const layer = node('div', 'shelf-dust');
  for (let index = 0; index < MOTES; index++) {
    const mote = node('span', 'mote');
    const [beam] = BEAMS[index % BEAMS.length];
    const spread = ((index * 0.618) % 1 - 0.5) * 22;
    for (const [name, value] of Object.entries({ '--x': `${(beam + spread).toFixed(1)}%`, '--y': `${(8 + ((index * 0.755) % 1) * 78).toFixed(1)}%`, '--drift': `${(((index * 0.381) % 1) * 40 - 20).toFixed(0)}px`, '--time': `${(9 + ((index * 0.27) % 1) * 11).toFixed(1)}s`, '--wait': `${(-((index * 0.473) % 1) * 18).toFixed(1)}s`, '--size': `${(1.2 + ((index * 0.93) % 1) * 1.8).toFixed(1)}px` })) mote.style.setProperty(name, value);
    layer.append(mote);
  }
  return layer;
}

// The aisle: far racks, the steel unit, its two boards and the light from above
function aisle() {
  const back = node('div', 'shelf-scene');
  back.setAttribute('aria-hidden', 'true');
  back.append(node('div', 'shelf-far'), node('div', 'shelf-post is-left'), node('div', 'shelf-post is-right'));
  for (const place of ['top', 'bottom']) {
    const board = node('div', `shelf-board is-${place}`);
    board.append(node('div', 'shelf-surface'), node('div', 'shelf-lip'));
    back.append(board);
  }
  for (const [at, strength] of BEAMS) {
    const lamp = node('div', 'shelf-lamp');
    lamp.style.setProperty('--x', `${at}%`);
    lamp.style.setProperty('--strength', String(strength));
    lamp.append(node('span', 'lamp-beam'));
    back.append(lamp);
  }
  back.append(dust());
  return back;
}

// hooks: load(), reducedMotion(), ladder, exchange, gifts, badge, memory, pictures as the desk takes them; beta(): the Beta file's counts or null; frost(): the Frost Line file is out
export function setupFrostShelf({ reducedMotion = () => false, beta = async () => null, frost = () => frostShelfShown(frostState()), storage = globalThis.sessionStorage, ...hooks }) {
  const room = node('div', 'frost-room');
  room.hidden = true;
  room.setAttribute('role', 'dialog');
  room.setAttribute('aria-modal', 'true');
  room.setAttribute('aria-label', COPY.frostShelfTitle);
  const shelf = node('div', 'frost-pane frost-shelf');
  const paper = node('div', 'frost-pane frost-paper');
  const desk = createDesk({ ...hooks, reducedMotion, onShelf: () => showShelf(), onClose: () => close() });
  const panes = [shelf, paper, desk.element];
  for (const pane of panes) pane.hidden = true;
  room.append(...panes);
  document.body.append(room);
  let opener = null;
  let openedHere = false;

  function close() {
    room.hidden = true;
    desk.leave();
    window.removeEventListener('keydown', onKey, true);
    if (opener && opener.focus) opener.focus();
  }
  // Heard on the window first: the main menu behind keeps every key to itself
  function onKey(event) {
    // A gift's scene plays over the desk and takes the keys
    if (giftOpening()) return;
    event.stopPropagation();
    if (event.key !== 'Escape') return desk.key(event);
    event.preventDefault();
    if (!desk.element.hidden && desk.back()) return;
    if (!shelf.hidden) close();
    else showShelf();
  }

  // One file on the shelf: the button keeps still under the pointer, its drawing moves
  function fileOf(name, art, label, onOpen) {
    const file = onOpen ? pressButton(`shelf-file is-${name}`, undefined, onOpen) : node('div', `shelf-file is-${name}`);
    file.setAttribute('aria-label', label);
    // Nothing to open yet: a picture, out of reach of pointer and keyboard
    if (!onOpen) {
      file.setAttribute('role', 'img');
      file.classList.add('is-soon');
    }
    const body = node('span', 'file-body');
    body.append(art);
    file.append(node('span', 'file-shadow'), body);
    return file;
  }

  function drawShelf() {
    const top = node('div', 'shelf-row is-top');
    top.append(fileOf('beta', betaFileArt().svg, COPY.betaFileOpen, () => showBeta()));
    if (frost()) {
      const file = fileOf('frost', frostFileArt().svg, COPY.frostFileOpen, () => showDesk());
      if (frostState().preview) file.querySelector('.file-body').append(node('span', 'file-preview', COPY.frostPreview));
      top.append(file);
    }
    const bottom = node('div', 'shelf-row is-bottom');
    bottom.append(fileOf('competitions', competitionsFileArt().svg, COPY.competitionsLabel, null));
    shelf.replaceChildren(aisle(), top, bottom, pressButton('room-button room-back', COPY.shelfBack, close));
  }

  // Fades from the view on show to another
  function swap(to) {
    const from = panes.find((pane) => !pane.hidden && pane !== to);
    if (!from || reducedMotion()) {
      for (const pane of panes) pane.hidden = pane !== to;
      return;
    }
    from.classList.add('is-fading');
    setTimeout(() => {
      from.classList.remove('is-fading');
      for (const pane of panes) pane.hidden = pane !== to;
      to.classList.add('is-arriving');
      requestAnimationFrame(() => requestAnimationFrame(() => to.classList.remove('is-arriving')));
    }, FADE_MS);
  }

  // The opening plays in full once per session
  function firstOpening() {
    let seen = openedHere;
    try {
      seen = seen || storage.getItem(OPENED_KEY) === '1';
      storage.setItem(OPENED_KEY, '1');
    } catch {
      // no session storage: once per page
    }
    openedHere = true;
    return !seen && !reducedMotion();
  }

  async function showDesk() {
    if (!frost()) return;
    // On show at once: each thing on it fills as its answer comes
    desk.fill();
    if (firstOpening()) desk.playOpening(OPENING_MS, FADE_MS);
    swap(desk.element);
  }

  async function showBeta() {
    const stats = await Promise.resolve().then(beta).catch(() => null);
    paper.replaceChildren(betaPage(stats, () => showShelf(), { frost: frost() }));
    swap(paper);
  }

  function showShelf() {
    desk.leave();
    drawShelf();
    swap(shelf);
  }

  // desk: straight to the desk, as the top bar tab does
  function open({ from = null, desk: wantDesk = false } = {}) {
    const toDesk = wantDesk && frost();
    opener = from || document.activeElement;
    drawShelf();
    for (const pane of panes) pane.hidden = toDesk || pane !== shelf;
    room.hidden = false;
    window.addEventListener('keydown', onKey, true);
    const file = shelf.querySelector('.shelf-file.is-frost') || shelf.querySelector('.shelf-file.is-beta');
    if (file) file.focus({ preventScroll: true });
    if (toDesk) showDesk();
  }

  // The switch's answer may land while the shelf is open
  onFrostChange(() => {
    if (room.hidden) return;
    if (!shelf.hidden) drawShelf();
    else if (!desk.element.hidden && !frost()) showShelf();
  });

  return { open, close, isOpen: () => !room.hidden, showDesk };
}
