import { COPY } from './copy.js';
import { node, fill } from './svgkit.js';
import { snowflakeIcon } from './snowflake.js';
import { openPaperPop } from './paperpop.js';
import { openEnvelope } from './envelope.js';
import { burst } from './revealview.js';
import { makeRng } from '../core/rng.js';
import { stampTilt } from '../core/reveal.js';

// Festive Delivery moments: falling snow and the cookies' resident coming out of the envelope
const SNOW_COUNT = 34; // flakes in the air
const SNOW_PX = [8, 20]; // flake size range
const SNOW_FALL_MS = [7000, 13000]; // fall time range
const SNOW_DRIFT_VW = 7; // sideways drift either way
const OPENED_KEY = 'arco.festiveOpened'; // residents whose envelopes were opened on this device
const OPENED_KEPT = 40; // newest residents kept

let openedHere = new Set(); // this visit's, when storage is off

// Owned resident ids, never shared by two accounts; dates stored before 0.5.24 are dropped
function openedResidents() {
  try {
    const stored = JSON.parse(localStorage.getItem(OPENED_KEY) || '[]');
    return new Set([...(Array.isArray(stored) ? stored.filter(Number.isInteger) : []), ...openedHere]);
  } catch {
    return openedHere;
  }
}

function markOpened(resident) {
  openedHere = new Set([...openedHere, resident]);
  try {
    localStorage.setItem(OPENED_KEY, JSON.stringify([...openedResidents()].slice(-OPENED_KEPT)));
  } catch {
    // storage off: kept for this visit
  }
}

// An unopened festive envelope of a reward; a Delivery knows from the server, a resident from this device
export function festiveWaiting(reward) {
  const own = reward && reward.festive;
  if (!own || own.opened || own.held) return false;
  return own.delivery !== undefined || reward.test || !openedResidents().has(own.resident);
}

export function markFestiveOpened(reward) {
  if (!reward.festive) return;
  reward.festive = { ...reward.festive, opened: true };
  if (!reward.test && reward.festive.resident !== undefined) markOpened(reward.festive.resident);
}

// Light snow over a reveal
export function snowfall(seed) {
  const layer = node('div', 'festive-snow');
  layer.setAttribute('aria-hidden', 'true');
  const rng = makeRng(seed >>> 0);
  for (let index = 0; index < SNOW_COUNT; index++) {
    const flake = node('span', 'festive-flake');
    const ms = rng.range(...SNOW_FALL_MS);
    flake.style.setProperty('--x', `${rng.range(0, 100).toFixed(1)}vw`);
    flake.style.setProperty('--drift', `${rng.range(-SNOW_DRIFT_VW, SNOW_DRIFT_VW).toFixed(1)}vw`);
    flake.style.setProperty('--fall', `${Math.round(ms)}ms`);
    // A negative delay: snow is already in the air
    flake.style.setProperty('--delay', `${-Math.round(rng.next() * ms)}ms`);
    flake.append(snowflakeIcon(Math.round(rng.range(...SNOW_PX))));
    layer.append(flake);
  }
  return layer;
}

// The festive resident out of the envelope: portrait, name, rarity stamp, confetti and snow
// record: {name, rarity, festive, looks}; envelope: the flying copy from swoopEnvelope, or null
export function openArrival({ record, portrait, envelope = null, reducedMotion = false, onCollection, onClose }) {
  let after = onClose;
  const pop = openPaperPop({ className: 'arrival-sheet', kicker: COPY.festiveEnvelope, onClose: () => after && after() });
  const image = node('img', 'arrival-portrait');
  image.alt = '';
  image.src = portrait;
  const stamp = node('span', 'arrival-stamp', COPY.rarityNames[record.rarity] || record.rarity);
  stamp.dataset.rarity = record.rarity;
  stamp.style.setProperty('--tilt', `${stampTilt(record.looks)}deg`);
  const see = node('button', 'primary', COPY.revealCollection);
  see.type = 'button';
  see.addEventListener('click', () => {
    after = onCollection;
    pop.close();
  });
  pop.body.append(image, node('h2', 'arrival-name', record.name), stamp, node('p', 'arrival-line', fill(COPY.festiveArrival, { name: record.name })), see);
  // The stamp's and confetti's colour
  pop.page.dataset.tier = record.rarity;
  const land = () => {
    if (!pop.isOpen()) return;
    if (!reducedMotion) pop.page.append(burst(record.rarity, record.looks));
    see.focus();
  };
  if (!reducedMotion) pop.page.append(snowfall(record.looks));
  if (envelope) openEnvelope(envelope, pop.page, pop.sheet).then(land);
  else land();
  return pop;
}
