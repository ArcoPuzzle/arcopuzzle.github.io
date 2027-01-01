import { rollPromo, normalizeCode } from '../core/promo.js';
import { NEW_YEAR } from '../config.js';
import { NEW_BADGES } from './copy.js';
import { residentRecord } from '../core/roster.js';

// Promotional codes in the browser (Run FL3): the Worker decides everything; the test page gives a sample and saves nothing
const TEST_REWARDS = ['festive-module', 'festive-resident', 'skin:frostline']; // the test page's sample
const NEW_YEAR_REWARDS = [`badge:${NEW_YEAR.badge}`, 'newyear-stall', ...NEW_YEAR.skins.map((skin) => `skin:${skin}`), 'newyear-resident']; // the New Year code's sample, by its own text
const TEST_SEED = 0x26f1; // the sample's roll

export function createPromo({ api, test = false }) {
  const redeem = async (code) => {
    if (!test) return api.redeemCode(code);
    const { piece, resident, skins, badge } = rollPromo(normalizeCode(code) === NEW_YEAR.code ? NEW_YEAR_REWARDS : TEST_REWARDS, TEST_SEED);
    const shown = NEW_BADGES.find((entry) => entry.id === badge);
    return { ok: true, test: true, data: { code: '', ...(piece ? { piece: { id: 0, quirk: null, ...piece } } : {}), ...(shown ? { badge: { ...shown, granted: Date.now() } } : {}), resident: { id: 0, rarity: resident.rarity, record: { ...residentRecord(resident, null), rarity: resident.rarity } }, skins } };
  };
  return { redeem, needsSignIn: () => !test && !api.user(), test };
}
