import { figurePortrait } from '../core/figuremesh.js';

const PIXEL_SCALE = 2; // canvas pixels per CSS pixel
const FULL_PX = [140, 186]; // tall portrait, CSS pixels
const CARD_PX = 96; // square card portrait, CSS pixels
const fullCache = new Map();
const cardCache = new Map();

// RGBA pixels to a PNG data URL
function toUrl(pixels, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
  return canvas.toDataURL('image/png');
}

function rendered(cache, looks, figure, width, height, frame) {
  if (!cache.has(looks)) cache.set(looks, toUrl(figurePortrait(figure, { width, height, frame }), width, height));
  return cache.get(looks);
}

let artist = null; // portrait worker, set by the page
const drawing = new Map(); // portraits on their way, by size and figure key
const urgentQueue = []; // form portraits not yet sent, drawn first
const queue = []; // card portraits not yet sent; the worker gets one at a time
let busy = false;
// Cards asked for together are one batch; the newest batch is what is on screen
let batch = 0;
let batchOpen = false;
function batchNow() {
  if (!batchOpen) {
    batchOpen = true;
    batch++;
    setTimeout(() => { batchOpen = false; });
  }
  return batch;
}
// The first card of the newest batch
function nextCard() {
  let at = 0;
  for (let index = 1; index < queue.length; index++) if (queue[index].batch > queue[at].batch) at = index;
  return queue.splice(at, 1)[0];
}
export const setPortraitWorker = (worker) => { artist = worker; };

async function drawNext() {
  const next = busy ? null : urgentQueue.shift() || nextCard();
  if (!next) return;
  busy = true;
  const { payload, resolve, reject } = next;
  await artist.call(payload).then(resolve, reject);
  busy = false;
  drawNext();
}
// urgent: ahead of the cards already waiting
const drawn = (payload, urgent, job) => new Promise((resolve, reject) => {
  (urgent ? urgentQueue : queue).push({ payload, resolve, reject, job, batch: batchNow() });
  drawNext();
});

// A portrait drawn off the main thread: at once when cached, else a promise; without a worker it is drawn here
function soon(cache, name, key, resident, figure, width, height) {
  if (cache.has(key)) return cache.get(key);
  if (!artist) return rendered(cache, key, figure(), width, height, 'card');
  const record = Object.fromEntries(['looks', 'rarity', 'exotic', 'event', 'festive'].map((field) => [field, resident[field]]));
  const job = `${name}|${key}`;
  if (!drawing.has(job)) {
    drawing.set(job, drawn({ record, width, height, frame: 'card' }, name === 'full', job).then((pixels) => {
      if (!cache.has(key)) cache.set(key, toUrl(pixels, width, height));
      return cache.get(key);
    }).catch(() => rendered(cache, key, figure(), width, height, 'card')).finally(() => drawing.delete(job)));
  } else {
    // Asked again, so it is on screen now
    const waiting = queue.find((entry) => entry.job === job);
    if (waiting) waiting.batch = batchNow();
  }
  return drawing.get(job);
}
export const portraitSoon = (key, record, figure) => soon(fullCache, 'full', key, record, figure, FULL_PX[0] * PIXEL_SCALE, FULL_PX[1] * PIXEL_SCALE);
export const cardPortraitSoon = (key, record, figure) => soon(cardCache, 'card', key, record, figure, CARD_PX * PIXEL_SCALE, CARD_PX * PIXEL_SCALE);

// Puts a picture, or the promise of one, into an image
export function showPicture(image, picture) {
  if (typeof picture === 'string') image.src = picture;
  else picture.then((source) => { image.src = source; });
}

export const accentCss = (color) => `#${color.toString(16).padStart(6, '0')}`;

// Tall portrait PNG, cached per figure key; the same head-and-shoulders framing as the card
export const portraitOf = (looks, figure) => rendered(fullCache, looks, figure, FULL_PX[0] * PIXEL_SCALE, FULL_PX[1] * PIXEL_SCALE, 'card');

// Square head-and-shoulders card portrait PNG, cached per figure key
export const cardPortraitOf = (looks, figure) => rendered(cardCache, looks, figure, CARD_PX * PIXEL_SCALE, CARD_PX * PIXEL_SCALE, 'card');
