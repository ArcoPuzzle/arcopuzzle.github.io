import { rollPromo } from '../core/promo.js';
import { residentRecord } from '../core/roster.js';

// Promotional codes in the browser (Run FL3): the Worker decides everything; the test page gives a sample and saves nothing
const TEST_REWARDS = ['festive-module', 'festive-resident', 'skin:frostline']; // the test page's sample
const TEST_SEED = 0x26f1; // the sample's roll

export function createPromo({ api, test = false }) {
  const redeem = async (code) => {
    if (!test) return api.redeemCode(code);
    const { piece, resident, skin } = rollPromo(TEST_REWARDS, TEST_SEED);
    return { ok: true, test: true, data: { code: '', piece: { id: 0, quirk: null, ...piece }, resident: { id: 0, rarity: resident.rarity, record: { ...residentRecord(resident, null), rarity: resident.rarity } }, skin } };
  };
  return { redeem, needsSignIn: () => !test && !api.user(), test };
}
