import { COPY } from './copy.js';
import { FESTIVE_RESIDENTS } from '../config.js';
import { FESTIVE_MODULE_IDS } from '../core/festive.js';
import { WINTER_CROP_IDS } from '../core/crops.js';
import { cropIcon, cropName } from './garden.js';
import { badgeSvg, pinLight } from './badgeart.js';
import { clipboardRows } from './ladderplay.js';
import { mountExchange, mountGifts } from './frostforms.js';

// The Frost Line shelf of magazine files and its desk (Run E1)
const FADE_MS = 420; // shelf to desk cross-fade
const PLAIN_FILES = 4; // blank files beside the Frost Line one
const FILE_TILTS = [-2.5, 1.5, -1, 2, 0.5]; // each file leans a little, degrees
const ITEM_TILTS = [-1.6, 1.2, -0.8, 1.8, -1.2, 0.9]; // desk items lie a little crooked, degrees
const SEED_PX = 28; // seed tin icon size
const BADGE_PX = 150; // the badge on the desk
const SVG_NS = 'http://www.w3.org/2000/svg';

// The badge as the desk shows it, before the server says it is earned
export const FROST_BADGE_VIEW = { id: 'frost-line', name: 'The Frost Line', art: 'frost-line', style: 'pin', colour: '#3d6f99' };

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// What the player has found: festive resident kinds with a name each, festive modules, winter seeds
export function foundOf(data) {
  const residents = new Map();
  for (const row of (data && data.residents) || []) {
    const record = row.record || row;
    if (record && FESTIVE_RESIDENTS[record.festive] && !residents.has(record.festive)) residents.set(record.festive, record.name);
  }
  const modules = new Set(((data && data.pieces) || []).map((piece) => piece.fv).filter((fv) => FESTIVE_MODULE_IDS.includes(fv)));
  const seeds = new Set((((data && data.crops) || {}).found || []).map((entry) => entry.crop).filter((crop) => WINTER_CROP_IDS.includes(crop)));
  return { residents, modules, seeds };
}

// A snowflake sticker for the file's spine
function snowflakeSvg(size) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('frost-sticker');
  const disc = document.createElementNS(SVG_NS, 'circle');
  for (const [name, value] of [['cx', 20], ['cy', 20], ['r', 18]]) disc.setAttribute(name, String(value));
  svg.append(disc);
  for (let arm = 0; arm < 3; arm++) {
    const angle = (arm / 3) * Math.PI;
    const [dx, dy] = [Math.cos(angle) * 11, Math.sin(angle) * 11];
    const line = document.createElementNS(SVG_NS, 'path');
    line.setAttribute('d', `M${(20 - dx).toFixed(1)} ${(20 - dy).toFixed(1)}L${(20 + dx).toFixed(1)} ${(20 + dy).toFixed(1)}`);
    svg.append(line);
  }
  return svg;
}

// One frame on the contact sheet: a found photo with its caption, or a silhouette
function frame(found, caption, sub) {
  const item = node('li', `frost-frame${found ? ' is-found' : ''}`);
  const photo = node('span', 'frost-photo');
  photo.setAttribute('aria-hidden', 'true');
  item.append(photo, node('span', 'frost-caption', found ? caption : COPY.frostUnknown));
  if (found && sub) item.append(node('span', 'frost-sub', sub));
  return item;
}

// A desk item: a titled sheet with its own class
function deskItem(className, title, index) {
  const item = node('section', `frost-item ${className}`);
  item.style.setProperty('--tilt', `${ITEM_TILTS[index % ITEM_TILTS.length]}deg`);
  item.append(node('h3', 'frost-item-title', title));
  return item;
}

// The clipboard: every rung with its state; play(row) for an open or finished one
export function clipboardList(view, play) {
  const out = [];
  if (!view || view.error) return [node('p', 'frost-placeholder', view && view.error === 'closed' ? COPY.ladderClosed : COPY.ladderFailed)];
  if (view.signedOut) return [node('p', 'frost-placeholder', COPY.ladderSignIn)];
  if (view.test) out.push(node('p', 'frost-note', COPY.ladderTestNote));
  if (view.closed) out.push(node('p', 'frost-note', view.states.length > 0 ? COPY.ladderEnded : COPY.ladderEndedNone));
  const list = node('ol', 'frost-rungs');
  for (const row of clipboardRows(view.states, !!view.closed)) {
    const item = node('li', `frost-rung is-${row.state}`);
    item.append(node('span', 'frost-rung-number', row.title), node('span', 'frost-rung-weather', row.weather));
    if (row.line) item.append(node('span', 'frost-rung-line', row.line));
    if (row.action) {
      const button = node('button', 'plain frost-rung-play', row.action);
      button.type = 'button';
      button.addEventListener('click', () => play(row));
      item.append(button);
    }
    list.append(item);
  }
  out.push(list);
  return out;
}

// The order form's count: snowflakes only show here; the explainer the first time
export function orderLines(view, explain) {
  const out = [];
  if (explain) out.push(node('p', 'frost-explainer', COPY.snowflakesExplainer));
  const count = !view || view.signedOut ? COPY.snowflakesSignIn : view.test ? COPY.snowflakesTest : view.error ? null : String(view.snowflakes || 0);
  if (count !== null) {
    const line = node('p', 'frost-flakes');
    line.append(node('span', 'frost-flakes-label', COPY.snowflakesLabel), node('span', 'frost-flakes-count', count));
    out.push(line);
  }
  return out;
}

// load(): {residents, pieces, crops} or null; reducedMotion(): no fade when true
// ladder: {load() the clipboard's view, play(row), explain() true the first time the order form shows}
// exchange: {load(), order(line)} and gifts: {load(), send(to, kind), open(gift)} (Run E4)
export function setupFrostShelf({ load, reducedMotion = () => false, ladder = null, exchange = null, gifts = null }) {
  const room = node('div', 'frost-room');
  room.hidden = true;
  room.setAttribute('role', 'dialog');
  room.setAttribute('aria-modal', 'true');
  room.setAttribute('aria-label', COPY.frostShelfTitle);
  const shelf = node('div', 'frost-shelf');
  const desk = node('div', 'frost-desk');
  desk.hidden = true;
  room.append(shelf, desk);
  document.body.append(room);
  let opener = null;

  const close = () => {
    room.hidden = true;
    document.removeEventListener('keydown', onKey);
    if (opener && opener.focus) opener.focus();
  };
  function onKey(event) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (!desk.hidden) showShelf();
    else close();
  }
  const closeButton = (label = COPY.frostClose) => {
    const button = node('button', 'plain frost-close', label);
    button.type = 'button';
    button.addEventListener('click', close);
    return button;
  };

  // The shelf: plain files and the cold blue Frost Line file
  function drawShelf() {
    const files = node('div', 'frost-files');
    for (let index = 0; index <= PLAIN_FILES; index++) {
      const tilt = `${FILE_TILTS[index % FILE_TILTS.length]}deg`;
      if (index !== 2) {
        const plain = node('span', 'frost-file is-plain');
        plain.setAttribute('aria-hidden', 'true');
        plain.style.setProperty('--tilt', tilt);
        files.append(plain);
        continue;
      }
      const file = node('button', 'frost-file is-frost');
      file.type = 'button';
      file.style.setProperty('--tilt', tilt);
      file.setAttribute('aria-label', COPY.frostFileOpen);
      const label = node('span', 'frost-file-label');
      label.append(node('span', 'frost-file-name', COPY.frostFileName), node('span', 'frost-file-edition', COPY.frostFileEdition));
      file.append(snowflakeSvg(34), label);
      file.addEventListener('click', () => showDesk());
      files.append(file);
    }
    shelf.replaceChildren(node('h2', 'frost-heading', COPY.frostShelfTitle), files, node('div', 'frost-plank'), closeButton());
  }

  // The desk from above: clipboard, order form, contact sheet, seed tin, gift tags and the badge
  function drawDesk(found, view = null, explain = false, shop = null, tagView = null) {
    const items = node('div', 'frost-items');
    const clipboard = deskItem('frost-clipboard', COPY.frostLadderTitle, 0);
    clipboard.append(...(ladder ? clipboardList(view, (row) => {
      close();
      ladder.play(row);
    }) : [node('p', 'frost-placeholder', COPY.frostLadderSoon)]));
    const order = deskItem('frost-order', COPY.frostExchangeTitle, 1);
    if (exchange && shop) {
      // The explainer shows on the first drawing only
      let first = explain;
      const form = node('div', 'frost-exchange');
      mountExchange(form, shop, { order: (line) => exchange.order(line), head: (current) => {
        const lines = orderLines(current, first);
        first = false;
        return lines;
      } });
      order.append(form);
    } else order.append(...(ladder ? [...orderLines(view, explain), node('p', 'frost-placeholder', COPY.frostExchangeSoon)] : [node('p', 'frost-placeholder', COPY.frostExchangeSoon)]));
    const sheet = deskItem('frost-contact', COPY.frostContactTitle, 2);
    const people = node('ul', 'frost-frames');
    for (const [id, kind] of Object.entries(FESTIVE_RESIDENTS)) people.append(frame(found.residents.has(id), kind.label, found.residents.get(id)));
    const pieces = node('ul', 'frost-frames is-modules');
    for (const fv of FESTIVE_MODULE_IDS) pieces.append(frame(found.modules.has(fv), COPY.festiveModuleNames[fv] || fv));
    sheet.append(node('p', 'frost-count', fillCount(COPY.frostContactResidents, found.residents.size, Object.keys(FESTIVE_RESIDENTS).length)), people,
      node('p', 'frost-count', fillCount(COPY.frostContactModules, found.modules.size, FESTIVE_MODULE_IDS.length)), pieces);
    const tin = deskItem('frost-tin', COPY.frostSeedTitle, 3);
    const seeds = node('ul', 'frost-seeds');
    for (const crop of WINTER_CROP_IDS) {
      const known = found.seeds.has(crop);
      const seed = node('li', `frost-seed${known ? ' is-found' : ''}`);
      if (known) seed.append(cropIcon(crop, SEED_PX));
      else seed.append(node('span', 'frost-seed-unknown', '?'));
      seed.append(node('span', 'frost-caption', known ? cropName(crop) : COPY.frostUnknown));
      seeds.append(seed);
    }
    tin.append(seeds);
    const tags = deskItem('frost-tags', COPY.frostTagsTitle, 4);
    if (gifts && tagView) {
      const form = node('div', 'frost-gifts');
      mountGifts(form, tagView, { send: (to, kind) => gifts.send(to, kind), open: (gift) => gifts.open(gift) });
      tags.append(form);
    } else tags.append(node('p', 'frost-placeholder', COPY.frostTagsSoon));
    const badge = deskItem('frost-badge', COPY.frostBadgeTitle, 5);
    const art = badgeSvg(FROST_BADGE_VIEW, { size: BADGE_PX });
    // The ice catches the light as the pointer moves over it
    badge.addEventListener('pointermove', (event) => {
      const box = art.getBoundingClientRect();
      if (box.width > 0) pinLight(art, Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)), Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)));
    });
    badge.append(art, node('p', 'frost-placeholder', COPY.frostBadgeNote));
    items.append(clipboard, order, sheet, tin, tags, badge);
    const back = node('button', 'plain frost-back', COPY.frostBack);
    back.type = 'button';
    back.addEventListener('click', () => showShelf());
    const foot = node('div', 'frost-desk-foot');
    foot.append(back, closeButton());
    desk.replaceChildren(node('h2', 'frost-heading', COPY.frostDeskTitle), items, foot);
  }

  const fillCount = (template, found, total) => template.replace('{found}', String(found)).replace('{total}', String(total));

  // Fades from one view to the other, or swaps at once with reduced motion
  function swap(from, to) {
    if (reducedMotion()) {
      from.hidden = true;
      to.hidden = false;
      return;
    }
    from.classList.add('is-fading');
    setTimeout(() => {
      from.hidden = true;
      from.classList.remove('is-fading');
      to.hidden = false;
      to.classList.add('is-arriving');
      requestAnimationFrame(() => requestAnimationFrame(() => to.classList.remove('is-arriving')));
    }, FADE_MS);
  }

  async function showDesk() {
    const safely = (work) => Promise.resolve().then(work).catch(() => null);
    const [data, view, shop, tagView] = await Promise.all([safely(load), ladder ? safely(() => ladder.load()) : null, exchange ? safely(() => exchange.load()) : null, gifts ? safely(() => gifts.load()) : null]);
    drawDesk(foundOf(data), view || (ladder ? { error: 'failed' } : null), !!ladder && !!view && !view.error && ladder.explain(), exchange ? shop || { error: 'failed' } : null, gifts ? tagView || { error: 'failed' } : null);
    swap(shelf, desk);
  }

  function showShelf() {
    swap(desk, shelf);
  }

  // desk: straight to the desk, as the top bar tab does
  function open({ from = null, desk: toDesk = false } = {}) {
    opener = from || document.activeElement;
    drawShelf();
    shelf.hidden = false;
    desk.hidden = true;
    room.hidden = false;
    document.addEventListener('keydown', onKey);
    const file = shelf.querySelector('.frost-file.is-frost');
    if (file) file.focus();
    if (toDesk) showDesk();
  }

  return { open, close, isOpen: () => !room.hidden, showDesk };
}
