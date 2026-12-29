import { COPY } from './copy.js';
import { node, fill } from './svgkit.js';
import { snowfall } from './festivearrival.js';

// Opening a gift: a dark snowy backdrop with the sender's name, under the move-in or the Permit Delivery reveal
export const GIFT_DARK_MS = 700; // fade to the dark backdrop
const GIFT_LIFT_MS = 450; // fade back to the screen
const GIFT_SNOW_SEED = 0x91f7; // same gentle snow for every gift

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
export const giftOpening = () => document.body.classList.contains('has-gift');

// ready settles once the screen is dark; close fades it away
export function openGiftScene({ from, reducedMotion = false }) {
  const page = node('div', 'gift-scene');
  page.style.setProperty('--dark', `${GIFT_DARK_MS}ms`);
  page.style.setProperty('--lift', `${GIFT_LIFT_MS}ms`);
  if (!reducedMotion) page.append(snowfall(GIFT_SNOW_SEED));
  const words = node('p', 'gift-scene-from', fill(COPY.giftSceneFrom, { name: from }));
  words.setAttribute('role', 'status');
  // Keys wait with the screen
  const hold = (event) => event.stopPropagation();
  window.addEventListener('keydown', hold, true);
  document.body.append(page, words);
  document.body.classList.add('has-gift');
  let open = true;
  return {
    ready: pause(reducedMotion ? 0 : GIFT_DARK_MS),
    close() {
      if (!open) return;
      open = false;
      window.removeEventListener('keydown', hold, true);
      document.body.classList.remove('has-gift');
      words.remove();
      page.classList.add('is-lifting');
      setTimeout(() => page.remove(), reducedMotion ? 0 : GIFT_LIFT_MS);
    },
  };
}

// Opens a gift and plays what it held; settles to open()'s answer once the scene is over
// showResident(data) and showDelivery(data) settle when done; shown: the Delivery's reveal played
export async function playGift({ gift, open, showResident, showDelivery, reducedMotion = false }) {
  const scene = openGiftScene({ from: gift.from || gift.fromId, reducedMotion });
  try {
    const [result] = await Promise.all([Promise.resolve(open(gift)).catch(() => ({ ok: false, error: 'offline' })), scene.ready]);
    if (!result || !result.ok) return result;
    // The gift is already kept: a scene that fails never reads as a failed gift
    const shown = await Promise.resolve(result.data.result.resident ? showResident(result.data) : showDelivery(result.data)).catch((error) => {
      console.error('Gift scene failed', error);
      return false;
    });
    return { ...result, shown: shown === true };
  } finally {
    scene.close();
  }
}
