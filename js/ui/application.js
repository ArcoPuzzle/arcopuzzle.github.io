import { COPY } from './copy.js';
import { openPaperPop } from './paperpop.js';
import { rarityTag } from './residentcard.js';
import { applicationRows, applicationTimeline, pickState, formNumber } from '../core/application.js';
import { dailyNumber } from '../core/puzzleplay.js';
import { isLadderKey } from '../core/ladderrewards.js';
import { DAILY_ZONE } from '../core/daily.js';
import { formatPlayerId } from '../core/playerid.js';
import { percentText, timesText } from './rewardsheet.js';
import { playerMark } from '../core/playersign.js';
import { later, pause } from './motionclock.js';
import { showPicture } from './portrait.js';
import { openEnvelope, LEAD_MS } from './envelope.js';
import { createSkipButton } from './skipbutton.js';
import { makeRng } from '../core/rng.js';

const SVG = 'http://www.w3.org/2000/svg';
const SHAKE_MS = 150; // row shake when a term lands
const STRIKE_MS = 200; // red pen line across a void row
const VOID_STROKE_MS = 95; // each VOID stroke after the last
const VOID_STROKES = ['M6 7 L15 33 L25 6', 'M44 8 C36 9 33 20 36 28 C39 35 50 35 54 26 C58 17 54 7 44 8', 'M68 7 L66 33', 'M82 7 L79 33 M82 8 C96 6 104 14 101 23 C98 31 89 33 79 33']; // VOID by hand, one stroke each
const VOID_BOX = '0 0 108 40'; // VOID drawing box
const CLIP_FRONT = 'M11 15 V41 A4 4 0 0 0 19 41 V9 A7.5 7.5 0 0 0 4 9 V13'; // paper clip: inner loop and top bend, in front of the slip
const CLIP_BACK = 'M4 9 V47'; // paper clip: the long leg behind both papers
const CLIP_VIEW = '0 0 23 52'; // paper clip drawing box
const SIGN_STROKE_MS = 330; // each signature stroke writes this long
const SIGN_GAP_MS = 90; // pen lift between strokes
const FROST_BOX = [150, 64]; // one frosted corner, in px
const FROST_STEMS = 9; // ice ferns growing out of a corner
const FROST_CORNERS = ['tl', 'tr', 'bl', 'br']; // one drawing each
const DATE_STYLE = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }; // Daily date on the form
const RUNG_DATE_STYLE = { ...DATE_STYLE, timeZone: DAILY_ZONE }; // the day a rung was finished

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function svg(tag, attributes = {}) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name === 'class') element.classList.add(...String(value).split(' '));
    else element.setAttribute(name, String(value));
  }
  return element;
}

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name]));

// A term as printed on the form
export function termText(term) {
  if (term.kind === 'base') return fill(COPY.applicationBase, { value: percentText(term.value) });
  if (term.kind === 'happy') return fill(COPY.applicationHappy, { value: percentText(term.value) });
  if (term.kind === 'level') return fill(COPY.applicationLevel, { level: COPY.specialLevels[term.level] || term.level, value: percentText(term.value) });
  if (term.kind === 'perk' && term.id) return fill(COPY.applicationPerkNamed, { name: COPY.luckNames[term.id] || COPY.perkNameOf[term.id] || COPY.amenityFunctionNames[term.id] || term.id, value: percentText(term.value) });
  if (term.kind === 'perk') return fill(COPY.applicationPerk, { value: percentText(term.value) });
  if (term.kind === 'visit') return fill(COPY.visitTerms[term.id], { count: term.count, level: COPY.specialLevels[term.level] || '', value: percentText(Math.abs(term.value) / 100) });
  if (term.kind === 'spirit') return fill(COPY.applicationSpirit, { value: percentText(term.value) });
  if (term.kind === 'times') return timesText(term.value);
  return `= ${percentText(term.value)}`;
}

// A starter kit's name: the companion piece, or the seed packet
const kitName = (kit) => (kit && kit.fv ? COPY.festiveModuleNames[kit.fv] || kit.fv : kit && kit.crop ? fill(COPY.specialKitSeed, { crop: COPY.crops[kit.crop] ? COPY.crops[kit.crop].name : kit.crop }) : '');

// Handwritten VOID, drawn one stroke after another
function voidMark(at) {
  const mark = svg('svg', { class: 'app-void', viewBox: VOID_BOX, 'aria-hidden': 'true' });
  VOID_STROKES.forEach((path, index) => mark.append(svg('path', { d: path, pathLength: 1, style: `--at: ${at + STRIKE_MS + index * VOID_STROKE_MS}ms` })));
  return mark;
}

function stamp(at) {
  const mark = node('span', 'app-stamp', COPY.applicationApproved);
  mark.style.setProperty('--at', `${at}ms`);
  return mark;
}

// One corner's ice ferns: stems fanning from the corner along both edges, with short barbs
function frostCorner(corner, seed) {
  const rng = makeRng(seed);
  const [wide, high] = FROST_BOX;
  const parts = [];
  const round = (value) => Math.round(value * 10) / 10;
  for (let stem = 0; stem < FROST_STEMS; stem++) {
    const along = stem / (FROST_STEMS - 1);
    // Long and flat along the top edge, short and steep down the side
    const flat = stem % 3 !== 2;
    const from = flat ? [along * wide * 0.72, 0] : [0, along * high * 0.72];
    const angle = flat ? 0.12 + rng.next() * 0.5 : 0.75 + rng.next() * 0.5;
    const length = (1 - along * 0.6) * (16 + rng.next() * 18);
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    parts.push(`M${round(from[0])} ${round(from[1])}l${round(dx * length)} ${round(dy * length)}`);
    for (let barb = 4; barb < length - 2; barb += 4) {
      const reach = (1 - barb / length) * 7 + 1.5;
      for (const side of [-1, 1]) parts.push(`M${round(from[0] + dx * barb)} ${round(from[1] + dy * barb)}l${round(Math.cos(angle + side) * reach)} ${round(Math.sin(angle + side) * reach)}`);
    }
  }
  const drawing = svg('svg', { class: `app-frost is-${corner}`, viewBox: `0 0 ${wide} ${high}`, 'aria-hidden': 'true' });
  drawing.append(svg('path', { d: parts.join('') }));
  return drawing;
}

// Terms and verdict of one line; times from the timeline
function lineParts(row, times) {
  const terms = node('span', 'app-terms');
  row.terms.forEach((term, index) => {
    const item = node('span', `app-term is-${term.kind}`, termText(term));
    item.style.setProperty('--at', `${times.terms[index]}ms`);
    terms.append(item);
  });
  const result = node('span', 'app-result');
  result.append(row.approved ? stamp(times.result) : voidMark(times.result));
  return { terms, result };
}

// Each landing shakes the line a little
const shakeList = (times) => times.terms.map((at) => `app-shake ${SHAKE_MS}ms ease-out ${at + 200}ms`).join(', ');

// The paper clip: a back leg under the slip and the front loops over it, with a light edge for depth
function paperClip() {
  const layer = (className, path) => {
    const drawing = svg('svg', { class: className, viewBox: CLIP_VIEW, 'aria-hidden': 'true' });
    drawing.append(svg('path', { d: path, class: 'app-clip-shade' }), svg('path', { d: path, class: 'app-clip-wire' }), svg('path', { d: path, class: 'app-clip-shine' }));
    return drawing;
  };
  return [layer('app-clip app-clip-back', CLIP_BACK), layer('app-clip app-clip-front', CLIP_FRONT)];
}

// The player's signature, written stroke by stroke unless still
function signatureMark(player, written) {
  const sign = playerMark(player);
  const mark = svg('svg', { class: 'app-signature', viewBox: sign.box.join(' '), 'aria-hidden': 'true' });
  sign.strokes.forEach((d, index) => {
    const path = svg('path', { d, pathLength: 1 });
    path.style.setProperty('--sign-at', `${index * (SIGN_STROKE_MS + SIGN_GAP_MS)}ms`);
    path.style.setProperty('--sign-ms', `${SIGN_STROKE_MS}ms`);
    mark.append(path);
  });
  if (written) mark.classList.add('is-written');
  return { mark, ms: sign.strokes.length * (SIGN_STROKE_MS + SIGN_GAP_MS) };
}

// Tenancy Application pop-up: itemised lines, stamps, Sign here, the clipped Permit Delivery slip
// hooks: player() {name, playerId, signature}, portrait(row) (a picture or its promise), accept(id), openDelivery(id, closeForm), moveIn(row) -> Promise, reducedMotion(), frosty() while the Frost Line runs, closed() once the form is gone
// envelope: the flying rewards envelope from swoopEnvelope, opened into the form first
export function openApplication(reward, { points = null, hooks, envelope = null }) {
  const rows = applicationRows(reward);
  const times = applicationTimeline(rows);
  let finished = false;
  let timer = 0;
  const pop = openPaperPop({ className: 'application-sheet', kicker: COPY.applicationKicker, onKey: () => finish(), onClose: () => {
    clearTimeout(timer);
    if (hooks.closed) hooks.closed();
  } });
  const form = node('div', 'app-form');
  const player = hooks.player() || { name: '', playerId: 0 };

  // Header: title, Daily, applicant, score, form number and small print
  const head = node('header', 'app-head');
  const number = node('p', 'app-number', fill(COPY.applicationFormNo, { number: formNumber(reward, player.playerId) }));
  const title = node('h2', 'app-title', COPY.applicationTitle);
  const facts = node('dl', 'app-facts');
  const fact = (label, value) => facts.append(node('dt', '', label), node('dd', '', value));
  if (isLadderKey(reward.date)) fact(COPY.applicationRung, [reward.rung ? `#${reward.rung}` : '', reward.at ? new Date(reward.at).toLocaleDateString('en-US', RUNG_DATE_STYLE) : ''].filter(Boolean).join(', '));
  else fact(COPY.applicationDaily, `#${dailyNumber(reward.date)}, ${new Date(`${reward.date}T00:00:00Z`).toLocaleDateString('en-US', DATE_STYLE)}`);
  fact(COPY.applicationApplicant, `${player.name} ${formatPlayerId(player.playerId)}`);
  fact(COPY.applicationScore, points === null ? `${reward.percent}% ${COPY.applicationOfPar}` : `${points} ${COPY.resultsPoints}, ${reward.percent}% ${COPY.applicationOfPar}`);
  head.append(number, title, facts, node('p', 'app-print', COPY.applicationPrint));

  const status = node('p', 'status app-status');
  status.setAttribute('role', 'status');
  const state = pickState(reward);
  const signLines = []; // open lines: {line, special}
  const closeLine = (entry) => {
    signLines.splice(signLines.indexOf(entry), 1);
    entry.line.disabled = true;
  };
  // The lines one signing ends grey out: the other residents, or none for a special module
  const greyLines = (ends) => {
    for (const entry of signLines.filter(ends)) {
      closeLine(entry);
      entry.line.classList.add('is-greyed');
    }
  };
  const wakeLines = () => signLines.forEach(({ line }) => { line.disabled = false; });

  // A signature line: the label, the rule, and the signature once written
  function signLine(row, { open, signed }) {
    const line = node('button', `app-sign${signed ? ' is-signed' : ''}${open || signed ? '' : ' is-greyed'}`);
    line.type = 'button';
    line.disabled = !open;
    line.setAttribute('aria-label', fill(COPY.applicationSignFor, { name: row.kind === 'special' ? COPY.festiveModuleNames[row.fv] || row.fv : row.name }));
    line.append(node('span', 'app-sign-label', COPY.applicationSignHere), node('span', 'app-sign-rule'));
    if (signed) line.append(signatureMark(player, true).mark);
    return line;
  }

  // Sign here on approved lines while a pick is open: signature, then the dap-up, then Moved in
  function actions(row, at) {
    const box = node('span', 'app-actions');
    box.style.setProperty('--at', `${at}ms`);
    if (!row.approved) return box;
    const special = row.kind === 'special';
    if (state.picked === row.id || state.specialsPicked.includes(row.id)) {
      box.append(signLine(row, { open: false, signed: true }), node('span', 'app-moved', special ? COPY.specialDelivered : reward.pickedHeld ? COPY.applicationHeld : COPY.applicationMovedIn));
      return box;
    }
    const open = state.acceptable.includes(row.id);
    const line = signLine(row, { open, signed: false });
    if (open) {
      const entry = { line, special };
      signLines.push(entry);
      line.addEventListener('click', async () => {
        for (const other of signLines) other.line.disabled = true;
        status.textContent = COPY.rewardWorking;
        const { mark, ms } = signatureMark(player, !!hooks.reducedMotion());
        line.classList.add('is-signed');
        line.append(mark);
        const [result] = await Promise.all([hooks.accept(row.id), pause(hooks.reducedMotion() ? 0 : ms)]);
        if (!result.ok) {
          mark.remove();
          line.classList.remove('is-signed');
          status.textContent = COPY.rewardErrors[result.error] || COPY.rewardErrors.server;
          if (result.error === 'reward-expired') greyLines(() => true);
          else if (result.error === 'already-picked') greyLines((other) => (special ? other === entry : !other.special));
          wakeLines();
          return;
        }
        closeLine(entry);
        if (!special) {
          state.picked = row.id;
          greyLines((other) => !other.special);
        }
        wakeLines();
        // A special module arrives with its starter kit; no move-in moment
        if (special) {
          status.textContent = fill(result.data && result.data.packed ? COPY.specialPacked : COPY.specialSigned, { name: COPY.festiveModuleNames[row.fv] || row.fv, kit: kitName(row.kit) });
          box.append(node('span', 'app-moved', COPY.specialDelivered));
          return;
        }
        const held = !!result.data && !!result.data.resident && result.data.resident.status === 'held';
        status.textContent = fill(held ? COPY.rewardTakenHeld : COPY.rewardTaken, { name: row.name });
        await hooks.moveIn(row);
        box.append(node('span', 'app-moved', held ? COPY.applicationHeld : COPY.applicationMovedIn));
      });
    }
    box.append(line);
    return box;
  }

  // Santa or the Humbug joined at the finish: signing only plays the moment
  function visitActions(row, at) {
    const box = node('span', 'app-actions');
    box.style.setProperty('--at', `${at}ms`);
    if (!row.approved) return box;
    const joined = () => node('span', 'app-moved', row.held ? COPY.applicationHeld : COPY.applicationMovedIn);
    const line = signLine(row, { open: row.fresh, signed: !row.fresh });
    box.append(line);
    if (!row.fresh) {
      box.append(joined());
      return box;
    }
    line.addEventListener('click', async () => {
      line.disabled = true;
      const { mark, ms } = signatureMark(player, !!hooks.reducedMotion());
      line.classList.add('is-signed');
      line.append(mark);
      reward.visit.fresh = false;
      await pause(hooks.reducedMotion() ? 0 : ms);
      status.textContent = fill(row.held ? COPY.rewardTakenHeld : COPY.rewardTaken, { name: row.name });
      await hooks.moveIn(row);
      box.append(joined());
    });
    return box;
  }

  // One signing a form; on a rung the visitor and a special module are beside the count
  const one = node('p', 'app-one');
  one.append(node('strong', 'app-one-rule', COPY.applicationOne));
  const humbug = !!rows.visit && rows.visit.festive === 'humbug';
  const hasSpecial = rows.residents.some((row) => row.kind === 'special');
  const beside = rows.visit && hasSpecial ? (humbug ? COPY.applicationNotHumbugSpecial : COPY.applicationNotSantaSpecial) : rows.visit ? (humbug ? COPY.applicationNotHumbug : COPY.applicationNotSanta) : hasSpecial ? COPY.applicationNotSpecial : '';
  if (beside) one.append(node('span', 'app-one-hand', beside));

  const frosty = !!hooks.frosty && !!hooks.frosty();
  const list = node('ol', 'app-rows');
  [...rows.residents, ...(rows.visit ? [rows.visit] : [])].forEach((row, index) => {
    const visitor = row.kind === 'visit';
    const at = visitor ? times.visit : times.residents[index];
    const extra = visitor || row.kind === 'special';
    const line = node('li', `app-row ${row.approved ? 'is-approved' : 'is-void'}${visitor ? ' is-visit' : ''}${extra ? ' is-extra' : ''}${extra && frosty ? ' is-frosty' : ''}`);
    line.style.animation = shakeList(at);
    if (extra) line.append(node('span', 'app-extra-tab', COPY.applicationExtra));
    if (extra && frosty) line.append(...FROST_CORNERS.map((corner, place) => frostCorner(corner, index * FROST_CORNERS.length + place + 1)));
    const who = node('span', 'app-who');
    // A special module (Run E3): a plain mark for its portrait, the module's name
    if (row.kind === 'special') who.append(node('span', 'app-portrait app-special', COPY.specialFormMark), node('strong', 'app-name', COPY.festiveModuleNames[row.fv] || row.fv), rarityTag(row.rarity));
    else {
      const image = node('img', 'app-portrait');
      image.alt = '';
      showPicture(image, hooks.portrait(row));
      who.append(image, node('strong', 'app-name', row.name), rarityTag(row.rarity));
    }
    const { terms, result } = lineParts(row, at);
    line.append(who, terms, result, visitor ? visitActions(row, at.done) : actions(row, at.done));
    if (!row.approved) {
      // Red pen across the line, drawn left to right
      const strike = node('span', 'app-strike');
      strike.setAttribute('aria-hidden', 'true');
      strike.style.setProperty('--at', `${at.result}ms`);
      line.append(strike);
    }
    list.append(line);
  });

  // The Permit Delivery slip, clipped on as a bonus
  const slip = node('aside', `app-slip ${rows.delivery.approved ? 'is-approved' : 'is-void'}`);
  slip.style.setProperty('--at', `${times.slip}ms`);
  const [clipBack, clipFront] = paperClip();
  const slipHead = node('div', 'app-slip-head');
  slipHead.append(node('strong', 'app-name', COPY.deliveryName), node('span', 'app-slip-note', COPY.applicationBonus));
  const slipLine = node('div', 'app-row app-slip-row');
  slipLine.style.animation = shakeList(times.delivery);
  const parts = lineParts(rows.delivery, times.delivery);
  slipLine.append(parts.terms, parts.result);
  const slipActions = node('span', 'app-actions');
  slipActions.style.setProperty('--at', `${times.delivery.done}ms`);
  if (rows.delivery.approved && rows.delivery.id !== null && !rows.delivery.opened && !rows.delivery.held) {
    const openNow = node('button', 'primary', COPY.applicationOpenNow);
    openNow.type = 'button';
    const later = node('button', 'plain', COPY.applicationKeep);
    later.type = 'button';
    openNow.addEventListener('click', () => hooks.openDelivery(rows.delivery.id, () => pop.close()));
    later.addEventListener('click', () => slipActions.replaceChildren(node('span', 'app-moved', COPY.applicationKept)));
    slipActions.append(openNow, later);
  } else if (rows.delivery.approved && rows.delivery.held) slipActions.append(node('span', 'app-moved app-held', COPY.applicationHeld));
  else if (rows.delivery.approved && rows.delivery.opened) slipActions.append(node('span', 'app-moved', COPY.applicationOpened));
  else if (rows.delivery.approved) slipActions.append(node('span', 'app-moved', COPY.applicationKept));
  slipLine.append(slipActions);
  slip.append(clipBack, slipHead, slipLine, clipFront);

  const foot = node('p', 'app-foot', state.expired ? COPY.rewardExpired : state.picked && state.acceptable.length === 0 ? '' : hasSpecial ? COPY.applicationExpirySpecial : COPY.applicationExpiry);
  const skip = createSkipButton(() => finish());
  form.append(head, one, list, slip, foot, status, skip.button);
  pop.body.append(form);

  // Skip: every animation lands at its end at once
  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    form.classList.remove('is-waiting');
    form.classList.add('is-finished');
    skip.done();
  }
  const start = () => {
    form.classList.remove('is-waiting');
    timer = later(finish, times.end + SHAKE_MS);
  };
  if (hooks.reducedMotion()) {
    if (envelope) envelope.flying.remove();
    finish();
  } else if (envelope) {
    // Every row waits until the form is out of its envelope, then a short pause
    form.classList.add('is-waiting');
    openEnvelope(envelope, pop.page, pop.sheet).then(() => pause(LEAD_MS)).then(start);
  } else start();
  pop.page.addEventListener('pointerdown', (event) => {
    if (finished) return;
    // A finger scrolls the form; only the button skips, and the margin does not close it
    if (skip.touched(event)) {
      if (event.target === pop.page) event.stopImmediatePropagation();
      return;
    }
    event.stopImmediatePropagation();
    finish();
  }, true);
  return { close: pop.close, finish, form };
}
