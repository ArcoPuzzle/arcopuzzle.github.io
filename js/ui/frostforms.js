import { COPY } from './copy.js';
import { GIFT_KINDS } from '../config.js';
import { node, pressButton, fill } from './svgkit.js';
import { elfCutout, houseCutout } from './deskart.js';

// The gift envelope on the Frost Line desk (Runs E4 and FL2), redrawn after each change
const CUTOUTS = { resident: elfCutout, delivery: houseCutout }; // the envelope's cut-out per gift kind

const button = (className, text, onClick) => pressButton(`plain ${className}`, text, onClick);

function statusNote(status) {
  const note = node('p', `frost-status${status.ok ? '' : ' is-refused'}`, status.text);
  note.setAttribute('role', 'status');
  return note;
}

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
