import { LADDER, LADDER_ROW, FESTIVE_RESIDENTS, FROST_SPECIALS, SPECIAL_RUNG } from '../config.js';
import { generatePuzzle, parUnder, scorePuzzleLayout, validateLayout, plannedLines, facingSound, layoutModules } from './puzzle.js';
import { normalizeVariant, residentCapacity } from './catalog.js';
import { variantKey, plinthCells } from './grid.js';
import { makeRng, hashString, mixSeed } from './rng.js';
import { festiveVariant, SPECIAL_IDS } from './festive.js';
import { festiveFrom } from './festiveresidents.js';
import { rollResident } from './residents.js';
import { impossiblePairs } from './wantpairs.js';
import { festiveResidents, rungCount, rungResidents } from './rungmaker.js';
import { rungId, RUNG_FORMAT, softPar } from './ladder.js';
import { voxelGap } from './snow.js';

// Special build rungs (Frost Line, Run E3): a rung built around one special module, its companions and the residents that run it
export const SPECIAL_CARD = 'special'; // the weather card of a special build rung
const ROLE_SALT = 0x5bec; // role residents per rung
const PLACE_SALT = 0x91ac; // placement tries per rung
const SPECIAL_MIN_OWN = 3; // generated residents on a special rung, at least
const ROLE_TRIES = 12; // seeds tried for a role resident with no impossible pair
const LEVEL_RANK = { placed: 0, running: 1, full: 2 }; // better levels first when seeding par

// The special a rung index builds around, after the weather rungs, or null
export const specialOfRung = (index) => (index >= rungCount() && index < rungCount() + SPECIAL_IDS.length ? SPECIAL_IDS[index - rungCount()] : null);
export const specialRungCount = () => SPECIAL_IDS.length;

// Festive pieces a special's needs name: the companions, a snow fence for snow, a hearth for warmth, string lights for a light
export function specialPieces(fv) {
  const rule = FROST_SPECIALS[fv];
  const named = [...rule.running, ...rule.full].flatMap((need) => (need.id === 'near' ? [need.fv] : need.id === 'snow' ? ['snowfence'] : need.id === 'warm' ? ['hearth'] : need.id === 'lit' ? ['stringlights'] : []));
  return [fv, ...new Set(named)];
}

// Resident kinds a special's needs name, inside it or near it
export const specialRoles = (fv) => [...FROST_SPECIALS[fv].running, ...FROST_SPECIALS[fv].full].filter((need) => need.kind).map((need) => need.kind);

// A festive resident of a kind for the rung; a kind of one (Santa, the Humbug) visits and never signs
function roleResident(kind, seed, id, names) {
  const rarity = FESTIVE_RESIDENTS[kind].rarities[0];
  for (let attempt = 0; attempt < ROLE_TRIES; attempt++) {
    const plain = rollResident(mixSeed(hashString(seed), ROLE_SALT + attempt), id, { hates: LADDER_ROW.hates, dream: 0, names, rarity });
    const made = festiveFrom(plain, kind);
    if (impossiblePairs(made).length === 0) return FESTIVE_RESIDENTS[kind].unique ? { ...made, visit: true } : made;
  }
  return null;
}

// The tray with the special and its companions added, one each
function specialTray(puzzle, pieces) {
  const tray = puzzle.tray.map((entry) => ({ ...entry }));
  const keys = {};
  for (const [index, fv] of pieces.entries()) {
    const variant = normalizeVariant(festiveVariant(fv, hashString(`special-look:${puzzle.seed}:${index}`)));
    const key = variantKey(variant);
    keys[fv] = key;
    const same = tray.find((entry) => entry.key === key);
    if (same) same.count += 1;
    else tray.unshift({ key, variant, count: 1 });
  }
  return { tray, keys };
}

// Sound: valid with every resident housed and their needs met
const soundOf = (scored) => scored.valid && scored.evaluations.every((result) => result.home !== null && result.needs.every((need) => need.met));
const specialOf = (scored, fv) => (scored.specials || []).find((special) => special.fv === fv) || null;
const levelOf = (scored, fv) => (specialOf(scored, fv) || { level: 'placed' }).level;
// Needs of the special met, Running ones first
const metOf = (scored, fv) => {
  const special = specialOf(scored, fv);
  return special ? special.running.filter((need) => need.met).length * 2 + special.full.filter((need) => need.met).length : 0;
};
const RANK_STEPS = { level: 1e6, met: 1e4, sound: 5e3 }; // seeding order: level, needs met, a sound layout, then points

// A start for the par search: the special, then each companion, placed where the special does best
export function specialStart(given, start, fv, keys, { tries = SPECIAL_RUNG.tries, near = SPECIAL_RUNG.reach } = {}) {
  const puzzle = { ...given, parSearch: true };
  const rng = makeRng(mixSeed(hashString(puzzle.seed), PLACE_SALT));
  const cache = new Map();
  const judge = (layout) => {
    const scored = scorePuzzleLayout(puzzle, layout, { cache, par: 0 });
    return scored.valid ? { layout, scored, rank: LEVEL_RANK[levelOf(scored, fv)] * RANK_STEPS.level + metOf(scored, fv) * RANK_STEPS.met + (soundOf(scored) ? RANK_STEPS.sound : 0) + scored.score.points } : null;
  };
  let best = judge(start) || { layout: start, rank: -Infinity };
  const cells = plinthCells();
  for (const [order, piece] of specialPieces(fv).entries()) {
    const anchor = order === 0 ? null : layoutModules(puzzle, best.layout).find((instance) => instance.fv === fv);
    if (order > 0 && !anchor) break;
    const spots = [];
    for (const [x, y] of cells) for (let z = 0; z <= SPECIAL_RUNG.floors; z++) for (let rot = 0; rot < 4; rot++) spots.push([x, y, z, rot]);
    const open = anchor ? spots.filter(([x, y, z]) => voxelGap({ ...anchor, id: -1 }, { x, y, z, rot: 0, fp: '1x1', h: 1, id: -2 }) <= near) : spots;
    let kept = best;
    for (const [x, y, z, rot] of rng.shuffle(open).slice(0, tries)) {
      const placed = { ...best.layout, pieces: [...best.layout.pieces, { key: keys[piece], cell: [x, y, z], rot }] };
      const bare = { ...placed, wires: undefined };
      if (!validateLayout(puzzle, bare).ok || !facingSound(layoutModules(puzzle, bare))) continue;
      const housed = withRoles(puzzle, placed, fv);
      const tried = judge(plannedLines(puzzle, housed));
      if (tried && tried.rank > kept.rank) kept = tried;
    }
    best = kept;
  }
  return best.layout;
}

// Role residents moved into the special where they live inside it, the rest into the roomiest home nearest it
function withRoles(puzzle, layout, fv) {
  const modules = layoutModules(puzzle, layout);
  const special = modules.find((instance) => instance.fv === fv);
  if (!special) return layout;
  const residents = { ...layout.residents };
  const used = (home) => Object.values(residents).filter((other) => other === home).length;
  const inside = new Set([...FROST_SPECIALS[fv].running, ...FROST_SPECIALS[fv].full].filter((need) => need.id === 'inside').map((need) => need.kind));
  for (const resident of puzzle.residents.filter((item) => item.festive && specialRoles(fv).includes(item.festive))) {
    if (inside.has(resident.festive) && used(special.id) < residentCapacity(special)) residents[resident.id] = special.id;
    else {
      const homes = modules.filter((instance) => instance.id !== special.id && residentCapacity(instance) > used(instance.id)).sort((first, second) => voxelGap(first, special) - voxelGap(second, special));
      if (homes.length > 0) residents[resident.id] = homes[0].id;
    }
  }
  return { ...layout, residents };
}

// One special build rung: the generated puzzle, festive and role residents, the special and its companions in the tray, par searched from a seeded start
export function makeSpecialRung(index, { onTry = null } = {}) {
  const fv = specialOfRung(index);
  if (!fv) throw new Error(`no special for rung ${index}`);
  const id = rungId(index);
  const tried = [];
  // The drawn size counts the role residents, never over the special rung's most
  const least = specialRoles(fv).length + SPECIAL_MIN_OWN;
  const drawn = Math.min(SPECIAL_RUNG.residents, Math.max(rungResidents(id), least));
  // A size no seed builds steps down one resident at a time (Run FL1)
  for (let total = drawn; total >= least; total--) {
    const made = specialAtSize(fv, id, total, tried, onTry);
    if (made) return made;
  }
  throw new Error(`no special rung ${id}: ${JSON.stringify(tried)}`);
}

// One size's seeds for a special build rung, or null
function specialAtSize(fv, id, total, tried, onTry) {
  for (let reroll = 0; reroll < SPECIAL_RUNG.rerolls; reroll++) {
    if (onTry && reroll > 0) onTry(reroll);
    const seed = `${LADDER.salt}-${id}${reroll === 0 ? '' : `#${reroll}`}`;
    let base;
    try {
      base = generatePuzzle(seed, { id: `${LADDER.event}-${id}`, row: { ...LADDER_ROW, residents: total - specialRoles(fv).length } });
    } catch {
      tried.push({ seed, problems: ['generator'] });
      continue;
    }
    const residents = festiveResidents(base.residents, seed);
    const roles = specialRoles(fv).map((kind, place) => roleResident(kind, seed, `r${residents.length + place + 1}`, residents.map((resident) => resident.name)));
    if (roles.some((role) => !role) || residents.length + roles.length > SPECIAL_RUNG.residents) {
      tried.push({ seed, problems: ['roles'] });
      continue;
    }
    const puzzle = { ...base, residents: [...residents, ...roles], weather: SPECIAL_CARD, effects: { arcology: false }, ladder: { event: LADDER.event, rung: id, format: RUNG_FORMAT }, special: { fv } };
    const made = specialTray(puzzle, specialPieces(fv));
    puzzle.tray = made.tray;
    const start = specialStart(puzzle, { ...base.par.layout, residents: { ...base.par.layout.residents, ...Object.fromEntries(roles.map((role) => [role.id, null])) } }, fv, made.keys);
    const restated = parUnder(puzzle, start, LADDER_ROW.shareRow);
    if (restated.problems) {
      tried.push({ seed, problems: restated.problems });
      continue;
    }
    const scored = scorePuzzleLayout(puzzle, restated.par.layout);
    // Par must build the rung's own special
    if (!specialOf(scored, fv)) {
      tried.push({ seed, problems: ['special-left-out'] });
      continue;
    }
    const level = levelOf(scored, fv);
    return { ...puzzle, special: { fv, level }, par: softPar(restated.par), start: restated.start, rerolls: base.rerolls + reroll };
  }
  return null;
}

