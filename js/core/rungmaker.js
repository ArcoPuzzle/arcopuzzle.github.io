import { LADDER, LADDER_ROW, LADDER_FESTIVE_SHARE, RUNG_RESIDENTS, WEATHER_CARDS, WEATHER_RULES, WEATHER_TRAY, FESTIVE_RESIDENTS, FROST_LINE } from '../config.js';
import { generatePuzzle, parUnder, scorePuzzleLayout } from './puzzle.js';
import { normalizeVariant } from './catalog.js';
import { variantKey } from './grid.js';
import { overCaps, puzzleParts } from './puzzlecaps.js';
import { makeRng, hashString, mixSeed } from './rng.js';
import { festiveVariant } from './festive.js';
import { festiveFrom } from './festiveresidents.js';
import { impossiblePairs } from './wantpairs.js';
import { weatherTrait } from './weather.js';
import { rungId, RUNG_FORMAT, withoutWeather, softPar } from './ladder.js';

// Ladder rung puzzles (Frost Line, Run E2): a generated puzzle, festive residents, a weather card and par under its rule
const FESTIVE_SALT = 0xf3e5; // festive picks per rung
const MARK_SALT = 0x3a7c; // weather marks per rung
const LOOK_SALT = 'rung-look'; // festive tray piece looks
const SIZE_SALT = 0x51ce; // resident count per rung
const RUNG_REROLLS = 24; // seeds tried per rung before giving up
const RUNG_LEAST_RESIDENTS = Math.min(...RUNG_RESIDENTS.map(([size]) => size)); // smallest rung a failed size steps down to

// Card needs: a piece the rule acts on must be in the puzzle
const CARD_NEEDS = {
  lightsnow: ['well', 'raincatcher'],
  snowstorm: ['solar'],
  longnight: ['solar'],
  thaw: ['raincatcher'],
};

// The card a rung index plays under, spread evenly over the pool
export const cardOf = (index) => WEATHER_CARDS[index % WEATHER_CARDS.length];

// Rung count for the event: one per live day plus the spares
export function rungCount(event = FROST_LINE) {
  const days = Math.round((Date.parse(`${event.end}T12:00:00Z`) - Date.parse(`${event.start}T12:00:00Z`)) / 86400000) + 1;
  return days + LADDER.spare;
}

// Categories open to a rarity; kinds of one (Santa, the Humbug) never come from a rung
const categoriesFor = (rarity) => Object.keys(FESTIVE_RESIDENTS).filter((id) => !FESTIVE_RESIDENTS[id].unique && FESTIVE_RESIDENTS[id].rarities.includes(rarity || 'common'));

// Residents on a rung, 4 to 8, fixed by the rung id across rerolls
export const rungResidents = (id) => makeRng(mixSeed(hashString(`${LADDER.salt}-${id}`), SIZE_SALT)).weighted(RUNG_RESIDENTS);

// Some residents made festive, at least one; named Exotics stay as they are
export function festiveResidents(residents, seed) {
  const rng = makeRng(mixSeed(hashString(seed), FESTIVE_SALT));
  const open = residents.filter((resident) => !resident.exotic && categoriesFor(resident.rarity).length > 0);
  const wanted = Math.max(1, Math.round(residents.length * (LADDER_FESTIVE_SHARE[0] + rng.next() * (LADDER_FESTIVE_SHARE[1] - LADDER_FESTIVE_SHARE[0]))));
  const chosen = new Set(rng.shuffle(open.map((resident) => resident.id)).slice(0, wanted));
  return residents.map((resident) => {
    if (!chosen.has(resident.id)) return resident;
    const made = festiveFrom(resident, rng.pick(categoriesFor(resident.rarity)));
    return impossiblePairs(made).length > 0 ? resident : made;
  });
}

const hasTrait = (resident, kind, id) => (kind === 'want' ? resident.wants : resident.hates).some((trait) => trait.id === id);
// Weather traits carry wx, so signing leaves them behind
const withTrait = (resident, kind, trait) => ({ ...resident, [kind === 'want' ? 'wants' : 'hates']: [...(kind === 'want' ? resident.wants : resident.hates), { ...trait, wx: true }] });

// Marks for a share of the residents (Light snow, Long night), and the card's trait for all (Blizzard, Thaw)
export function weatherResidents(residents, card, seed) {
  const rule = WEATHER_RULES[card];
  let out = residents;
  if (rule.mark) {
    const rng = makeRng(mixSeed(hashString(seed), MARK_SALT));
    const clash = rule.mark === 'warm' ? 'warm' : 'dark';
    const open = residents.filter((resident) => !hasTrait(resident, 'want', rule.mark) && !hasTrait(resident, 'hate', clash));
    const marked = new Set(rng.shuffle(open.map((resident) => resident.id)).slice(0, Math.max(1, Math.round(residents.length * rule.markShare))));
    out = out.map((resident) => (marked.has(resident.id) ? withTrait(resident, 'want', { id: rule.mark }) : resident));
  }
  const all = weatherTrait(card);
  if (all) out = out.map((resident) => {
    const made = withTrait(resident, all.kind, all.trait);
    // A floor want or hate the card's line rules out keeps the resident clear of it
    return impossiblePairs(made).length > 0 || floorClash(made, card) ? resident : made;
  });
  return out;
}

// A low want under the flood line or a heights hate over it can never be met with the card's trait
function floorClash(resident, card) {
  const rule = WEATHER_RULES[card];
  if (card === 'thaw') return resident.wants.some((want) => want.id === 'low' && want.floor <= rule.floor) || resident.hates.some((hate) => hate.id === 'heights' && hate.floor <= rule.floor);
  return false;
}

// Festive pieces the residents' own traits ask for: a heat source for warmth, a cocoa stand for cocoa
const TRAIT_PIECES = [['warm', 'hearth'], ['cocoa', 'cocoastand']];
export function trayPieces(card, residents) {
  const list = [...(WEATHER_TRAY[card] || [])];
  for (const [want, fv] of TRAIT_PIECES) if (!list.includes(fv) && residents.some((resident) => hasTrait(resident, 'want', want))) list.push(fv);
  return list;
}

// The card's festive tray pieces and the ones traits ask for, kept under the caps
export function weatherTray(puzzle, card) {
  const tray = puzzle.tray.map((entry) => ({ ...entry }));
  for (const [index, fv] of trayPieces(card, puzzle.residents).entries()) {
    const variant = normalizeVariant(festiveVariant(fv, hashString(`${LOOK_SALT}:${puzzle.seed}:${index}`)));
    if (overCaps([...puzzleParts({ ...puzzle, tray }), variant], puzzle.residents.length).length > 0) continue;
    const key = variantKey(variant);
    const same = tray.find((entry) => entry.key === key);
    if (same) same.count += 1;
    else tray.push({ key, variant, count: 1 });
  }
  return tray;
}

// The rung with no card and no weather traits
export const withoutCard = ({ weather, ...rest }) => ({ ...rest, residents: rest.residents.map(withoutWeather) });

// Points of a layout under the card and without it
export const cardBite = (given, layout) => {
  const puzzle = { ...given, parSearch: true };
  return { under: scorePuzzleLayout(puzzle, layout).score.points, plain: scorePuzzleLayout(withoutCard(puzzle), layout).score.points };
};

// True when the card's rule acts on something the puzzle holds
export const cardMatters = (puzzle, card) => !CARD_NEEDS[card] || puzzleParts(puzzle).some((part) => CARD_NEEDS[card].includes(part.family));

// One rung: the generated puzzle under its card, par searched again; throws when no seed passes
export function makeRung(index, { onTry = null, residents: size = rungResidents(rungId(index)) } = {}) {
  const id = rungId(index);
  const card = cardOf(index);
  const tried = [];
  for (let reroll = 0; reroll < RUNG_REROLLS; reroll++) {
    if (onTry && reroll > 0) onTry(reroll);
    const seed = `${LADDER.salt}-${id}${reroll === 0 ? '' : `#${reroll}`}`;
    let base;
    try {
      base = generatePuzzle(seed, { id: `${LADDER.event}-${id}`, row: { ...LADDER_ROW, residents: size, ...(CARD_NEEDS[card] ? { needs: CARD_NEEDS[card] } : {}) } });
    } catch {
      tried.push({ seed, problems: ['generator'] });
      continue;
    }
    if (!cardMatters(base, card)) {
      tried.push({ seed, problems: ['card-has-nothing'] });
      continue;
    }
    const residents = weatherResidents(festiveResidents(base.residents, seed), card, seed);
    const puzzle = { ...base, residents, weather: card, effects: { arcology: false }, ladder: { event: LADDER.event, rung: id, format: RUNG_FORMAT } };
    puzzle.tray = weatherTray(puzzle, card);
    // The card must change what the best layout without it scores
    const bite = cardBite(puzzle, base.par.layout);
    if (bite.under === bite.plain) {
      tried.push({ seed, problems: ['card-changes-nothing'] });
      continue;
    }
    const restated = parUnder(puzzle, base.par.layout, LADDER_ROW.shareRow);
    if (restated.problems) {
      tried.push({ seed, problems: restated.problems });
      continue;
    }
    return { ...puzzle, par: softPar(restated.par), start: restated.start, plain: { layout: base.par.layout, points: bite.plain }, rerolls: base.rerolls + reroll };
  }
  // No seed builds this size: one resident fewer, as special rungs do
  if (size > RUNG_LEAST_RESIDENTS) return makeRung(index, { onTry, residents: size - 1 });
  throw new Error(`no rung ${id}: ${JSON.stringify(tried)}`);
}
