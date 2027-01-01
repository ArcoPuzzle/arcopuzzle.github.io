import { CORE_SKINS, PROMO_BADGES, NEW_YEAR, STALL_SKINS, DELIVERY_RARITY_ODDS } from '../config.js';
import { FAMILIES } from './catalog.js';
import { rollRarity } from './rarity.js';
import { isStallSkin } from './events.js';
import { makeRng, mixSeed } from './rng.js';
import { rollFestiveModule } from './festive.js';
import { rollFestiveResident, rollReveller, UNIQUE_KINDS } from './festiveresidents.js';

// Promotional codes (Run FL3): code text, rewards and rolls, shared by the Worker, the browser and tools/codes.js
export const CODE_TEXT = /^[A-Z0-9-]{4,24}$/; // a stored code: capitals, digits and dashes
export const CODE_INPUT_MAX = 48; // longest typed code read, spaces included
export const SOURCE_PROMO = 'promo'; // source of a resident or piece a code gave
export const PROMO_RESIDENT_ID = 'promo'; // roll id of a code's resident
const SKIN_REWARD = /^skin:([a-z0-9]+)$/; // a skin reward names its skin, the Core's or a market stall's
const BADGE_REWARD = /^badge:([a-z0-9-]+)$/; // a badge reward names its badge
export const REWARD_HELP = 'festive-module, festive-resident, newyear-resident, newyear-stall, skin:frostline, skin:newyear27, skin:newyear and badge:new-year-27'; // for tools/codes.js
const LOOK_SEED_MAX = 0x7fffffff; // highest look seed, as in Deliveries
const MODULE_SALT = 0x4c1d95; // module roll stream
const RESIDENT_SALT = 0x7e3a11; // resident roll stream
const DATE_TEXT = /^\d{4}-\d{2}-\d{2}$/; // an Eastern date

export const isCoreSkin = (id) => typeof id === 'string' && Object.hasOwn(CORE_SKINS, id);
export const skinOfReward = (reward) => (SKIN_REWARD.exec(reward) || [])[1] || null;
export const badgeOfReward = (reward) => (BADGE_REWARD.exec(reward) || [])[1] || null;
const PIECE_REWARDS = ['festive-module', 'newyear-stall'];
const RESIDENT_REWARDS = ['festive-resident', 'newyear-resident'];
const PLAIN_REWARDS = [...PIECE_REWARDS, ...RESIDENT_REWARDS];
export const rewardOk = (reward) => PLAIN_REWARDS.includes(reward) || isCoreSkin(skinOfReward(reward)) || isStallSkin(skinOfReward(reward)) || PROMO_BADGES.includes(badgeOfReward(reward));
// A list a code can carry: known rewards, none twice, one module, one resident and one badge at most
export const rewardsOk = (list) => list.length > 0 && list.every(rewardOk) && new Set(list).size === list.length && [(reward) => PIECE_REWARDS.includes(reward), (reward) => RESIDENT_REWARDS.includes(reward), badgeOfReward].every((kind) => list.filter(kind).length <= 1);
export const dateOk = (text) => DATE_TEXT.test(text) && !Number.isNaN(Date.parse(`${text}T12:00:00Z`)) && new Date(`${text}T12:00:00Z`).toISOString().slice(0, 10) === text;
export const promoOrigin = (code) => `${SOURCE_PROMO}:${code}`;
export const isPromoOrigin = (origin) => typeof origin === 'string' && origin.startsWith(`${SOURCE_PROMO}:`);

// Typed text as a stored code: case and spaces never matter
export const normalizeCode = (typed) => String(typed ?? '').slice(0, CODE_INPUT_MAX).normalize('NFKC').replace(/\s+/g, '').toUpperCase();

// A stored reward list, or null when any part is unknown
export function rewardsOf(text) {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) && rewardsOk(list) ? list : null;
  } catch {
    return null;
  }
}

// Why a code can't be redeemed, or null; eventPhase(id): off, live, grace or ended today
export function codeProblem(row, { claimed = false, today, eventPhase = () => 'off' }) {
  if (!row) return 'code-wrong';
  if (claimed) return 'code-used';
  if (!row.active) return 'code-ended';
  if (row.starts && today < row.starts) return 'code-early';
  if (row.ends && today > row.ends) return 'code-ended';
  const phase = row.event ? eventPhase(row.event) : 'live';
  return phase === 'live' ? null : phase === 'off' ? 'code-early' : 'code-ended';
}

// A market stall in the New Year look, otherwise rolled like a Delivery's: size, rarity and look seed
function rollNewYearStall(rng) {
  const { family } = STALL_SKINS[NEW_YEAR.skin];
  return { family, fp: rng.pick(FAMILIES[family].footprints), rarity: rollRarity(rng, DELIVERY_RARITY_ODDS), seed: rng.int(1, LOOK_SEED_MAX), es: NEW_YEAR.skin };
}

// What a code gives: a Delivery's festive module odds, a Ladder resident roll without Santa or the Humbug
export function rollPromo(rewards, seed) {
  const given = {};
  for (const reward of rewards) {
    if (reward === 'festive-module') given.piece = rollFestiveModule(makeRng(mixSeed(seed >>> 0, MODULE_SALT)));
    else if (reward === 'newyear-stall') given.piece = rollNewYearStall(makeRng(mixSeed(seed >>> 0, MODULE_SALT)));
    else if (reward === 'festive-resident') given.resident = rollFestiveResident(mixSeed(seed >>> 0, RESIDENT_SALT) >>> 0, PROMO_RESIDENT_ID, { santaOwned: true, owned: UNIQUE_KINDS });
    else if (reward === 'newyear-resident') given.resident = rollReveller(mixSeed(seed >>> 0, RESIDENT_SALT) >>> 0, PROMO_RESIDENT_ID);
    else if (badgeOfReward(reward)) given.badge = badgeOfReward(reward);
    else given.skins = [...(given.skins || []), skinOfReward(reward)];
  }
  return given;
}
