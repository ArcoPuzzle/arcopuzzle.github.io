import { COPY } from './copy.js';
import { FAMILIES } from '../core/catalog.js';
import { pieceVariant, pieceRarity, quirkOf } from '../core/owned.js';
import { pickState } from '../core/application.js';
import { openReveal, darkenScreen, REVEAL_DARK_MS } from './revealview.js';
import { revealVariant } from '../core/reveal.js';
import { dailyNumber } from '../core/puzzleplay.js';
import { later, motion } from './motionclock.js';
import { createRevealProps } from '../render/revealprops.js';
import { makeThumb } from './collection.js';
import { moduleCardBody, footprintText } from './cards.js';
import { dressEventCard, skinMark } from './eventcard.js';
import { matchesEvent } from './collectionfilter.js';
import { residentEntry, freshened, needsFull } from '../core/shortresident.js';
import { cardWindow } from './cardwindow.js';
import { functionBricks } from '../core/modfunctions.js';
import { ownedBrickCost } from '../core/arcology.js';
import { bricksText } from './arcologyhelp.js';
import { traitBricks } from '../core/piecetraits.js';
import { cardVariant, pieceFunction, pieceExtras, pieceRolls, pieceTraits } from '../core/piecefacts.js';
import { cardFacts, amenityInfo, ownDetails } from './functiontext.js';
import { showNote } from './toast.js';
import { cropName } from './garden.js';
import { signingSheet, deliveryEnvelope, cookieEnvelope, giftPresent, deliveryFrom } from './waitingart.js';
import { deliverySource } from '../core/waiting.js';
import { isLadderKey } from '../core/ladderrewards.js';
import { giftText } from './frostforms.js';
import { createGiftGreeting } from './giftgreeting.js';
import { coreSkinLines, skinKind } from './redeem.js';
import { skinVariantOf } from '../core/arcology.js';
import { meshKey } from '../core/amenityfit.js';
import { detailLines } from './piecedetails.js';
import { festiveWaiting } from './festivearrival.js';

const DATE_STYLE = { month: 'short', day: 'numeric', year: 'numeric' }; // Delivery arrival date
const THUMB_BATCH = 12; // owned piece pictures built per worker call

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name]));
// A helpful line under an empty Collection section, kept right after its list
export function emptyNote(list, text, empty) {
  if (!list) return;
  let note = list.nextElementSibling;
  if (!note || !note.classList.contains('section-empty')) {
    note = node('p', 'hint section-empty');
    list.after(note);
  }
  note.textContent = text;
  note.hidden = !empty;
}
// Newest owned piece first
export const newestFirst = (pieces) => [...pieces].sort((first, second) => (second.acquired || 0) - (first.acquired || 0) || second.id - first.id);
const countText = (count, cap) => (cap ? fill(COPY.sectionCount, { count, cap }) : '');
export const pieceName = (piece) => (piece.fv && COPY.festiveModuleNames[piece.fv]) || COPY.stallNames[piece.es] || (FAMILIES[piece.family] ? FAMILIES[piece.family].label : piece.family);

// Owned piece card: the fixed module card
export function pieceCard(piece, onPress, thumb = '') {
  const card = node('li', 'card piece-card');
  const rarity = pieceRarity(piece);
  const variant = pieceVariant(piece);
  card.dataset.rarity = rarity;
  card.dataset.id = String(piece.id);
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  // Same fixed card as the Build tray: tag, picture, name, one info row, cost to place
  const facts = cardFacts(pieceFunction(piece), piece.family, rarity, pieceExtras(piece).special, piece.fp, { ...pieceRolls(piece), traits: pieceTraits(piece) });
  const cost = variant ? traitBricks(pieceTraits(piece), functionBricks(pieceFunction(piece), ownedBrickCost(variant, rarity))) : null;
  moduleCardBody(card, { rarity, thumb, name: pieceName(piece), facts, cost });
  dressEventCard(card, piece);
  // A quirk would push the tag about, so it lives in the tooltip
  const quirk = quirkOf(piece);
  card.title = [quirk ? `${pieceName(piece)}, ${COPY.quirkNames[quirk] || quirk}` : pieceName(piece), facts.tip].filter(Boolean).join('\n');
  card.addEventListener('click', () => onPress(piece));
  card.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onPress(piece);
  });
  return card;
}

// Info panel lines of an owned piece: an amenity's sections, else its function or boost and needs
// level: a special's level where it stands now
export function pieceInfo(piece, { live = false, level = null } = {}) {
  const rarity = pieceRarity(piece);
  const fn = pieceFunction(piece);
  const variant = pieceVariant(piece);
  const rolls = pieceRolls(piece);
  const bricks = traitBricks(pieceTraits(piece), functionBricks(fn, ownedBrickCost(variant, rarity)));
  return detailLines({
    variant, traits: pieceTraits(piece), ...ownDetails(fn, piece.family, rarity, pieceExtras(piece).special, rolls.mod), live, level, size: footprintText(variant),
    cost: fill(bricks === 1 ? COPY.arcologyBrick : COPY.arcologyBricks, { count: bricks }), from: piece.from ? fill(COPY.fromLine, { source: COPY.sourceNames[piece.from] }) : '',
    amenity: amenityInfo(fn, piece.family, rarity, piece.fp, null, rolls),
  });
}

// Owned residents' data, Deliveries, owned pieces, former residents and open offers, all from the server
// hooks: leaveResident() before a piece shows, changed() after new data, openApplication(reward), reducedMotion(), goArcology()
// full: the session's full resident records, shared with the Arcology
export function setupOwnedArchive(app, { api, archive, showroom, moduleView = null, full, hooks }) {
  const query = (selector) => document.querySelector(selector);
  const stage = query('#showroomStage');
  const note = query('#ownedNote');
  const empty = () => ({ residents: [], held: [], former: [], formerCount: 0, formerMore: false, pieces: [], deliveries: [], waiting: [], coreSkins: [], caps: null, reward: null });
  let state = empty();
  let shownPiece = null;
  let revealing = null;
  let eventChoice = ''; // the Collection filter's event
  // Gifts still wrapped sit first in the Delivery section (Run FL2)
  let wrapped = [];
  const greeting = createGiftGreeting({ onShow() {
    const card = query('#deliveryList').querySelector('.gift-card');
    if (!card) return;
    card.scrollIntoView({ block: 'center' });
    card.querySelector('button').focus();
  } });
  const thumbs = new Map();
  let building = false;

  // Pictures by mesh key, built a batch at a time while the Collection is open
  const thumbOf = (piece) => thumbs.get(meshKey(cardVariant(piece))) || '';
  async function fillThumbs() {
    if (building || !moduleView || app.mode !== 'collection') return;
    // Only for the cards drawn so far; the rest follow as the list grows
    const missing = [...new Map(pieceWindow.shown().map(cardVariant).filter(Boolean).map((variant) => [meshKey(variant), variant])).entries()].filter(([key]) => !thumbs.has(key));
    if (missing.length === 0) return;
    building = true;
    const batch = missing.slice(0, THUMB_BATCH);
    try {
      await moduleView.prepare(batch.map(([, variant]) => variant));
    } catch {
      // a failed build leaves the card without a picture
    }
    for (const [key] of batch) {
      const part = moduleView.partOf(key);
      thumbs.set(key, part ? makeThumb(part) : '');
    }
    for (const card of query('#pieceList').children) {
      const piece = state.pieces.find((item) => String(item.id) === card.dataset.id);
      const picture = piece ? thumbOf(piece) : '';
      if (picture && !card.querySelector('img').src) card.querySelector('img').src = picture;
    }
    building = false;
    fillThumbs();
  }

  const pieceWindow = cardWindow(query('#pieceList'), (pieces, from) => {
    const cards = pieces.map((piece) => {
      const card = pieceCard(piece, showPiece, thumbOf(piece));
      card.classList.toggle('is-shown', piece.id === shownPiece);
      return card;
    });
    if (from > 0) {
      query('#pieceList').append(...cards);
      fillThumbs();
    } else query('#pieceList').replaceChildren(...cards);
  });

  // One variant's picture, built when it is not there yet; first: ahead of every other waiting build
  async function pictureOf(variant, first = false) {
    if (!moduleView || !variant) return '';
    try {
      await moduleView.prepare([variant], { first });
    } catch {
      return '';
    }
    const part = moduleView.partOf(meshKey(variant));
    return part ? makeThumb(part) : '';
  }
  // Skins the account keeps, first among the saved skins (Run FL3)
  const skinThumbs = new Map();
  function coreSkinThumb(skin) {
    if (!skinThumbs.has(skin)) skinThumbs.set(skin, pictureOf(skinVariantOf(skin)));
    return skinThumbs.get(skin);
  }
  // Pictures the claim window waits for
  const piecePicture = (piece) => pictureOf(cardVariant(piece), true);
  const skinPicture = (skin) => pictureOf(skinVariantOf(skin), true);
  function showCoreSkin(entry) {
    clearReveal();
    hooks.leaveResident();
    shownPiece = `core:${entry.skin}`;
    render();
    return archive.showPiece(skinVariantOf(entry.skin), coreSkinLines(entry));
  }
  function coreSkinCard(entry) {
    const card = node('li', 'card core-skin-card');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.classList.toggle('is-shown', shownPiece === `core:${entry.skin}`);
    const image = node('img');
    image.alt = '';
    coreSkinThumb(entry.skin).then((src) => { if (src) image.src = src; });
    card.append(image, node('strong', `card-name ${skinMark(entry.skin)}`, COPY.coreSkinNames[entry.skin]), node('span', 'card-size', skinKind(entry.skin)));
    card.addEventListener('click', () => showCoreSkin(entry));
    card.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      showCoreSkin(entry);
    });
    return card;
  }
  // Skins this page knows; pictures are built only while the Collection is open
  const coreSkins = () => (state.coreSkins || []).filter((entry) => COPY.coreSkinNames[entry.skin]);
  function renderCoreSkins() {
    if (app.mode === 'collection') query('#coreSkinList').replaceChildren(...coreSkins().map(coreSkinCard));
    else if (coreSkins().length === 0) query('#coreSkinList').replaceChildren();
  }

  // Tells whoever asked for the reveal how it was left: closed, collection or arcology
  let afterReveal = null;
  function ended(where) {
    const after = afterReveal;
    afterReveal = null;
    if (after) after(where);
  }
  function clearReveal() {
    if (revealing) revealing.close();
    revealing = null;
    ended('closed');
  }

  const infoOf = (piece) => pieceInfo(piece, { live: !!hooks.frostOpen && hooks.frostOpen(), ...(hooks.specialNow ? hooks.specialNow(piece.fv) : {}) });
  function showPiece(piece) {
    clearReveal();
    hooks.leaveResident();
    shownPiece = piece.id;
    render();
    return archive.showPiece(cardVariant(piece), infoOf(piece));
  }

  // The reveal over the app; See in Collection leaves the piece on the plinth, Close goes back, or on to the Arcology
  function reveal(piece, onEnd = null) {
    clearReveal();
    afterReveal = onEnd;
    hooks.leaveResident();
    shownPiece = piece.id;
    render();
    const name = pieceName(piece);
    const ready = archive.showPiece(revealVariant(piece), infoOf(piece));
    const back = () => {
      revealing = null;
      shownPiece = null;
      render();
      archive.reshow();
    };
    revealing = openReveal({
      stage, showroom, piece, name, seed: piece.seed, ready, reducedMotion: hooks.reducedMotion(),
      props: createRevealProps(showroom, { rate: () => motion.rate }),
      onCollection() {
        revealing = null;
        ended('collection');
      },
      onClose() {
        back();
        ended('closed');
      },
      onArcology() {
        back();
        ended('arcology');
        hooks.goArcology();
      },
    });
  }

  // Opens one Permit Delivery on the server, then plays its reveal; a gift's scene is dark already
  async function openDelivery(id, status = null, { inScene = false, onEnd = null } = {}) {
    if (status) status.textContent = COPY.deliveryOpening;
    // The screen goes black while the server answers
    const dark = !document.querySelector('.reveal-cover');
    const lift = inScene ? () => {} : darkenScreen();
    const [result] = await Promise.all([api.openDelivery(id), new Promise((done) => setTimeout(done, dark && !inScene && !hooks.reducedMotion() ? REVEAL_DARK_MS : 0))]);
    if (!result.ok) {
      lift();
      if (status) status.textContent = COPY.rewardErrors[result.error] || COPY.rewardErrors.server;
      return result;
    }
    await load();
    if (hooks.received) hooks.received();
    reveal(result.data.piece, onEnd);
    // A winter seed packet came with it (Frost Line)
    if (result.data.seed) showNote(fill(COPY.seedPacketNote, { crop: cropName(result.data.seed) }));
    return result;
  }

  // A waiting reward: its picture and a button below, both open it
  function waitingCard(className, art, lines, label, onOpen) {
    const card = node('li', `card owned-card delivery-card ${className}`.trim());
    const open = node('button', 'primary', label);
    open.type = 'button';
    const status = node('span', 'card-meta');
    status.setAttribute('role', 'status');
    const lock = (on) => { for (const button of [art, open]) button.disabled = on; };
    for (const button of [art, open]) button.addEventListener('click', () => onOpen(status, lock));
    card.append(art, ...lines.filter(Boolean).map((line) => node('span', 'card-meta', line)), open, status);
    return card;
  }
  const dateText = (at) => fill(COPY.deliveryArrived, { date: new Date(at).toLocaleDateString('en-US', DATE_STYLE) });
  function deliveryCard(delivery) {
    // A Worker from before origins were sent: today's festive one is known from the reward
    const own = state.reward && state.reward.festive;
    const art = deliveryEnvelope({ ...delivery, festive: !!own && own.delivery === delivery.id });
    const card = waitingCard('', art, [dateText(delivery.granted), COPY.waitingKeeps], COPY.deliveryOpen, async (status, lock) => {
      lock(true);
      if (!(await openDelivery(delivery.id, status)).ok) lock(false);
    });
    card.dataset.id = String(delivery.id);
    return card;
  }

  // A gift as a wrapped present; opening it puts what it held in the Collection
  function giftCard(gift) {
    const card = waitingCard('gift-card', giftPresent(gift.from || gift.fromId), [COPY.giftCard], COPY.giftUnwrap, async (status, lock) => {
      lock(true);
      const result = await Promise.resolve(hooks.gifts.open(gift)).catch(() => null);
      if (!result || !result.ok) {
        lock(false);
        status.textContent = result && result.error === 'collection-full' ? COPY.giftCollectionFull : COPY.giftOpenFailed;
        return;
      }
      if (!result.shown) showNote(giftText(result.data.result));
      await load();
      if (hooks.received) hooks.received();
    });
    card.dataset.gift = String(gift.id);
    return card;
  }
  // The cookies' resident envelope, not opened on this device yet
  const festiveCard = (reward) => waitingCard('festive-card', cookieEnvelope(reward.frost.piece), [COPY.waitingKeeps], COPY.deliveryOpen, () => hooks.openFestive(reward));
  const festiveCards = () => (state.reward && state.reward.festive && state.reward.festive.resident !== undefined && festiveWaiting(state.reward) ? [festiveCard(state.reward)] : []);
  async function loadGifts() {
    wrapped = hooks.gifts ? await Promise.resolve(hooks.gifts.waiting()).catch(() => []) : [];
  }

  // The Tenancy Application waits here until midnight Eastern
  function renderOffers() {
    const section = query('#ownedOffers');
    const reward = state.reward;
    const waiting = !!reward && !reward.expired && pickState(reward).acceptable.length > 0;
    section.replaceChildren();
    section.hidden = !waiting;
    if (!waiting) return;
    const card = node('div', 'application-card');
    const words = node('div', 'application-words');
    const open = node('button', 'primary', COPY.applicationOpen);
    open.type = 'button';
    const sheet = signingSheet(reward);
    for (const button of [sheet, open]) button.addEventListener('click', () => hooks.openApplication(reward));
    words.append(node('strong', 'card-name', COPY.applicationCard), node('span', 'card-meta', isLadderKey(reward.date) ? fill(COPY.applicationCardRung, { number: reward.rung || '' }) : fill(COPY.applicationCardNote, { number: dailyNumber(reward.date) })), open);
    card.append(sheet, words);
    section.append(card);
  }

  // Rewards won at a full Collection, oldest first; they move in by themselves
  function renderWaitingRoom() {
    const box = query('#waitingRoom');
    const residents = state.held || [];
    const count = state.waiting.length + residents.length;
    box.hidden = count === 0;
    if (count === 0) return box.replaceChildren();
    const head = node('p', 'waiting-room-head');
    head.append(node('strong', '', COPY.waitingRoom), node('span', 'archive-count', String(count)));
    const list = node('ul', 'waiting-room-list');
    for (const delivery of state.waiting) list.append(node('li', '', `${[COPY.deliveryName, deliveryFrom(deliverySource(delivery.origin))].filter(Boolean).join(' ')}. ${dateText(delivery.granted)}`));
    for (const entry of residents) list.append(node('li', '', `${entry.record.name}. ${dateText(entry.acquired)}`));
    return box.replaceChildren(head, ...(state.waiting.length > 0 ? [node('p', 'hint', COPY.waitingRoomDeliveries)] : []), ...(residents.length > 0 ? [node('p', 'hint', COPY.waitingRoomResidents)] : []), list);
  }

  function render() {
    const caps = state.caps;
    note.hidden = !!api.user();
    note.textContent = api.user() ? '' : COPY.ownedSignIn;
    query('#deliveryCount').textContent = countText(state.deliveries.length, caps && caps.deliveries);
    const pieces = state.pieces.filter((piece) => matchesEvent(piece, eventChoice));
    query('#pieceCount').textContent = countText(pieces.length, caps && caps.pieces);
    query('#formerCount').textContent = caps ? String(state.formerCount) : '';
    query('#deliveryList').replaceChildren(...wrapped.map(giftCard), ...festiveCards(), ...state.deliveries.map(deliveryCard));
    query('#deliveryNext').hidden = state.deliveries.length < 2;
    emptyNote(query('#deliveryList'), COPY.emptyDeliveries, !!api.user() && state.deliveries.length + wrapped.length + festiveCards().length === 0);
    pieceWindow.show(pieces, eventChoice);
    emptyNote(query('#pieceList'), state.pieces.length === 0 ? COPY.emptyPieces : COPY.emptyPiecesFiltered, !!api.user() && pieces.length === 0);
    renderWaitingRoom();
    renderOffers();
    renderCoreSkins();
    fillThumbs();
  }

  // The short list as entries; those read in full before stay full, marked to be asked again when shown
  const entriesOf = (rows) => (rows || []).map((row) => {
    const known = row.record ? null : full.known(row.id);
    return known ? freshened(known, row) : residentEntry(row);
  });
  // Full records for the cards on screen; settles to the ids that changed
  async function fillIn(ids) {
    const wanted = ids.filter((id) => needsFull(state.residents.find((entry) => entry.id === id)));
    if (wanted.length === 0) return [];
    await full.ask(wanted);
    const changed = [];
    state.residents = state.residents.map((entry) => {
      const known = wanted.includes(entry.id) && needsFull(entry) ? full.known(entry.id) : null;
      if (!known) return entry;
      changed.push(entry.id);
      return known;
    });
    return changed;
  }
  // One resident in full, asked for when only the short row is here; null when the server did not answer
  async function residentInFull(id) {
    await fillIn([id]);
    const entry = state.residents.find((item) => item.id === id) || null;
    return entry && !entry.short ? entry : null;
  }
  // Former residents read before stay listed while their count is the same
  const formerKept = (before, data) => (before.former.length > 0 && before.formerCount === data.formerCount ? { former: before.former, formerMore: before.formerMore } : { former: data.former || [], formerMore: false });
  // The next page of former residents
  let formerAsked = null;
  function moreFormer() {
    if (!api.user() || formerAsked || !(state.formerMore || (state.former.length === 0 && state.formerCount > 0))) return formerAsked || Promise.resolve();
    const from = state;
    const last = state.former.at(-1);
    formerAsked = api.ownedFormer(last ? last.id : 0).then((result) => {
      if (!result.ok || state !== from) return;
      state.former = [...state.former, ...(result.data.former || [])];
      state.formerMore = result.data.more === true;
      hooks.changed();
    }, () => {}).finally(() => { formerAsked = null; });
    return formerAsked;
  }

  // Fresh copy from the server; signed out shows empty sections
  // gifts: false while the page starts, when the menu's dot asks for them
  let latest = null;
  const load = (options) => {
    latest = readAll(options);
    return latest;
  };
  async function readAll({ gifts = true } = {}) {
    if (!api.user()) {
      state = empty();
      wrapped = [];
    } else {
      const [owned, reward] = await Promise.all([api.ownedList(), api.reward(), gifts && loadGifts()]);
      const before = state;
      state = owned.ok ? { ...owned.data, residents: entriesOf(owned.data.residents), held: (owned.data.held || []).map(residentEntry), ...formerKept(before, owned.data), deliveries: (owned.data.deliveries || []).filter((entry) => !entry.held), waiting: (owned.data.deliveries || []).filter((entry) => entry.held), pieces: newestFirst(owned.data.pieces || []), reward: reward.ok ? reward.data.reward : null } : { ...state, reward: reward.ok ? reward.data.reward : state.reward };
    }
    render();
    hooks.changed();
  }

  // A press on any other card ends the reveal
  query('.archive-inventory').addEventListener('click', (event) => {
    if (event.target.closest('#pieceList, #deliveryList, #ownedOffers, #coreSkinList')) return;
    shownPiece = null;
    clearReveal();
    for (const card of [...query('#pieceList').children, ...query('#coreSkinList').children]) card.classList.remove('is-shown');
  }, true);
  // Open next: the oldest waiting Permit Delivery
  query('#deliveryNext').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const next = state.deliveries[0];
    if (!next || button.disabled) return;
    button.disabled = true;
    await openDelivery(next.id);
    button.disabled = false;
  });
  app.modeListeners.push((mode) => {
    if (mode === 'collection') load().then(() => app.mode === 'collection' && greeting.greet(wrapped));
    else {
      greeting.close();
      clearReveal();
    }
  });
  // Settings and avatar changes rewrite the session too; only another player needs a new list
  const playerNow = () => (api.user() ? api.user().playerId : null);
  let player = playerNow();
  api.onChange(() => {
    if (playerNow() === player) return;
    player = playerNow();
    load({ gifts: false });
  });
  render();
  if (player) load({ gifts: false });
  return {
    load,
    // Gifts still wrapped, once the desk or the event has changed them
    refreshGifts: () => loadGifts().then(() => {
      render();
      return wrapped.length;
    }),
    render,
    openDelivery: (id, options) => openDelivery(id, null, options),
    reveal: (piece, onEnd) => reveal(piece, onEnd),
    state: () => state,
    // The list once it is here: now when it was read before, else after asking
    ready: async () => {
      if (!state.caps) await latest;
      if (!state.caps) await load({ gifts: false });
      return state;
    },
    fill: (ids) => fillIn(ids),
    residentInFull,
    moreFormer,
    // The Collection filter's event covers owned pieces too
    filterEvent(choice) {
      if (choice === eventChoice) return;
      eventChoice = choice;
      render();
    },
    count: () => state.residents.length + state.pieces.length + state.deliveries.length + coreSkins().length,
    piecePicture,
    skinPicture,
  };
}
