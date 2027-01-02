import { HOLIDAY_SPIRIT, LADDER_SEED_CHANCE, LADDER_SEED_TIERS, WINTER_CROP_ROWS, OFFER_BASE, SPECIAL_SIGN, FESTIVE_MODULES, FROST_SPECIALS, DEFAULT_RESIDENT_RARITY } from '../config.js';
import { makeRng, mixSeed } from './rng.js';
import { rollRewards, offerMultiplier, rewardView } from './rewards.js';
import { snowflakesFor } from './ladder.js';
import { frostRolls, rollingTreat } from './festivedaily.js';
import { rollVisit } from './santavisit.js';

// Ladder rung rewards (Frost Line, Run E2): the Daily's rolls, a winter seed roll and snowflakes, all from one stored seed
const SEED_SALT = 0x5eed1e; // keeps the seed roll apart from the Daily's rolls
const SPECIAL_SALT = 0x5bec1a; // keeps the special module rolls apart (Run E3)
const PIECE_SEED_MAX = 0x7fffffff; // largest look seed of a granted piece
export const SPECIAL_CHOICE = 'special:'; // choice id prefix of a special module on the form
const SAMPLE_SEED = 0x7e57; // the test page's sample rewards
const SAMPLE_HOURS = 24; // a sample form stays open this long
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

export const specialChoice = (fv) => `${SPECIAL_CHOICE}${fv}`;
export const isSpecialChoice = (choice) => typeof choice === 'string' && choice.startsWith(SPECIAL_CHOICE);
// A special module's signing is kept under its own key, beside the rung's one signing
export const specialPickKey = (key, choice) => `${key}:${choice}`;

// Special modules in a finished rung (Run E3): each applies like a resident, its level in place of happiness, on its own stream
// specials: [{id, fv, level}] from the rung's own scoring; the starter kit is a companion piece or a seed from its Full needs
// spirit: Holiday spirit, added after the multiplier as for residents
export function specialRolls(specials, percent, seed, luck = null, spirit = 0) {
  const rng = makeRng(mixSeed(seed >>> 0, SPECIAL_SALT));
  const multiplier = offerMultiplier(percent);
  const extra = luck ? luck.offer || 0 : 0;
  return specials.map((special) => {
    const rarity = FESTIVE_MODULES[special.fv].rarity;
    const base = OFFER_BASE[rarity] ?? OFFER_BASE[DEFAULT_RESIDENT_RARITY];
    const bonus = SPECIAL_SIGN[special.level] || 0;
    const chance = Math.min(1, (base + bonus + extra) * multiplier + spirit);
    const roll = rng.next();
    const kit = FROST_SPECIALS[special.fv].kit;
    const pieceSeed = rng.int(1, PIECE_SEED_MAX);
    const kitSeed = rng.int(1, PIECE_SEED_MAX);
    return {
      id: specialChoice(special.fv), fv: special.fv, module: special.id, level: special.level, rarity, base, bonus, ...(extra > 0 ? { luck: extra } : {}), multiplier, ...(spirit > 0 ? { spirit } : {}), chance, roll, offered: roll < chance, seed: pieceSeed,
      kit: kit.fv ? { fv: kit.fv, rarity: FESTIVE_MODULES[kit.fv].rarity, seed: kitSeed } : { crop: kit.seed },
    };
  });
}

// Every roll of a finished rung: residents and the Permit Delivery as in the Daily, then the seed and snowflakes
// Visitors (Santa on a Special build rung) never apply; special modules apply after the residents (Run E3)
// flakes: worked out by the caller (rungFlakes); rung: its place on the account's Ladder; visit: who may come and the chance (visitChance), or null
export function ladderRolls({ residents, happiness, percent, seed, luck = null, specials = [], flakes = snowflakesFor(percent), rung = null, visit = null }) {
  const base = rollRewards({ residents: residents.filter((resident) => !resident.visit), happiness, percent, seed, luck, spirit: HOLIDAY_SPIRIT, deliverySpirit: HOLIDAY_SPIRIT });
  const own = specials.length > 0 ? specialRolls(specials, percent, seed, luck, HOLIDAY_SPIRIT) : [];
  return { ...base, ...(rung ? { rung } : {}), ...(visit ? { visit: rollVisit(visit, seed) } : {}), seedPacket: seedRoll(seed, percent), flakes, ...(own.length > 0 ? { specials: own, choices: [...base.choices, ...own.filter((row) => row.offered).map((row) => row.id)] } : {}) };
}

// Test page sample rewards (Run FL1): one resident approved, a Delivery and a seed packet, saved nowhere
// rung: the rung's place on the Ladder, or null on a Daily; holiday: Holiday spirit is on, always so on a rung; visit: its visitor, who always comes here; treat: the milk or cookies placed, whose roll stays on the page; specials: placed special modules, always approved here
export function sampleRewards({ residents, happiness = {}, percent = 100, date, now = Date.now(), rung = null, treat = null, supplied = true, visit = null, holiday = !!rung, specials = [] }) {
  const rolls = rollRewards({ residents: residents.filter((resident) => !resident.visit), happiness, percent, seed: SAMPLE_SEED, ...(holiday ? { spirit: HOLIDAY_SPIRIT, deliverySpirit: HOLIDAY_SPIRIT } : {}) });
  if (rung) rolls.rung = rung;
  if (visit) rolls.visit = { ...rollVisit(visit, SAMPLE_SEED), won: true };
  rolls.residents = rolls.residents.map((row, index) => ({ ...row, offered: index === 0 }));
  rolls.delivery = { ...rolls.delivery, won: true };
  rolls.choices = rolls.residents.filter((row) => row.offered).map((row) => row.id);
  if (specials.length > 0) {
    rolls.specials = specialRolls(specials, percent, SAMPLE_SEED, null, holiday ? HOLIDAY_SPIRIT : 0).map((row) => ({ ...row, offered: true }));
    rolls.choices.push(...rolls.specials.map((row) => row.id));
  }
  const packet = seedRoll(SAMPLE_SEED, percent);
  const rolling = rollingTreat(treat, date, supplied);
  if (treat && !rolling) rolls.dry = treat;
  const frost = rolling ? frostRolls(rolling, SAMPLE_SEED) : null;
  if (frost) rolls.frost = frost;
  const festive = frost ? (frost.delivery ? { delivery: 0, piece: { ...frost.delivery, id: 0 } } : { resident: 0, record: frost.resident }) : null;
  return { ...rewardView(rolls, { date, expires: now + SAMPLE_HOURS * 3600e3, now, frost: festive, ...(rung ? { at: now } : {}), visit: visit ? { fresh: true } : null }), test: true, seedPacket: packet.won ? packet.crop : WINTER_CROP_ROWS[0][0] };
}
