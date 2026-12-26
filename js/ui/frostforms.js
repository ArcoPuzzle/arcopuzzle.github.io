import { COPY } from './copy.js';
import { EXCHANGE_GROUPS, exchangeLines, orderProblem } from '../core/exchange.js';
import { GIFT_KINDS } from '../config.js';
import { cropName } from './garden.js';

// The Exchange and gift tags on the Frost Line desk (Run E4): drawn into a desk item, redrawn after each change
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function button(className, text, onClick) {
  const press = node('button', `plain ${className}`, text);
  press.type = 'button';
  press.addEventListener('click', onClick);
  return press;
}

// A line's name as the form shows it
export function lineName(line) {
  if (line.kind === 'seed') return fill(COPY.exchangeSeed, { crop: cropName(line.crop) });
  if (line.kind === 'tag') return COPY.exchangeTag;
  return COPY.festiveModuleNames[line.fv] || line.fv;
}

// The small print under a line: the headline's effect, the specials a companion serves
function lineNote(line) {
  if (line.group === 'headline') return COPY.exchangeHeadlineNote;
  if (line.serves) return fill(COPY.exchangeServes, { specials: line.serves.map((fv) => COPY.festiveModuleNames[fv] || fv).join(', ') });
  return null;
}

// A line's state on the form: ready to order, owned, known, or short of snowflakes
export function lineState(line, view) {
  const problem = orderProblem(line, { open: !view.closed, balance: view.test ? Infinity : view.snowflakes || 0, snowMachine: !!view.snowMachine, seeds: view.seeds || [] });
  return problem === 'owned' ? 'owned' : problem === 'known' ? 'known' : problem === 'closed' ? 'closed' : problem === 'short' ? 'short' : 'ready';
}

// The Exchange: snowflake count, then every line by group with an Order button and a confirm step
// view: {snowflakes, snowMachine, seeds, test, closed} or {signedOut} or {error}; order(line) settles to {ok, test, data, error}
export function mountExchange(container, view, { order, head = () => [] }) {
  let confirming = null;
  let status = null;
  let busy = false;

  function draw() {
    const out = [...head(view)];
    if (view.closed || (view.error === 'closed')) {
      out.push(node('p', 'frost-stamp', COPY.exchangeClosed), node('p', 'frost-placeholder', COPY.exchangeClosedNote));
    } else if (view.signedOut) {
      out.push(node('p', 'frost-placeholder', COPY.exchangeSignIn));
    } else if (view.error) {
      out.push(node('p', 'frost-placeholder', COPY.exchangeFailed));
    }
    if (view.signedOut || (view.error && view.error !== 'closed')) return container.replaceChildren(...out);
    const lines = exchangeLines();
    const shown = view.error === 'closed' ? { ...view, closed: true } : view;
    for (const group of EXCHANGE_GROUPS) {
      const rows = lines.filter((line) => line.group === group);
      if (rows.length === 0) continue;
      out.push(node('h4', 'frost-group', COPY.exchangeGroups[group]));
      const list = node('ul', `frost-lines is-${group}`);
      for (const line of rows) list.append(lineRow(line, shown));
      out.push(list);
    }
    if (status) {
      const note = node('p', `frost-status${status.ok ? '' : ' is-refused'}`, status.text);
      note.setAttribute('role', 'status');
      out.push(note);
    }
    container.replaceChildren(...out);
  }

  function lineRow(line, shown) {
    const state = lineState(line, shown);
    const row = node('li', `frost-line is-${state}`);
    const name = node('span', 'frost-line-name', lineName(line));
    const note = lineNote(line);
    const words = node('span', 'frost-line-words');
    words.append(name);
    if (note) words.append(node('span', 'frost-line-note', note));
    const price = node('span', 'frost-price', String(line.price));
    price.setAttribute('aria-label', fill(COPY.exchangePriceLabel, { price: line.price }));
    row.append(words, price);
    if (confirming === line.id) {
      const ask = node('span', 'frost-confirm');
      ask.append(node('span', 'frost-confirm-text', fill(COPY.exchangeConfirm, { item: lineName(line), price: line.price })),
        button('frost-confirm-yes', COPY.exchangeYes, () => place(line)), button('frost-confirm-no', COPY.exchangeNo, () => {
          confirming = null;
          draw();
        }));
      row.append(ask);
      return row;
    }
    const label = state === 'owned' ? COPY.exchangeOwned : state === 'known' ? COPY.exchangeKnown : COPY.exchangeOrder;
    const press = button('frost-order-button', label, () => {
      confirming = line.id;
      status = null;
      draw();
    });
    press.disabled = state !== 'ready' || busy;
    if (state === 'short') press.title = COPY.exchangeShort;
    row.append(press);
    return row;
  }

  async function place(line) {
    if (busy) return;
    busy = true;
    const result = await Promise.resolve(order(line)).catch(() => ({ ok: false, error: 'offline' }));
    busy = false;
    confirming = null;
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

  draw();
  return { draw, view: () => view };
}

// Gift tags: tags left, a send form with the kind, gifts sent, and envelopes to open
// view: {tags: {total, used}, sent, received, test} or {signedOut} or {error}; send(to, kind) and open(gift) settle to {ok, data, error}
export function mountGifts(container, view, { send, open }) {
  let status = null;
  let busy = false;
  let kind = GIFT_KINDS[0];
  let typed = '';

  function draw() {
    if (view.signedOut) return container.replaceChildren(node('p', 'frost-placeholder', COPY.giftSignIn));
    if (view.error) return container.replaceChildren(node('p', 'frost-placeholder', view.error === 'closed' ? COPY.giftErrors['event-closed'] : COPY.giftFailed));
    const out = [];
    if (view.test) out.push(node('p', 'frost-note', COPY.giftTestNote));
    const left = Math.max(0, view.tags.total - view.tags.used);
    const tags = node('p', 'frost-tag-count');
    tags.append(tagMarks(left, view.tags.total), node('span', 'frost-tag-text', fill(COPY.giftTagsCount, { left, total: view.tags.total })));
    out.push(tags);
    const form = node('form', 'frost-gift-form');
    const field = node('input', 'frost-gift-to');
    field.type = 'text';
    field.value = typed;
    field.placeholder = COPY.giftTo;
    field.setAttribute('aria-label', COPY.giftTo);
    field.autocomplete = 'off';
    field.addEventListener('input', () => {
      typed = field.value;
    });
    const kinds = node('div', 'frost-gift-kinds');
    kinds.setAttribute('role', 'radiogroup');
    for (const option of GIFT_KINDS) {
      const choice = button(`frost-gift-kind${option === kind ? ' is-picked' : ''}`, COPY.giftKinds[option], () => {
        kind = option;
        draw();
      });
      choice.setAttribute('role', 'radio');
      choice.setAttribute('aria-checked', String(option === kind));
      kinds.append(choice);
    }
    const go = node('button', 'plain frost-gift-send', COPY.giftSend);
    go.type = 'submit';
    go.disabled = busy || left === 0;
    form.append(field, kinds, go);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      sendNow();
    });
    out.push(form);
    if (status) {
      const note = node('p', `frost-status${status.ok ? '' : ' is-refused'}`, status.text);
      note.setAttribute('role', 'status');
      out.push(note);
    }
    if (view.sent.length > 0) {
      out.push(node('h4', 'frost-group', COPY.giftSentList));
      const list = node('ul', 'frost-sent');
      for (const gift of view.sent) list.append(node('li', 'frost-sent-row', fill(COPY.giftSentRow, { kind: COPY.giftKinds[gift.kind], name: gift.to || gift.toId })));
      out.push(list);
    }
    out.push(node('h4', 'frost-group', COPY.giftReceived));
    if (view.received.length === 0) out.push(node('p', 'frost-placeholder', COPY.giftNone));
    const envelopes = node('ul', 'frost-envelopes');
    for (const gift of view.received) envelopes.append(envelope(gift));
    out.push(envelopes);
    container.replaceChildren(...out);
  }

  // A row of small tag shapes, the used ones faint
  function tagMarks(left, total) {
    const marks = node('span', 'frost-tag-marks');
    marks.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < total; index++) marks.append(node('span', `frost-tag-mark${index < left ? '' : ' is-used'}`));
    return marks;
  }

  function envelope(gift) {
    const item = node('li', `frost-envelope${gift.opened ? ' is-opened' : ''}`);
    item.append(node('span', 'frost-envelope-from', fill(COPY.giftFrom, { name: gift.from || gift.fromId })));
    if (gift.opened && gift.result) item.append(node('span', 'frost-envelope-result', resultText(gift.result)));
    else item.append(button('frost-envelope-open', COPY.giftOpen, () => openNow(gift)));
    return item;
  }

  const resultText = (result) => (result.resident ? fill(COPY.giftResident, { name: result.resident.name }) : COPY.giftDelivery);

  async function sendNow() {
    if (busy) return;
    busy = true;
    const result = await Promise.resolve(send(typed.trim(), kind)).catch(() => ({ ok: false, error: 'offline' }));
    busy = false;
    if (result && result.ok && result.test) status = { ok: true, text: COPY.giftTestSent };
    else if (result && result.ok) {
      view = { ...view, tags: result.data.tags, sent: [...view.sent, { to: result.data.to, toId: result.data.toId, kind: result.data.kind }] };
      typed = '';
      status = { ok: true, text: fill(COPY.giftSent, { name: result.data.to }) };
    } else status = { ok: false, text: (COPY.giftErrors[result && result.error]) || COPY.giftFailed };
    draw();
  }

  async function openNow(gift) {
    if (busy) return;
    busy = true;
    const result = await Promise.resolve(open(gift)).catch(() => ({ ok: false, error: 'offline' }));
    busy = false;
    if (result && result.ok) {
      view = { ...view, received: view.received.map((entry) => (entry.id === gift.id ? { ...entry, opened: Date.now(), result: result.data.result } : entry)) };
      status = { ok: true, text: resultText(result.data.result) };
    } else status = { ok: false, text: result && result.error === 'collection-full' ? COPY.giftCollectionFull : COPY.giftOpenFailed };
    draw();
  }

  draw();
  return { draw, view: () => view };
}
