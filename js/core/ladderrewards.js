import { LADDER_SEED_CHANCE, LADDER_SEED_TIERS, WINTER_CROP_ROWS } from '../config.js';
import { makeRng, mixSeed } from './rng.js';
import { rollRewards, offerMultiplier } from './rewards.js';
import { snowflakesFor } from './ladder.js';

// Ladder rung rewards (Frost Line, Run E2): the Daily's rolls, a winter seed roll and snowflakes, all from one stored seed
const SEED_SALT = 0x5eed1e; // keeps the seed roll apart from the Daily's rolls
export const LADDER_KEY = 'ladder:'; // reward key prefix, beside Daily dates in the reward tables

// The reward key of a rung: ladder:<event>:<rung>
export const ladderKey = (event, rung) => `${LADDER_KEY}${event}:${rung}`;
export const isLadderKey = (key) => typeof key === 'string' && key.startsWith(LADDER_KEY);

// A winter seed packet: chance by par like a Delivery, then a tier by its odds and a crop in it
export function seedRoll(seed, percent) {
  const rng = makeRng(mixSeed(seed >>> 0, SEED_SALT));
  const chance = Math.min(1, LADDER_SEED_CHANCE * offerMultiplier(percent));
  const roll = rng.next();
  if (roll >= chance) return { chance, roll, won: false };
  const tier = Number(rng.weighted(Object.entries(LADDER_SEED_TIERS).map(([level, odds]) => [level, odds])));
  const crop = rng.pick(WINTER_CROP_ROWS.filter((row) => row[1] === tier).map((row) => row[0]));
  return { chance, roll, won: true, tier, crop };
}

// Every roll of a finished rung: residents and the Permit Delivery as in the Daily, then the seed and snowflakes
export function ladderRolls({ residents, happiness, percent, seed, luck = null }) {
  return { ...rollRewards({ residents, happiness, percent, seed, luck }), seedPacket: seedRoll(seed, percent), flakes: snowflakesFor(percent) };
}
