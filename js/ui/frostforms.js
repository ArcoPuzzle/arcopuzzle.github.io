import { COPY } from './copy.js';
import { EXCHANGE_GROUPS, exchangeLines, orderProblem } from '../core/exchange.js';
import { FESTIVE_MODULES, GIFT_KINDS } from '../config.js';
import { cropIcon, cropName } from './garden.js';
import { node, pressButton, fill } from './svgkit.js';
import { snowflakeIcon } from './snowflake.js';
import { elfCutout, houseCutout } from './deskart.js';

// The Exchange magazine and the gift envelope on the Frost Line desk (Runs E4 and FL2), redrawn after each change
const TURN_MS = 420; // one page turn
const SEED_PICTURE_PX = 190; // seed drawing in the magazine
const TAG_FLAKE_PX = 120; // snowflake on the extra gift's page
const CUTOUTS = { resident: elfCutout, delivery: houseCutout }; // the envelope's cut-out per gift kind

const button = (className, text, onClick) => pressButton(`plain ${className}`, text, onClick);

function statusNote(status) {
  const note = node('p', `frost-status${status.ok ? '' : ' is-refused'}`, status.text);
  note.setAttribute('role', 'status');
  return note;
}

// A line's name as the magazine shows it
export function lineName(line) {
  if (line.kind === 'seed') return fill(COPY.exchangeSeed, { crop: cropName(line.crop) });
  if (line.kind === 'tag') return COPY.exchangeTag;
  return COPY.festiveModuleNames[line.fv] || line.fv;
}

// What a line is, in a sentence or two
export function lineText(line) {
  if (line.kind === 'seed') return (COPY.crops[line.crop] || {}).about || '';
  return fill(COPY.exchangeNotes[line.kind === 'tag' ? 'tag' : line.fv] || '', FESTIVE_MODULES[line.fv] || {});
}

// A line's state: ready to order, owned, known, or short of snowflakes
export function lineState(line, view) {
  const problem = orderProblem(line, { open: !view.closed, balance: view.test ? Infinity : view.snowflakes || 0, snowMachine: !!view.snowMachine, seeds: view.seeds || [] });
  return problem === 'owned' ? 'owned' : problem === 'known' ? 'known' : problem === 'closed' ? 'closed' : problem === 'short' ? 'short' : 'ready';
}

// Magazine order: the Snow machine, then Santa's Workshop, then every group in turn
export function magazineLines() {
  const rank = (line) => (line.group === 'headline' ? -2 : line.fv === 'workshop' ? -1 : EXCHANGE_GROUPS.indexOf(line.group));
  return exchangeLines().map((line, index) => ({ line, index })).sort((first, second) => rank(first.line) - rank(second.line) || first.index - second.index).map(({ line }) => line);
}

// The Exchange as an open magazine: a picture page and a words page, swapping sides each item
// view: {snowflakes, snowMachine, seeds, test, closed} or {signedOut} or {error}; order(line) settles to {ok, test, data, error}
// picture(line) settles to a picture's address or null; head(view): lines under the magazine
export function mountExchange(container, view, { order, head = () => [], picture = async () => null, still = true }) {
  const lines = magazineLines();
  const pictures = new Map();
  let page = 0;
  let confirming = false;
  let status = null;
  let busy = false;

  const readable = () => !view.signedOut && (!view.error || view.error === 'closed');

  function draw(turn = 0) {
    const closed = !!view.closed || view.error === 'closed';
    if (!readable()) return container.replaceChildren(...head(view), node('p', 'frost-placeholder', view.signedOut ? COPY.exchangeSignIn : COPY.exchangeFailed));
    const shown = closed ? { ...view, closed: true } : view;
    const line = lines[page];
    const spread = node('div', `mag-spread ${page % 2 ? 'is-words-first' : 'is-picture-first'}${turn && !still ? turn > 0 ? ' is-turning-on' : ' is-turning-back' : ''}`);
    spread.dataset.line = line.id;
    spread.append(...(page % 2 ? [words(line, shown), photo(line)] : [photo(line), words(line, shown)]));
    if (closed) spread.append(node('p', 'frost-stamp', COPY.exchangeClosed));
    const magazine = node('div', 'magazine');
    magazine.append(tabs(line), spread, turner());
    container.replaceChildren(magazine, ...(closed ? [node('p', 'frost-placeholder', COPY.exchangeClosedNote)] : []), ...head(shown));
  }

  // Bookmarks along the top, one per group
  function tabs(line) {
    const bar = node('div', 'mag-tabs');
    for (const group of EXCHANGE_GROUPS) {
      const first = lines.findIndex((entry) => entry.group === group && entry.fv !== 'workshop');
      if (first < 0) continue;
      const tab = button(`mag-tab${line.group === group ? ' is-current' : ''}`, COPY.exchangeGroups[group], () => goTo(first));
      if (line.group === group) tab.setAttribute('aria-current', 'true');
      bar.append(tab);
    }
    return bar;
  }

  function turner() {
    const bar = node('div', 'mag-turner');
    const back = button('mag-turn is-back', COPY.exchangePrevious, () => goTo(page - 1));
    const on = button('mag-turn is-on', COPY.exchangeNext, () => goTo(page + 1));
    back.disabled = page === 0;
    on.disabled = page === lines.length - 1;
    const count = node('span', 'mag-count', fill(COPY.exchangePage, { page: page + 1, total: lines.length }));
    count.setAttribute('aria-live', 'polite');
    bar.append(back, count, on);
    return bar;
  }

  function photo(line) {
    const sheet = node('div', `mag-page is-photo is-${line.kind}`);
    const frame = node('div', 'mag-photo');
    if (line.kind === 'seed') frame.append(cropIcon(line.crop, SEED_PICTURE_PX));
    else if (line.kind === 'tag') frame.append(snowflakeIcon(TAG_FLAKE_PX, 'mag-tag-flake'));
    else {
      const image = node('img', 'mag-module');
      image.alt = '';
      if (pictures.has(line.id)) image.src = pictures.get(line.id);
      else Promise.resolve(picture(line)).catch(() => null).then((address) => {
        if (!address) return;
        pictures.set(line.id, address);
        image.src = address;
      });
      frame.append(image);
    }
    sheet.append(frame);
    return sheet;
  }

  function words(line, shown) {
    const state = lineState(line, shown);
    const sheet = node('div', `mag-page is-words frost-line is-${state}`);
    const price = node('p', 'frost-price');
    price.setAttribute('aria-label', fill(COPY.exchangePriceLabel, { price: line.price }));
    price.append(node('span', 'frost-price-number', String(line.price)), snowflakeIcon(26));
    sheet.append(node('p', 'mag-kicker', COPY.exchangeGroups[line.group]), node('h4', 'mag-name', lineName(line)), node('p', 'mag-text', lineText(line)));
    if (line.serves) sheet.append(node('p', 'mag-serves', fill(COPY.exchangeServes, { specials: line.serves.map((fv) => COPY.festiveModuleNames[fv] || fv).join(', ') })));
    sheet.append(price);
    if (confirming) {
      const ask = node('div', 'frost-confirm');
      ask.append(node('p', 'frost-confirm-text', fill(COPY.exchangeConfirm, { item: lineName(line), price: line.price })),
        button('frost-confirm-yes', COPY.exchangeYes, () => place(line)), button('frost-confirm-no', COPY.exchangeNo, () => {
          confirming = false;
          draw();
        }));
      sheet.append(ask);
    } else {
      const press = button('frost-order-button', state === 'owned' ? COPY.exchangeOwned : state === 'known' ? COPY.exchangeKnown : COPY.exchangeOrder, () => {
        confirming = true;
        status = null;
        draw();
        const yes = container.querySelector('.frost-confirm-yes');
        if (yes) yes.focus();
      });
      press.disabled = state !== 'ready' || busy;
      sheet.append(press);
      if (state === 'short') sheet.append(node('p', 'mag-short', COPY.exchangeShort));
    }
    if (status) sheet.append(statusNote(status));
    return sheet;
  }

  async function place(line) {
    if (busy) return;
    busy = true;
    const result = await Promise.resolve(order(line)).catch(() => ({ ok: false, error: 'offline' }));
    busy = false;
    confirming = false;
    if (result && result.ok && result.test) status = { ok: true, text: COPY.exchangeTestDone };
    else if (result && result.ok) {
      view = { ...view, snowflakes: result.data.snowflakes, ...(line.fv === 'snowmachine' ? { snowMachine: true } : {}), ...(line.kind === 'seed' ? { seeds: [...(view.seeds || []), line.crop] } : {}) };
      status = { ok: true, text: line.kind === 'seed' ? fill(COPY.exchangeSeedDone, { crop: cropName(line.crop) }) : line.kind === 'tag' ? COPY.exchangeTagDone : fill(COPY.exchangeDone, { item: lineName(line) }) };
    } else {
      const error = result ? result.error : 'offline';
      if (error === 'event-closed') view = { ...view, closed: true };
      status = { ok: false, text: COPY.exchangeErrors[error] || COPY.exchangeFailed };
    }
    draw();
  }

  // A page by number or by a line's id
  function goTo(target) {
    const next = typeof target === 'number' ? target : lines.findIndex((line) => line.id === target);
    if (next < 0 || next >= lines.length || next === page || busy) return;
    const turn = next > page ? 1 : -1;
    page = next;
    confirming = false;
    status = null;
    draw(turn);
  }

  draw();
  return { draw, goTo, page: () => page, step: (by) => readable() && goTo(page + by), view: () => view };
}
export const MAGAZINE_TURN_MS = TURN_MS;

// The gift envelope: two cut-outs to pick from, gifts left, who it is for; letters to open sit behind one button
// view: {tags: {total, used}, sent, received, test} or {signedOut} or {error}; send(to, kind) and open(gift) settle to {ok, data, error}
// flyMs: how long a sent envelope takes to seal and fly off; showLetters(element): puts the letters somewhere, or they sit below
export function mountGifts(container, view, { send, open, flyMs = 0, showLetters = null, changed = () => {} }) {
  const letters = node('div', 'gift-letters');
  let status = null;
  let busy = false;
  let kind = GIFT_KINDS[0];
  let typed = '';

  function draw() {
    if (view.signedOut) return container.replaceChildren(node('p', 'frost-placeholder', COPY.giftSignIn));
    if (view.error) return container.replaceChildren(node('p', 'frost-placeholder', view.error === 'closed' ? COPY.giftErrors['event-closed'] : COPY.giftFailed));
    const left = Math.max(0, view.tags.total - view.tags.used);
    const envelope = node('div', 'gift-envelope');
    const kinds = node('div', 'gift-cutouts');
    kinds.setAttribute('role', 'radiogroup');
    for (const option of GIFT_KINDS) {
      const choice = button(`frost-gift-kind is-${option}${option === kind ? ' is-picked' : ''}`, undefined, () => {
        kind = option;
        draw();
      });
      choice.append(CUTOUTS[option](), node('span', 'gift-kind-label', COPY.giftKinds[option]));
      choice.setAttribute('role', 'radio');
      choice.setAttribute('aria-checked', String(option === kind));
      kinds.append(choice);
    }
    const front = node('form', 'gift-front frost-gift-form');
    const field = node('input', 'frost-gift-to');
    field.type = 'text';
    field.value = typed;
    field.placeholder = COPY.giftTo;
    field.setAttribute('aria-label', COPY.giftTo);
    field.autocomplete = 'off';
    field.addEventListener('input', () => {
      typed = field.value;
    });
    const go = node('button', 'plain frost-gift-send', COPY.giftSend);
    go.type = 'submit';
    go.disabled = busy || left === 0;
    front.append(node('p', 'frost-tag-text', fill(COPY.giftTagsCount, { left, total: view.tags.total })), field, go);
    front.addEventListener('submit', (event) => {
      event.preventDefault();
      sendNow(envelope);
    });
    envelope.append(node('div', 'gift-back'), kinds, front, node('div', 'gift-flap'));
    const out = [envelope];
    const foot = node('div', 'gift-foot');
    if (status) foot.append(statusNote(status));
    else if (view.test) foot.append(node('p', 'frost-note', COPY.giftTestNote));
    const waiting = view.received.filter((gift) => !gift.opened).length;
    if (showLetters && view.received.length + view.sent.length > 0) {
      const mail = button(`gift-mail${waiting > 0 ? ' is-waiting' : ''}`, waiting > 0 ? fill(COPY.giftLettersNew, { count: waiting }) : fill(COPY.giftLetters, { count: view.received.length + view.sent.length }), () => showLetters(letters));
      foot.append(mail);
    }
    out.push(foot);
    drawLetters();
    if (!showLetters) out.push(letters);
    container.replaceChildren(...out);
  }

  function drawLetters() {
    const out = [node('h4', 'frost-group', COPY.giftReceived)];
    if (view.received.length === 0) out.push(node('p', 'frost-placeholder', COPY.giftNone));
    const envelopes = node('ul', 'frost-envelopes');
    for (const gift of view.received) envelopes.append(letter(gift));
    out.push(envelopes);
    if (view.sent.length > 0) {
      const list = node('ul', 'frost-sent');
      for (const gift of view.sent) list.append(node('li', 'frost-sent-row', fill(COPY.giftSentRow, { kind: COPY.giftKinds[gift.kind], name: gift.to || gift.toId })));
      out.push(node('h4', 'frost-group', COPY.giftSentList), list);
    }
    letters.replaceChildren(...out);
  }

  function letter(gift) {
    const item = node('li', `frost-envelope${gift.opened ? ' is-opened' : ''}`);
    item.append(node('span', 'frost-envelope-from', fill(COPY.giftFrom, { name: gift.from || gift.fromId })));
    if (gift.opened && gift.result) item.append(node('span', 'frost-envelope-result', giftText(gift.result)));
    else item.append(button('frost-envelope-open', COPY.giftOpen, () => openNow(gift, item)));
    return item;
  }

  async function sendNow(envelope) {
    if (busy) return;
    busy = true;
    const result = await Promise.resolve(send(typed.trim(), kind)).catch(() => ({ ok: false, error: 'offline' }));
    // The envelope seals and flies off before the next one is laid out
    if (result && result.ok && flyMs > 0) {
      envelope.classList.add('is-sending');
      await new Promise((done) => setTimeout(done, flyMs));
    }
    busy = false;
    if (result && result.ok && result.test) status = { ok: true, text: COPY.giftTestSent };
    else if (result && result.ok) {
      view = { ...view, tags: result.data.tags, sent: [...view.sent, { to: result.data.to, toId: result.data.toId, kind: result.data.kind }] };
      typed = '';
      status = { ok: true, text: fill(COPY.giftSent, { name: result.data.to }) };
    } else status = { ok: false, text: (COPY.giftErrors[result && result.error]) || COPY.giftFailed };
    draw();
  }

  async function openNow(gift, item) {
    if (busy) return;
    busy = true;
    const result = await Promise.resolve(open(gift)).catch(() => ({ ok: false, error: 'offline' }));
    busy = false;
    if (result && result.ok) {
      view = { ...view, received: view.received.map((entry) => (entry.id === gift.id ? { ...entry, opened: Date.now(), result: result.data.result } : entry)) };
      status = { ok: true, text: giftText(result.data.result) };
      changed(view);
      draw();
      return;
    }
    item.append(statusNote({ ok: false, text: result && result.error === 'collection-full' ? COPY.giftCollectionFull : COPY.giftOpenFailed }));
  }

  draw();
  return { draw, view: () => view };
}

// What an opened gift held
export const giftText = (result) => (result && result.resident ? fill(COPY.giftResident, { name: result.resident.name }) : COPY.giftDelivery);
