import { COPY } from './copy.js';
import { RESIDENT_RARITIES, FROST_LINE, NEW_YEAR } from '../config.js';
import { eventLine, skinMark } from './eventcard.js';
import { eventOf, eventOfSkin, isStallSkin } from '../core/events.js';
import { badgeSvg } from './badgeart.js';
import { CODE_INPUT_MAX, normalizeCode } from '../core/promo.js';
import { stampTilt } from '../core/reveal.js';
import { openPaperPop } from './paperpop.js';
import { burst } from './revealview.js';
import { pieceName } from './cards.js';
import { avatarFigureEl } from './profilepage.js';
import { idPhotoFigure } from './residentcard.js';
import { node, pressButton, fill } from './svgkit.js';

// Redeem a promotional code: the box, then what came with it (Run FL3)
const PORTRAIT_PX = 104; // resident picture on a reward card
const CARD_STEP_MS = 420; // each reward lands this long after the one before

const errorText = (code) => COPY.codeErrors[code] || COPY.accountErrors[code] || COPY.accountErrors.server;

// One reward: picture, what it is, its name, rarity stamp, its event's tag
function rewardCard({ picture, kind, name, event, rarity = null, mark = '' }, index) {
  const card = node('li', 'redeem-card');
  card.style.setProperty('--land', `${index * CARD_STEP_MS}ms`);
  const frame = node('div', 'redeem-picture');
  frame.append(picture);
  card.append(frame, node('span', 'redeem-kind', kind), node('strong', `redeem-name ${mark}`.trim(), name));
  if (rarity) {
    const stamp = node('span', 'reveal-stamp redeem-stamp', COPY.rarityNames[rarity] || rarity);
    stamp.dataset.rarity = rarity;
    stamp.style.setProperty('--tilt', `${stampTilt(index + 1)}deg`);
    card.append(stamp);
  }
  const tag = node('span', 'frost-tag', event === FROST_LINE.id ? COPY.frostTag : eventLine(event));
  tag.dataset.event = event;
  card.append(tag);
  return card;
}

// hooks: promo {redeem, needsSignIn}, signIn(), received(data), pictureOf(data) with {piece, skins by id} as promises of image sources, goCollection(), goArcology(), reducedMotion()
export function openRedeem(hooks) {
  const pop = openPaperPop({ className: 'redeem-sheet', kicker: COPY.codeKicker });
  const title = node('h2', 'paper-pop-title', COPY.codeTitle);
  if (hooks.promo.needsSignIn()) {
    pop.body.append(title, node('p', 'paper-pop-text', COPY.codeSignIn), pressButton('primary', COPY.accountSignIn, () => {
      pop.close();
      hooks.signIn();
    }));
    return pop;
  }

  const form = node('form', 'redeem-form');
  const input = node('input', 'redeem-code');
  Object.assign(input, { type: 'text', autocomplete: 'off', spellcheck: false, maxLength: CODE_INPUT_MAX, required: true });
  input.setAttribute('autocapitalize', 'characters');
  input.setAttribute('aria-label', COPY.codeLabel);
  const go = node('button', 'primary', COPY.codeRedeem);
  go.type = 'submit';
  const status = node('p', 'sheet-status redeem-status');
  status.setAttribute('role', 'status');
  form.append(input, go);

  function show(data, sample) {
    const cards = [];
    const image = (source) => {
      const picture = node('img');
      picture.alt = '';
      Promise.resolve(source).then((src) => { if (src) picture.src = src; }, () => {});
      return picture;
    };
    // Stall skins are given without a card (Ken); they wait in the Collection
    const skins = (data.skins || [data.skin].filter(Boolean)).filter((skin) => !isStallSkin(skin));
    const pictures = hooks.pictureOf({ ...data, skins });
    if (data.piece) cards.push({ picture: image(pictures.piece), kind: eventOf(data.piece) === NEW_YEAR.id ? COPY.codeNewYearModule : COPY.codeModule, name: pieceName(data.piece), rarity: data.piece.rarity, event: eventOf(data.piece) || FROST_LINE.id, mark: eventOf(data.piece) === NEW_YEAR.id ? 'newyear-mark' : '' });
    if (data.badge) cards.push({ picture: badgeSvg(data.badge, { size: PORTRAIT_PX, key: 'redeem' }), kind: COPY.codeBadge, name: data.badge.name, event: NEW_YEAR.id });
    if (data.resident) cards.push({ picture: avatarFigureEl({ ...data.resident.record, rarity: data.resident.rarity }, `redeem:${data.resident.record.looks}`, PORTRAIT_PX, idPhotoFigure(data.resident.record, data.resident.rarity)), kind: eventOf(data.resident.record) === NEW_YEAR.id ? COPY.codeNewYearResident : COPY.codeResident, name: data.resident.record.name, rarity: data.resident.rarity, event: eventOf(data.resident.record) || FROST_LINE.id });
    for (const skin of skins) cards.push({ picture: image(pictures.skins[skin]), kind: skinKind(skin), name: COPY.coreSkinNames[skin], event: eventOfSkin(skin), mark: skinMark(skin) });
    const list = node('ul', 'redeem-cards');
    list.append(...cards.map(rewardCard));
    const actions = node('div', 'redeem-actions');
    const leave = (then) => () => {
      pop.close();
      then();
    };
    const first = pressButton('primary', COPY.revealCollection, leave(hooks.goCollection));
    actions.append(first, pressButton('plain', COPY.revealArcology, leave(hooks.goArcology)));
    pop.body.replaceChildren(node('h2', 'paper-pop-title', COPY.codeDoneTitle), node('p', 'paper-pop-text', sample ? COPY.codeSample : data.badge ? COPY.codeDoneBadge : COPY.codeDone), list, actions);
    pop.sheet.classList.add('is-done');
    const best = RESIDENT_RARITIES[Math.max(0, ...cards.map((card) => RESIDENT_RARITIES.indexOf(card.rarity)))];
    if (!hooks.reducedMotion()) pop.page.append(burst(best, data.piece ? data.piece.seed : 1));
    first.focus();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (go.disabled) return;
    if (!normalizeCode(input.value)) {
      status.textContent = COPY.codeErrors['code-wrong'];
      return;
    }
    input.disabled = go.disabled = true;
    status.textContent = COPY.codeWorking;
    const result = await Promise.resolve(hooks.promo.redeem(input.value)).catch(() => ({ ok: false, error: 'offline' }));
    if (!result.ok) {
      input.disabled = go.disabled = false;
      status.textContent = errorText(result.error);
      if (pop.isOpen()) input.select();
      return;
    }
    if (!result.test) hooks.received(result.data);
    if (pop.isOpen()) show(result.data, !!result.test);
  });
  pop.body.append(title, node('p', 'paper-pop-text', COPY.codeIntro), form, status);
  if (hooks.typed) input.value = hooks.typed;
  input.focus();
  return pop;
}

// What a kept skin goes on
export const skinKind = (skin) => (isStallSkin(skin) ? COPY.stallSkinKind : COPY.coreSkinKind);

// The words a kept skin's card gives in the Collection
export const coreSkinLines = (entry) => [
  { text: COPY.coreSkinAbout[entry.skin] },
  isStallSkin(entry.skin) ? { text: eventLine(eventOfSkin(entry.skin)), event: eventOfSkin(entry.skin) } : { text: COPY.frostTag, frost: true },
  ...(entry.from ? [{ text: fill(COPY.fromLine, { source: COPY.sourceNames[entry.from] }) }] : []),
].map((line) => ({ ...line, skin: true }));
