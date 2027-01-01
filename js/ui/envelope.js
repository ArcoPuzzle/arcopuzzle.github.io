import { COPY } from './copy.js';
import { snowflakePath } from './snowflake.js';
import { motion, pause } from './motionclock.js';

const SVG = 'http://www.w3.org/2000/svg';
export const SWOOP_MS = 420; // the envelope flies to the middle and grows to the form's width
export const FLAP_MS = 150; // the flap lifts and the seal breaks
export const SLIDE_MS = 340; // the form slides up out of the envelope
export const DROP_MS = 300; // the envelope falls away off screen
export const LEAD_MS = 260; // short pause before the first row starts
const SEAL_FLAKE = 9.5; // snowflake pressed into the festive seal
const GINGERBREAD = 'M15 11a4 4 0 0 1 3 6.6l4.4.6a1.7 1.7 0 0 1 0 3.4L18.6 22l2.2 6.2a1.7 1.7 0 0 1-3.2 1.3L15 25l-2.6 4.5a1.7 1.7 0 0 1-3.2-1.3L11.4 22l-3.8-.4a1.7 1.7 0 0 1 0-3.4l4.4-.6A4 4 0 0 1 15 11Z'; // the cookies' postage figure, units
const FORM_WIDTH = 720; // widest the form gets, px
const FORM_VIEW_SHARE = 0.92; // narrow screens: share of the window width
const SLIDE_FROM_SHARE = 0.6; // the form's top starts this far down, under the pocket
const DROP_TURN_DEG = 9; // the envelope tips as it falls
const EASE_FLY = 'cubic-bezier(0.25, 0.8, 0.3, 1)'; // swoop and slide
const EASE_FALL = 'cubic-bezier(0.5, 0, 0.9, 0.6)'; // the drop speeds up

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

// Postage stamp: a small tower on a perforated edge, with a wavy postmark over its corner
// person: a gingerbread figure in place of the tower
function postage(person) {
  const stamp = node('span', 'env-stamp');
  stamp.setAttribute('aria-hidden', 'true');
  const art = svg('svg', { viewBox: '0 0 30 36', class: 'env-stamp-art' });
  const value = svg('text', { x: 15, y: 9, class: 'env-stamp-value' });
  value.textContent = '1';
  art.append(
    svg('rect', { x: 3, y: 3, width: 24, height: 30, class: 'env-stamp-face' }),
    person ? svg('path', { d: GINGERBREAD, class: 'env-stamp-person' }) : svg('path', { d: 'M9 29 V15 H13 V10 H17 V15 H21 V29 Z M12 18 H14 M16 18 H18 M12 22 H14 M16 22 H18', class: 'env-stamp-tower' }),
    value,
  );
  const mark = svg('svg', { viewBox: '0 0 44 26', class: 'env-postmark' });
  mark.append(svg('circle', { cx: 13, cy: 13, r: 10 }), svg('path', { d: 'M22 7 C27 4 31 10 36 7 S43 5 44 6 M22 13 C27 10 31 16 36 13 S43 11 44 12 M22 19 C27 16 31 22 36 19 S43 17 44 18' }));
  stamp.append(art, mark);
  return stamp;
}

// Wax seal on the flap's point
function seal(festive, mark = 'A') {
  const wax = svg('svg', { viewBox: '0 0 40 40', class: 'env-seal', 'aria-hidden': 'true' });
  wax.append(svg('path', { d: 'M20 2 C27 3 30 1 34 6 C39 11 37 15 38 20 C39 27 36 30 33 34 C28 39 24 37 20 38 C13 39 10 37 6 33 C1 28 3 24 2 20 C1 13 4 10 7 6 C11 2 15 3 20 2 Z', class: 'env-seal-wax' }));
  wax.append(svg('circle', { cx: 20, cy: 20, r: 12, class: 'env-seal-ring' }));
  if (festive) {
    wax.append(svg('path', { d: snowflakePath(20, 20, SEAL_FLAKE), class: 'env-seal-flake' }));
    return wax;
  }
  const letter = svg('text', { x: 20, y: 25.5, class: 'env-seal-mark' });
  letter.textContent = mark;
  wax.append(letter);
  return wax;
}

// The sealed, stamped rewards envelope; the back holds the lining and flap, the front the side flaps, pocket and label
// festive: icy paper, a snowflake seal and what brought it; person: a resident is inside
// permit: a Permit Delivery in kraft paper, and what brought it
export function makeEnvelope({ waiting = false, festive = null, permit = null, person = false } = {}) {
  const sealed = permit !== null; // a Permit Delivery
  const button = node('button', `reward-envelope${festive ? ' is-festive' : sealed ? ' is-permit' : ''}`);
  const name = festive ? COPY.festiveEnvelope : sealed ? COPY.deliveryCard : COPY.rewardsEnvelope;
  const line = festive || permit || (waiting ? COPY.applicationWaiting : '');
  button.type = 'button';
  const back = node('span', 'env-back');
  const flap = node('span', 'env-flap');
  flap.append(seal(!!festive, sealed ? 'P' : 'A'));
  back.append(node('span', 'env-inside'), flap);
  const front = node('span', 'env-front');
  const label = node('span', 'env-label');
  label.append(node('strong', 'env-title', name), node('span', 'env-note', line));
  front.append(node('span', 'env-sides'), node('span', 'env-pocket'), label, postage(person));
  button.append(back, front);
  button.setAttribute('aria-label', line ? `${name}, ${line}` : name);
  return button;
}

// Waiting note on an envelope already made
export function setWaiting(button, waiting) {
  button.querySelector('.env-note').textContent = waiting ? COPY.applicationWaiting : '';
  button.setAttribute('aria-label', waiting ? `${COPY.rewardsEnvelope}, ${COPY.applicationWaiting}` : COPY.rewardsEnvelope);
}

// One step at the reward clock's speed
function run(element, frames, ms, easing) {
  const animation = element.animate(frames, { duration: ms, easing, fill: 'forwards' });
  animation.playbackRate = motion.rate;
  return animation.finished.catch(() => {});
}

// The envelope flies to the middle at the form's width; resolves with the flying copy
export async function swoopEnvelope(from) {
  const rect = from.getBoundingClientRect();
  const flying = from.cloneNode(true);
  flying.classList.add('is-flying');
  flying.removeAttribute('id');
  flying.setAttribute('aria-hidden', 'true');
  Object.assign(flying.style, { position: 'fixed', left: '0px', top: '0px', width: `${rect.width}px`, height: `${rect.height}px`, margin: '0', transformOrigin: '0 0' });
  document.body.append(flying);
  const width = Math.min(FORM_WIDTH, window.innerWidth * FORM_VIEW_SHARE);
  const scale = width / Math.max(1, rect.width);
  const height = rect.height * scale;
  const target = { left: (window.innerWidth - width) / 2, top: Math.max(12, (window.innerHeight - height) / 2) };
  const start = `translate(${rect.left}px, ${rect.top}px) scale(1)`;
  const end = `translate(${target.left}px, ${target.top}px) scale(${scale})`;
  await run(flying, [{ transform: start }, { transform: end }], SWOOP_MS, EASE_FLY);
  flying.style.transform = end;
  return { flying, box: { left: target.left, top: target.top, width, height } };
}

// Inside the pop-up: the flap lifts, the form slides out, the envelope falls away
// page: the pop-up page; sheet: the form's sheet; flying and box from swoopEnvelope
export async function openEnvelope({ flying, box }, page, sheet) {
  const front = flying.cloneNode(true);
  front.classList.add('is-front');
  flying.classList.add('is-back');
  page.classList.add('is-intro');
  sheet.style.visibility = 'hidden';
  page.append(flying, front);
  flying.classList.add('is-open');
  front.classList.add('is-open');
  await pause(FLAP_MS);
  const rest = sheet.getBoundingClientRect();
  const fromTop = box.top + box.height * SLIDE_FROM_SHARE;
  const bottom = box.top + box.height;
  const lift = fromTop - rest.top;
  const hidden = (top) => `inset(0 0 ${Math.max(0, rest.height - (bottom - top))}px 0)`;
  sheet.style.visibility = '';
  await run(sheet, [{ transform: `translateY(${lift}px)`, clipPath: hidden(fromTop) }, { transform: 'translateY(0)', clipPath: hidden(rest.top) }], SLIDE_MS, EASE_FLY);
  const fall = [{ transform: flying.style.transform }, { transform: `${flying.style.transform} translateY(${window.innerHeight * 1.2}px) rotate(${DROP_TURN_DEG}deg)` }];
  page.classList.remove('is-intro');
  await Promise.all([
    run(flying, fall, DROP_MS, EASE_FALL),
    run(front, fall, DROP_MS, EASE_FALL),
    run(sheet, [{ clipPath: hidden(rest.top) }, { clipPath: 'inset(0 0 0 0)' }], DROP_MS, EASE_FALL),
  ]);
  for (const animation of sheet.getAnimations()) animation.cancel();
  flying.remove();
  front.remove();
}
