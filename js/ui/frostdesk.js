import { COPY } from './copy.js';
import { dressEventCard } from './eventcard.js';
import { DESK_ITEMS, FESTIVE_RESIDENTS, FROST_LINE } from '../config.js';
import { FESTIVE_MODULE_IDS } from '../core/festive.js';
import { WINTER_CROP_IDS, WINTER_SEED_IDS, cropById } from '../core/crops.js';
import { flakeMarks, FLAKES_MOST } from '../core/ladder.js';
import { cropIcon, cropName } from './garden.js';
import { badgeSvg, freezeCap, pinLight } from './badgeart.js';
import { clipboardRows } from './ladderplay.js';
import { visitTag, visitSheet } from './visitsheet.js';
import { mountGifts } from './frostforms.js';
import { mountExchange, coverArt } from './catalogue.js';
import { node, pressButton, fill } from './svgkit.js';
import { snowflakeIcon } from './snowflake.js';
import { bowArt, clipArt, deskTitleArt, flakeRow, photoEnvelopeArt, tinLidArt, tornHalf, weatherGlyph } from './deskart.js';

// The Frost Line desk (Run FL2): six things under a lamp, wrapped until first opened
const TEAR_MS = 620; // paper tearing off a present
const THAW_MS = 1700; // the badge's ice cracking and sliding away
const GIFT_FLY_MS = 1250; // a sent envelope sealing and flying off
const CONFETTI = 34; // ice chips from a claimed badge
const RUNGS_A_PAGE = 35; // five weeks of seven rungs on the clipboard
const BADGE_PX = 232; // the badge on the desk
const SEED_PX = 46; // plants in the open tin
const TILTS = { ladder: -0.7, badge: 0, gifts: -1.4, exchange: 2.2, contact: -2.4, tin: 1.6 }; // each thing lies a little crooked, degrees

// The badge as the desk shows it, before the server says it is earned
export const FROST_BADGE_VIEW = { id: 'frost-line', name: 'The Frost Line', art: 'frost-line', style: 'pin', colour: '#3d6f99' };

// What the player has found: festive resident kinds with a name each, festive modules, winter seeds, and how many of each
export function foundOf(data) {
  const residents = new Map();
  const owned = {};
  const count = (id) => {
    owned[id] = (owned[id] || 0) + 1;
  };
  for (const row of (data && data.residents) || []) {
    const record = row.record || row;
    if (!record || !FESTIVE_RESIDENTS[record.festive]) continue;
    count(`resident:${record.festive}`);
    if (!residents.has(record.festive)) residents.set(record.festive, record.name);
  }
  const modules = new Set();
  for (const { fv } of (data && data.pieces) || []) {
    if (!FESTIVE_MODULE_IDS.includes(fv)) continue;
    count(`module:${fv}`);
    modules.add(fv);
  }
  const seeds = new Set((((data && data.crops) || {}).found || []).map((entry) => entry.crop).filter((crop) => WINTER_CROP_IDS.includes(crop)));
  return { residents, modules, seeds, owned };
}

// The clipboard: one rung picked and shown large, every rung as a tile, then the notes; play(row) for an open or finished one
export function clipboardList(view, play) {
  if (!view || view.error) return [node('p', 'frost-placeholder', view && view.error === 'closed' ? COPY.ladderClosed : COPY.ladderFailed)];
  if (view.signedOut) return [node('p', 'frost-placeholder', COPY.ladderSignIn), schedule()];
  const out = [];
  if (view.closed) out.push(node('p', 'frost-note', view.states.length > 0 ? COPY.ladderEnded : COPY.ladderEndedNone));
  else if (view.test) out.push(node('p', 'frost-note', COPY.ladderTestNote));
  const rows = clipboardRows(view.states, !!view.closed);
  if (rows.length === 0) return out;
  const card = node('div', 'rung-card');
  card.setAttribute('aria-live', 'polite');
  const grid = node('ol', 'rung-grid');
  const bar = node('div', 'rung-pages');
  let picked = null;
  let page = 0;
  const tileOf = (row) => {
    const tile = pressButton(`rung-tile is-${row.state}${row.mark ? ' is-marked' : ''}`, undefined, () => pick(row));
    tile.dataset.rung = row.id || '';
    tile.setAttribute('aria-label', fill(row.weather ? COPY.ladderPickRung : COPY.ladderPickHidden, { number: row.number, weather: row.weather, state: row.mark || COPY.ladderStates[row.state] }));
    tile.classList.toggle('is-picked', row === picked);
    tile.setAttribute('aria-pressed', String(row === picked));
    tile.append(node('span', 'rung-number', String(row.number)));
    if (row.mark) tile.append(node('span', 'rung-words-small', row.mark));
    else if (row.state === 'done') tile.append(flakeRow(row.flakes, FLAKES_MOST, 8));
    else if (row.card) tile.append(weatherGlyph(row.card, 14));
    const place = node('li');
    place.append(tile);
    return place;
  };
  // One page of weeks; its buttons stand only where there is more to see
  function turnTo(next, focus = false) {
    page = next;
    grid.replaceChildren(...rows.slice(page * RUNGS_A_PAGE, (page + 1) * RUNGS_A_PAGE).map(tileOf));
    const back = page > 0 ? pressButton('rung-page is-back', COPY.ladderPages.back, () => turnTo(page - 1, true)) : null;
    const on = (page + 1) * RUNGS_A_PAGE < rows.length ? pressButton('rung-page is-on', COPY.ladderPages.on, () => turnTo(page + 1, true)) : null;
    bar.replaceChildren(...[back, on].filter(Boolean));
    bar.hidden = !back && !on;
    if (focus) (on || back).focus();
  }
  function pick(row) {
    picked = row;
    grid.querySelectorAll('.rung-tile').forEach((tile, index) => {
      const mine = rows[page * RUNGS_A_PAGE + index] === row;
      tile.classList.toggle('is-picked', mine);
      tile.setAttribute('aria-pressed', String(mine));
    });
    const words = node('div', 'rung-words');
    words.append(node('span', 'rung-title', row.title));
    if (row.weather) words.append(node('span', 'rung-weather', row.weather));
    if (row.line) words.append(node('span', 'rung-line', row.line));
    const mark = node('span', 'rung-mark');
    if (row.card) mark.append(weatherGlyph(row.card, 34));
    card.dataset.state = row.state;
    card.replaceChildren(mark, words);
    if (row.state === 'done') card.append(flakeRow(row.flakes, FLAKES_MOST, 16));
    if (row.action) card.append(pressButton('rung-play', row.action, () => play(row)));
  }
  const first = rows.find((row) => row.state === 'open') || rows.filter((row) => row.state === 'done').at(-1) || rows[0];
  turnTo(Math.floor(rows.indexOf(first) / RUNGS_A_PAGE));
  pick(first);
  out.push(card, grid, bar);
  if (!view.closed) out.push(marks(), schedule());
  return out;
}
const schedule = () => node('p', 'rung-schedule', COPY.ladderSchedule);
// Snowflakes a rung pays, by share of its par
function marks() {
  const list = node('ul', 'rung-marks');
  for (const [percent, flakes] of flakeMarks()) {
    const mark = node('li', 'rung-flakes');
    mark.append(flakeRow(flakes, flakes, 11), node('span', '', fill(COPY.ladderFlakeMark, { percent })));
    list.append(mark);
  }
  return list;
}

// The magazine's count: snowflakes held, and the explainer the first time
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

// The contact sheet: every festive resident and module, found ones in colour, the rest as silhouettes
export function contactSheet(found, pictures = null) {
  const sheet = node('div', 'contact-sheet');
  const frame = (key, known, caption, sub, picture) => {
    const item = node('li', `frost-frame${known ? ' is-found' : ''}`);
    const photo = node('span', 'frost-photo');
    const image = node('img', 'frost-print');
    image.alt = '';
    Promise.resolve().then(picture).catch(() => null).then((address) => {
      if (address) image.src = address;
    });
    photo.append(image);
    if (known) dressEventCard(photo, { event: FROST_LINE.id });
    item.append(photo, node('span', 'frost-caption', known ? caption : COPY.frostUnknown));
    if (known && sub) item.append(node('span', 'frost-sub', sub));
    if (known) item.append(node('span', 'frost-owned', fill(COPY.contactOwned, { count: found.owned[key] || 0 })));
    return item;
  };
  const kinds = Object.entries(FESTIVE_RESIDENTS);
  const people = node('ul', 'frost-frames');
  for (const [id, kind] of kinds) people.append(frame(`resident:${id}`, found.residents.has(id), kind.label, found.residents.get(id), () => pictures && pictures.resident(id)));
  const pieces = node('ul', 'frost-frames is-modules');
  for (const fv of FESTIVE_MODULE_IDS) pieces.append(frame(`module:${fv}`, found.modules.has(fv), COPY.festiveModuleNames[fv] || fv, '', () => pictures && pictures.module(fv)));
  sheet.append(node('p', 'frost-count', fill(COPY.frostContactResidents, { found: found.residents.size, total: kinds.length })), people,
    node('p', 'frost-count', fill(COPY.frostContactModules, { found: found.modules.size, total: FESTIVE_MODULE_IDS.length })), pieces);
  return sheet;
}

// The open tin: winter plants by rarity, each found, a starter, or locked
export function openTin(found) {
  const tin = node('div', 'open-tin');
  for (const tier of [...new Set(WINTER_CROP_IDS.map((id) => cropById(id).tier))].sort()) {
    const tray = node('section', 'tin-tray');
    tray.dataset.tier = String(tier);
    const list = node('ul', 'tin-seeds');
    for (const crop of WINTER_CROP_IDS.filter((id) => cropById(id).tier === tier)) {
      const state = found.seeds.has(crop) ? 'found' : WINTER_SEED_IDS.includes(crop) ? 'starter' : 'locked';
      const seed = node('li', `tin-seed is-${state}`);
      const words = node('div', 'tin-words');
      const mark = node('span', 'tin-state', COPY.tinStates[state]);
      mark.title = COPY.tinStateNotes[state];
      words.append(node('strong', 'tin-name', state === 'locked' ? COPY.frostUnknown : cropName(crop)), mark, node('span', 'tin-about', state === 'locked' ? COPY.tinStateNotes.locked : (COPY.crops[crop] || {}).about || ''));
      const pot = node('span', 'tin-plant');
      pot.append(cropIcon(crop, SEED_PX));
      seed.append(pot, words);
      list.append(seed);
    }
    tray.append(node('h4', 'tin-tier', COPY.tinTiers[tier]), list);
    tin.append(tray);
  }
  return tin;
}

// hooks: load() what the player has; ladder {load, play, explain}, play settles to what happens once the desk has closed, or null; exchange {load, order}; gifts {load, send, open}
// badge {load, claim}; memory {has, open} for unwrapped things; pictures {resident(kind), module(fv)}
export function createDesk({ load = async () => null, ladder = null, exchange = null, gifts = null, badge = null, memory = null, pictures = null, reducedMotion = () => false, onShelf = () => {}, onClose = () => {} }) {
  const desk = node('div', 'frost-pane frost-desk');
  let opened = null;
  let opening = null;
  const wait = (ms) => (reducedMotion() ? 0 : ms);

  // A thing brought to the centre of the desk; Escape, its Close or the desk behind puts it back
  function openView(name, title, content, { from = null, onKey = null, onBack = null } = {}) {
    closeView();
    const layer = node('div', 'desk-view');
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', title);
    const panel = node('div', `desk-panel is-${name}`);
    const close = pressButton('room-button desk-panel-close', COPY.frostClose, () => closeView());
    panel.append(node('h3', 'desk-panel-title', title), close, content);
    layer.append(panel);
    layer.addEventListener('click', (event) => {
      if (event.target === layer) closeView();
    });
    desk.append(layer);
    opened = { layer, from, onKey, onBack };
    close.focus();
  }
  function closeView() {
    if (!opened) return false;
    const { layer, from } = opened;
    opened = null;
    layer.remove();
    if (from && from.focus) from.focus();
    return true;
  }

  // A thing on the desk; wrapped, its insides wait out of reach under the paper
  function item(id, label, inside) {
    const thing = node('section', `desk-item is-${id}`);
    thing.dataset.item = id;
    thing.setAttribute('aria-label', label);
    thing.style.setProperty('--tilt', `${TILTS[id]}deg`);
    thing.style.setProperty('--order', String(DESK_ITEMS.indexOf(id)));
    const body = node('div', 'desk-inside');
    body.append(...inside);
    thing.append(body);
    if (!memory || memory.has(id)) return thing;
    body.setAttribute('inert', '');
    const wrap = pressButton('desk-wrap', undefined, () => unwrap(id, thing, body, wrap));
    wrap.setAttribute('aria-label', fill(COPY.deskUnwrap, { item: label }));
    for (const left of [true, false]) {
      const half = node('span', `wrap-half ${left ? 'is-left' : 'is-right'}`);
      half.style.setProperty('clip-path', tornHalf(left));
      wrap.append(half);
    }
    const bow = node('span', 'wrap-bow');
    bow.append(bowArt());
    wrap.append(bow);
    thing.classList.add('is-wrapped');
    thing.append(wrap);
    return thing;
  }
  function unwrap(id, thing, body, wrap) {
    if (thing.classList.contains('is-tearing')) return;
    memory.open(id);
    thing.classList.add('is-tearing');
    const done = () => {
      wrap.remove();
      thing.classList.remove('is-wrapped');
      thing.classList.remove('is-tearing');
      body.removeAttribute('inert');
      const first = body.querySelector('button');
      if (first) first.focus({ preventScroll: true });
    };
    if (wait(TEAR_MS) === 0) done();
    else setTimeout(done, TEAR_MS);
  }

  // A thing that opens at the centre when pressed
  function opener(name, label, art, show) {
    const press = pressButton(`desk-press is-${name}`, undefined, () => show(press));
    press.setAttribute('aria-label', label);
    press.append(art);
    return press;
  }

  function badgeThing(state) {
    const art = badgeSvg(FROST_BADGE_VIEW, { size: BADGE_PX });
    const holder = node('div', 'badge-holder');
    // The ice catches the light as the pointer moves over it
    holder.addEventListener('pointermove', (event) => {
      const box = art.getBoundingClientRect();
      if (box.width > 0) pinLight(art, Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)), Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)));
    });
    holder.append(art);
    const block = state && state.claimed ? null : freezeCap(art);
    const foot = node('div', 'badge-foot');
    let now = state || { error: 'failed' };
    let busy = false;
    const show = (failed = false) => {
      holder.classList.toggle('is-claimed', !!now.claimed);
      if (now.claimed) return foot.replaceChildren(node('p', 'badge-note', now.test ? COPY.badgeTestClaimed : COPY.badgeClaimed));
      const claim = pressButton('badge-claim', COPY.badgeClaim, press);
      claim.disabled = !now.ready || busy;
      const note = failed || now.error ? COPY.badgeFailed : now.signedOut ? COPY.badgeSignIn : now.ready ? null : COPY.frostBadgeNote;
      foot.replaceChildren(claim, ...(note ? [node('p', 'badge-note', note)] : []));
    };
    async function press() {
      if (busy) return;
      busy = true;
      const result = await Promise.resolve().then(() => badge.claim()).catch(() => null);
      busy = false;
      if (!result || !result.ok) return show(true);
      now = { ...now, claimed: true };
      const thawed = () => {
        block.remove();
        holder.classList.remove('is-cracking');
      };
      if (wait(THAW_MS) > 0) {
        const chips = iceChips();
        holder.append(chips);
        holder.classList.add('is-cracking');
        setTimeout(() => {
          thawed();
          chips.remove();
        }, THAW_MS);
      } else thawed();
      show();
    }
    show();
    return [holder, foot];
  }

  // Chips thrown off as the block breaks
  function iceChips() {
    const burst = node('span', 'ice-chips');
    for (let index = 0; index < CONFETTI; index++) {
      const angle = index * 2.399;
      const reach = 70 + ((index * 0.618) % 1) * 130;
      const scrap = node('i', 'ice-chip');
      for (const [name, value] of Object.entries({ '--dx': `${(Math.cos(angle) * reach).toFixed(0)}px`, '--dy': `${(Math.sin(angle) * reach * 0.7 - 40).toFixed(0)}px`, '--spin': `${(index * 77) % 540}deg`, '--size': `${(4 + (index % 4) * 1.6).toFixed(1)}px` })) scrap.style.setProperty(name, value);
      burst.append(scrap);
    }
    return burst;
  }

  // The desk dims while a rung loads and closes on the finished puzzle; a rung that will not load leaves it open
  async function dimUntil(loading) {
    if (desk.classList.contains('is-dimmed')) return;
    desk.classList.add('is-dimmed');
    const veil = node('p', 'desk-veil', COPY.ladderOpening);
    veil.setAttribute('role', 'status');
    desk.append(veil);
    const start = await Promise.resolve(loading).catch(() => null);
    veil.remove();
    desk.classList.remove('is-dimmed');
    if (!start) return;
    onClose();
    if (typeof start === 'function') start();
  }

  // Reads everything, then lays the desk out
  async function fillDesk() {
    const safely = (work) => Promise.resolve().then(work).catch(() => null);
    const [data, view, shop, tagView, claimed] = await Promise.all([safely(load), ladder && safely(() => ladder.load()), exchange && safely(() => exchange.load()), gifts && safely(() => gifts.load()), badge && safely(() => badge.load())]);
    lay({ found: foundOf(data), view: view || { error: 'failed' }, explain: !!ladder && !!view && !view.error && ladder.explain(), shop: shop || { error: 'failed' }, tagView: tagView || { error: 'failed' }, claimed });
  }

  function lay({ found, view, explain, shop, tagView, claimed }) {
    closeView();
    const paper = node('div', 'clip-paper');
    paper.append(node('h3', 'clip-title', COPY.frostLadderTitle), ...(ladder ? clipboardList(view, (row) => {
      dimUntil(ladder.play(row));
    }) : [node('p', 'frost-placeholder', COPY.frostLadderSoon)]));
    const clip = node('div', 'clip-metal');
    clip.append(clipArt());
    const visit = view.visit || null;
    const tag = visit ? [visitTag(visit, (from) => openView('visit', COPY.visitNames[visit.kind], visitSheet(visit), { from }))] : [];

    // One magazine for the visit, so its page and count stay as left
    let magazine = null;
    let first = explain;
    const catalogue = node('div', 'frost-exchange');
    const showExchange = (from) => {
      if (!magazine) magazine = mountExchange(catalogue, exchange ? shop : { error: 'failed' }, {
        still: reducedMotion(),
        order: (line) => exchange.order(line),
        picture: (line, large) => (pictures && line.fv ? pictures.module(line.fv, large) : null),
        portrait: (kind) => (pictures ? pictures.resident(kind) : null),
        owned: (line) => found.owned[`module:${line.fv}`] || 0,
        head: (current) => orderLines(current, first),
      });
      openView('exchange', COPY.frostExchangeTitle, catalogue, { from, onBack: () => magazine.closeCard(), onKey: (event) => {
        if (event.key === 'ArrowRight') magazine.step(1);
        if (event.key === 'ArrowLeft') magazine.step(-1);
      } });
    };

    const envelope = node('div', 'frost-gifts');
    if (gifts) mountGifts(envelope, tagView, {
      flyMs: wait(GIFT_FLY_MS),
      send: (to, kind) => gifts.send(to, kind),
      open: (gift) => gifts.open(gift),
      changed: (next) => gifts.changed && gifts.changed(next),
      showLetters: (letters) => openView('letters', COPY.frostTagsTitle, letters, { from: envelope.querySelector('.gift-mail') }),
    });
    else envelope.append(node('p', 'frost-placeholder', COPY.frostTagsSoon));

    const items = node('div', 'desk-items');
    items.append(
      item('ladder', COPY.frostLadderTitle, [paper, clip, ...tag]),
      item('badge', COPY.frostBadgeTitle, badgeThing(badge ? claimed : { ready: false })),
      item('gifts', COPY.frostTagsTitle, [envelope]),
      item('exchange', COPY.frostExchangeTitle, [opener('magazine', COPY.exchangeOpen, coverArt(), showExchange)]),
      item('contact', COPY.frostContactTitle, [opener('photos', COPY.contactOpen, photoEnvelopeArt(), (from) => openView('contact', COPY.frostContactTitle, contactSheet(found, pictures), { from }))]),
      item('tin', COPY.frostSeedTitle, [opener('tin', COPY.tinOpen, tinLidArt(), (from) => openView('tin', COPY.frostSeedTitle, openTin(found), { from }))]),
    );
    const title = node('h2', 'desk-title');
    title.append(deskTitleArt());
    const nav = node('nav', 'desk-nav');
    nav.append(pressButton('room-button room-shelf', COPY.frostBack, onShelf), pressButton('room-button room-close', COPY.frostClose, onClose));
    const light = node('div', 'desk-light');
    light.setAttribute('aria-hidden', 'true');
    const pane = node('div', 'desk-window');
    pane.append(snowflakeIcon(120, 'window-frost'), snowflakeIcon(70, 'window-frost is-small'));
    light.append(pane, node('div', 'desk-lamp'));
    desk.replaceChildren(light, items, title, nav);
  }

  // The wrapped things drop onto the desk one after another
  function playOpening(length, after = 0) {
    endOpening();
    const skip = node('p', 'desk-skip', COPY.deskSkip);
    desk.style.setProperty('--opening', `${length}ms`);
    desk.style.setProperty('--opening-wait', `${after}ms`);
    desk.classList.add('is-opening');
    desk.append(skip);
    const timer = setTimeout(endOpening, length + after);
    const stop = (event) => {
      event.stopPropagation();
      event.preventDefault();
      endOpening();
    };
    desk.addEventListener('click', stop, true);
    opening = { skip, timer, stop };
  }
  function endOpening() {
    if (!opening) return;
    const { skip, timer, stop } = opening;
    opening = null;
    clearTimeout(timer);
    skip.remove();
    desk.removeEventListener('click', stop, true);
    desk.classList.remove('is-opening');
  }

  return {
    element: desk,
    fill: fillDesk,
    playOpening,
    // Escape: ends the opening or puts an open thing back; false when there is nothing to put back
    back() {
      if (opening) {
        endOpening();
        return true;
      }
      if (opened && opened.onBack && opened.onBack()) return true;
      return closeView();
    },
    // Any other key goes to the thing open at the centre
    key(event) {
      if (opened && opened.onKey) opened.onKey(event);
    },
    leave() {
      endOpening();
      closeView();
    },
  };
}
