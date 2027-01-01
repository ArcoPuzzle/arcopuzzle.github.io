import { FROST_SPECIALS, SPECIAL_NEAR_CELLS, SPECIAL_KIND_CELLS, SPECIAL_CROWD, SPECIAL_BONUS, PERK_AMENITY_GROUPS, EVENT_WARM_CELLS, FIRST_FLOOR, FESTIVE_MODULES } from '../config.js';
import { festiveOf, isSpecial, warmthOf } from './festive.js';
import { instanceCells, cellInPlinth, SIDES } from './grid.js';
import { warmthPlan, isWarm } from './warmth.js';
import { snowNear, voxelGap, machinesOn } from './snow.js';
import { residentPoints } from './scoring.js';

// Frost Line special modules (Run E3): Placed, Running and Full worked out live, like wants and needs; shared by browser, par search and Worker
export const SPECIAL_LEVELS = ['placed', 'running', 'full'];
const FESTIVE_LIGHTS = Object.keys(FESTIVE_MODULES).filter((fv) => FESTIVE_MODULES[fv].light); // festive pieces that count as lights

// Placed special modules of a layout
export const specialsIn = (modules) => modules.filter((instance) => isSpecial(festiveOf(instance)));

// Residents living in a home, and where everyone lives
const homesOf = (assignments) => Object.entries(assignments || {}).filter(([, home]) => home !== null && home !== undefined);

// One requirement judged: met, and the pieces and residents that meet it or stand in its way
function judge(need, instance, ctx) {
  const ids = (list) => list.map((item) => item.id);
  const near = (test, cells) => ctx.modules.filter((other) => other.id !== instance.id && test(other) && voxelGap(other, instance) <= cells);
  const housed = (test) => homesOf(ctx.assignments).filter(([resident, home]) => test(resident, home)).map(([resident]) => resident);
  const living = (kind, cells) => housed((resident, home) => ctx.kindOf.get(resident) === kind && ctx.byId.has(home) && (home === instance.id || voxelGap(ctx.byId.get(home), instance) <= cells));
  const consumers = ctx.services && ctx.services[need.id] && ctx.services[need.id].consumers;
  const supplied = consumers ? consumers[instance.id] : null;
  switch (need.id) {
    case 'power': case 'water': return { met: !!supplied && supplied.status === 'full', modules: [], residents: [] };
    case 'lit': {
      const lit = instanceCells(instance).some(([x, y]) => Array.from({ length: instance.h || 1 }, (unused, step) => instance.z + step).some((level) => ctx.litKeys.has(`${x},${y},${level}`)));
      const sources = ((ctx.lights && ctx.lights.sources) || []).filter((source) => ctx.byId.has(source.module) && source.module !== instance.id && voxelGap(ctx.byId.get(source.module), instance) <= Math.ceil(source.radius));
      return { met: lit, modules: lit ? sources.map((source) => source.module) : [], residents: [] };
    }
    case 'warm': case 'cold': {
      const warm = isWarm(ctx.warmth(), instance);
      const heat = near((other) => warmthOf(other) > 0 && voxelGap(other, instance) <= Math.ceil(warmthOf(other)), Infinity);
      return { met: need.id === 'warm' ? warm : !warm, modules: ids(heat), residents: [] };
    }
    case 'snow': {
      const snowy = snowNear(ctx.modules, instance, ctx.snowOn());
      return { met: snowy.length > 0, modules: ids(snowy), residents: [] };
    }
    case 'edge': {
      const edge = instance.z === 0 && instanceCells(instance).some(([x, y]) => Object.values(SIDES).some(([stepX, stepY]) => !cellInPlinth(x + stepX, y + stepY)));
      return { met: edge, modules: [], residents: [] };
    }
    case 'nolights': {
      const lights = near((other) => FESTIVE_LIGHTS.includes(festiveOf(other)), EVENT_WARM_CELLS);
      return { met: lights.length === 0, modules: ids(lights), residents: [] };
    }
    case 'floor': return { met: instance.z + FIRST_FLOOR >= need.floor, modules: [], residents: [] };
    case 'near': {
      const found = near((other) => festiveOf(other) === need.fv, SPECIAL_NEAR_CELLS);
      return { met: found.length > 0, modules: ids(found), residents: [] };
    }
    case 'crowd': {
      const people = housed((resident, home) => home !== instance.id && ctx.byId.has(home) && voxelGap(ctx.byId.get(home), instance) <= SPECIAL_CROWD.cells);
      return { met: people.length >= SPECIAL_CROWD.count, modules: [], residents: people };
    }
    case 'inside': {
      const people = housed((resident, home) => home === instance.id && ctx.kindOf.get(resident) === need.kind);
      return { met: people.length > 0, modules: [], residents: people };
    }
    case 'kind': {
      const cells = need.cells ?? SPECIAL_KIND_CELLS;
      const people = living(need.kind, cells);
      // A piece may stand in for the resident
      const pieces = need.or ? near((other) => festiveOf(other) === need.or, cells) : [];
      return { met: people.length + pieces.length > 0, modules: ids(pieces), residents: people };
    }
    case 'grows': {
      const growing = (ctx.crops && ctx.crops[instance.id]) || [];
      return { met: growing.includes(need.crop), modules: [], residents: [] };
    }
    case 'planted': {
      const plots = near((other) => ((ctx.crops && ctx.crops[other.id]) || []).includes(need.crop), SPECIAL_NEAR_CELLS);
      return { met: plots.length > 0, modules: ids(plots), residents: [] };
    }
    default: return { met: false, modules: [], residents: [] };
  }
}

// Every placed special's level and its requirements; empty when none is placed, so other puzzles pay nothing
// residents: records with id and festive kind; assignments: resident id to home id; services and lights from the structure results
// warm: warm homes from perks; crops: module id to the crops growing in it (the Arcology only)
export function specialLevels({ modules, residents = [], assignments = {}, services = null, lights = null, warm = [], crops = null }) {
  const placed = specialsIn(modules);
  if (placed.length === 0) return [];
  let plan = null;
  const ctx = {
    modules,
    byId: new Map(modules.map((instance) => [instance.id, instance])),
    kindOf: new Map(residents.map((resident) => [resident.id, resident.festive || null])),
    assignments,
    services,
    lights,
    litKeys: new Set(((lights && lights.cells) || []).map(([x, y, level]) => `${x},${y},${level}`)),
    warmth: () => plan || (plan = warmthPlan(modules, warm)),
    snowOn: () => machinesOn(modules, services),
    crops,
  };
  return placed.map((instance) => {
    const fv = festiveOf(instance);
    const rule = FROST_SPECIALS[fv];
    const running = rule.running.map((need) => ({ ...need, ...judge(need, instance, ctx) }));
    const full = rule.full.map((need) => ({ ...need, ...judge(need, instance, ctx) }));
    const runs = running.every((need) => need.met);
    const level = runs && full.every((need) => need.met) ? 'full' : runs ? 'running' : 'placed';
    return { id: instance.id, fv, level, running, full };
  });
}

// A resident's evaluation with its happy flag and points worked out again
function rejudged(result) {
  const happy = result.home !== null && result.wants.every((trait) => trait.met) && result.hates.every((trait) => !trait.met) && (!result.dream || result.dream.met);
  const out = { ...result, happy };
  out.points = residentPoints(out);
  return out;
}

// Level bonuses on the residents: a boost within reach, and the nearest few count it as an amenity of its group
export function withSpecialBonus(evaluations, specials, modules) {
  const working = specials.filter((special) => SPECIAL_BONUS[special.level]);
  if (working.length === 0) return evaluations;
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const out = evaluations.map((result) => ({ ...result, wants: [...result.wants], ...(result.boosts ? { boosts: [...result.boosts] } : {}) }));
  const touched = new Set();
  for (const special of working) {
    const bonus = SPECIAL_BONUS[special.level];
    const instance = byId.get(special.id);
    if (!instance) continue;
    const group = PERK_AMENITY_GROUPS[FROST_SPECIALS[special.fv].serves] || [];
    const reached = out.filter((result) => result.home !== null && byId.has(result.home)).map((result) => ({ result, gap: voxelGap(byId.get(result.home), instance) })).filter((entry) => entry.gap <= bonus.reach);
    for (const { result } of reached) if (result.boost !== undefined) {
      result.boost = Math.round((result.boost + bonus.happy) * 100) / 100;
      result.boosts = [...(result.boosts || []), { source: special.fv, by: special.id, value: bonus.happy }];
    }
    // The nearest residents in reach with an unmet want for its group count it as met
    const served = reached.sort((first, second) => first.gap - second.gap || (first.result.id < second.result.id ? -1 : 1)).slice(0, bonus.serves);
    for (const { result } of served) {
      result.wants = result.wants.map((want) => (!want.met && want.id === 'amenity' && group.includes(want.type) ? { ...want, met: true, reason: 'special-served', special: special.id } : want));
      touched.add(result.id);
    }
  }
  return out.map((result) => (touched.has(result.id) ? rejudged(result) : result));
}

