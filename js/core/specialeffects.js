import { SPECIAL_EFFECTS, SPECIAL_GROUPS, SPECIAL_NEAR_CELLS, SPECIAL_RESIDENTS, WORKSHOP_COMPANIONS, ELVES_AT_WORK, FIRST_FLOOR } from '../config.js';
import { festiveOf, festiveKindOf } from './festive.js';
import { isWinterCrop } from './crops.js';
import { snowNear, isSnowMachine, voxelGap } from './snow.js';
import { residentPoints } from './scoring.js';

// What special modules give in the Arcology (Run B1), shared by the browser and the Worker; puzzles keep withSpecialBonus
const WORKSHOP = 'workshop';
const SANTA = 'santa';
const ELF = 'elf';
const LEVEL_ORDER = { full: 2, running: 1, placed: 0 };
const ROUNDING = 100; // boosts keep two decimals
const HATE_AMENITY = 'amenity'; // a hate that names an amenity type

const round = (value) => Math.round(value * ROUNDING) / ROUNDING;
const inOrder = (first, second) => first.gap - second.gap || (first.key < second.key ? -1 : 1);

// The Workshop's companions: the nearest piece of each kind within reach, then the lowest id
export function companionsOf(workshop, modules) {
  return Object.keys(WORKSHOP_COMPANIONS).flatMap((fv) => {
    const near = modules.filter((other) => festiveOf(other) === fv).map((other) => ({ id: other.id, fv, gap: voxelGap(other, workshop) })).filter((entry) => entry.gap <= SPECIAL_NEAR_CELLS);
    return near.sort((first, second) => first.gap - second.gap || first.id - second.id).slice(0, 1);
  });
}

// Bunkhouses with a bunk more: beside a Workshop with Santa in it and every companion there
// Power and warmth are left out, so an elf keeps the bunk through a power cut
// people: [{at, festive}] housed residents
export function extraBunks(modules, people) {
  const shop = modules.find((instance) => festiveOf(instance) === WORKSHOP && people.some((person) => person.festive === SANTA && person.at.id === instance.id));
  if (!shop) return {};
  const found = companionsOf(shop, modules);
  if (found.length < Object.keys(WORKSHOP_COMPANIONS).length) return {};
  return Object.fromEntries(found.filter((entry) => WORKSHOP_COMPANIONS[entry.fv].elves).map((entry) => [entry.id, WORKSHOP_COMPANIONS[entry.fv].elves]));
}

// A hate set aside: it would block the special this kind belongs to, and they live in it or beside it
export function hateSetAside(modules, home, festive, hate) {
  const rule = SPECIAL_RESIDENTS[festive];
  if (!rule || !home || !rule.hates.includes(hate.id === HATE_AMENITY ? `${hate.id}:${hate.type}` : hate.id)) return false;
  return modules.some((other) => festiveOf(other) === rule.fv && voxelGap(other, home) <= rule.cells);
}

// Rent, happiness and the rest from the placed specials; only the best copy of each kind earns, every copy serves
// specials: judged levels; residents: records with id and festive; assignments: resident id to home id; machines: running Snow machines
export function specialBonuses({ specials, modules, residents = [], assignments = {}, crops = null, machines = new Set() }) {
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const people = residents.filter((resident) => byId.has(assignments[resident.id])).map((resident) => ({ key: resident.id, festive: festiveKindOf(resident), at: byId.get(assignments[resident.id]) }));
  const out = { rent: 0, byId: {}, boosts: {}, served: {}, calmed: [], calm: [], companions: {}, santasList: false };
  const lift = (key, source, by, value) => (out.boosts[key] = out.boosts[key] || []).push({ source, by, value });
  const within = (instance, cells) => people.map((person) => ({ ...person, gap: voxelGap(person.at, instance) })).filter((person) => person.gap <= cells).sort(inOrder);
  const kindOk = (row, person) => (!row.festive || !!person.festive) && (!row.kinds || row.kinds.includes(person.festive)) && (!row.floor || person.at.z + (person.at.h || 1) - 1 + FIRST_FLOOR >= row.floor);
  const steps = (row, count) => Math.floor(Math.min(row.upTo, count) / (row.per || 1)) * row.value;

  // Bricks of one effect row, or 0
  function rentOfRow(row, instance, served) {
    if (row.id === 'rent') return row.value;
    if (row.id === 'perResident') return steps(row, within(instance, row.cells).filter((person) => kindOk(row, person)).length);
    if (row.id === 'shoppers') return served.length * row.value;
    if (row.id === 'floors') return steps(row, instance.z + FIRST_FLOOR);
    if (row.id === 'crops') return steps(row, modules.filter((other) => other.id !== instance.id && voxelGap(other, instance) <= row.cells).reduce((sum, other) => sum + ((crops && crops[other.id]) || []).filter(isWinterCrop).length, 0));
    if (row.id === 'quiet') return Math.max(0, row.value - row.less * within(instance, row.cells).filter((person) => person.at.id !== instance.id).length);
    if (row.id === 'snow') {
      const snowy = snowNear(modules, instance, machines, row.cells);
      return steps(row, snowy.some(isSnowMachine) ? row.upTo : snowy.length);
    }
    if (row.id === 'post') {
      const [office] = modules.filter((other) => festiveOf(other) === 'postoffice').map((other) => ({ other, gap: voxelGap(other, instance) })).filter((entry) => entry.gap <= SPECIAL_NEAR_CELLS).sort((first, second) => first.gap - second.gap || first.other.id - second.other.id);
      return office ? steps(row, within(office.other, row.cells).length) : 0;
    }
    return 0;
  }

  // Elves housed in the Workshop or one of its companions, as many as count
  function elvesAtWork(shop) {
    const places = new Set([shop.id, ...companionsOf(shop, modules).map((entry) => entry.id)]);
    return Math.min(ELVES_AT_WORK.most, people.filter((person) => person.festive === ELF && places.has(person.at.id)).length);
  }

  const judged = specials.filter((special) => byId.has(special.id) && (SPECIAL_EFFECTS[special.fv] || {})[special.level]).map((special) => {
    const instance = byId.get(special.id);
    const rows = SPECIAL_EFFECTS[special.fv][special.level];
    const serves = rows.find((row) => row.id === 'serves');
    const served = serves ? within(instance, serves.cells).slice(0, serves.count) : [];
    const elves = special.fv === WORKSHOP ? elvesAtWork(instance) : 0;
    const more = 1 + elves * ELVES_AT_WORK.each;
    return { special, instance, rows, serves, served, elves, more, rent: Math.round(rows.reduce((sum, row) => sum + rentOfRow(row, instance, served), 0) * more) };
  });
  const best = new Map();
  for (const entry of [...judged].sort((first, second) => LEVEL_ORDER[second.special.level] - LEVEL_ORDER[first.special.level] || second.rent - first.rent || first.special.id - second.special.id)) {
    if (!best.has(entry.special.fv)) best.set(entry.special.fv, entry);
  }
  for (const entry of judged) {
    const { special, instance, rows, serves, served } = entry;
    for (const person of served) (out.served[person.key] = out.served[person.key] || []).push({ by: special.id, types: [...new Set(serves.groups.flatMap((group) => SPECIAL_GROUPS[group] || []))] });
    const counted = best.get(special.fv) === entry;
    out.byId[special.id] = { counted, rent: counted ? entry.rent : 0, ...(entry.elves > 0 ? { elves: entry.elves } : {}) };
    if (!counted) continue;
    out.rent += entry.rent;
    const happy = rows.filter((row) => row.id === 'happy');
    for (const person of happy.length > 0 ? within(instance, Math.max(...happy.map((row) => row.cells))) : []) {
      const value = round(Math.max(0, ...happy.filter((row) => person.gap <= row.cells && kindOk(row, person)).map((row) => row.value)) * entry.more);
      if (value > 0) lift(person.key, special.fv, special.id, value);
    }
    for (const row of rows) {
      if (row.id === 'audience') for (const person of served) lift(person.key, special.fv, special.id, row.value);
      if (row.id === 'calm') out.calmed.push(...within(instance, row.cells).map((person) => person.key));
      if (row.id === 'santaslist') out.santasList = true;
      if (row.id !== 'companions') continue;
      for (const companion of companionsOf(instance, modules)) {
        const gives = WORKSHOP_COMPANIONS[companion.fv];
        out.companions[companion.id] = { by: special.id, rent: gives.rent };
        out.rent += gives.rent;
        if (gives.calm) out.calm.push(companion.id);
        if (gives.happy) for (const person of within(byId.get(companion.id), gives.cells)) lift(person.key, companion.fv, companion.id, gives.happy);
      }
    }
  }
  return out;
}

// The bonuses on the residents: boosts, wants a special stands in for, one hate let go; anyone changed is judged again
export function withSpecialEffects(evaluations, bonuses) {
  return evaluations.map((result) => {
    if (result.home === null || result.home === undefined) return result;
    const boosts = bonuses.boosts[result.id] || [];
    const served = bonuses.served[result.id] || [];
    const letGo = bonuses.calmed.includes(result.id) ? result.hates.findIndex((hate) => hate.triggered) : -1;
    if (boosts.length === 0 && served.length === 0 && letGo < 0) return result;
    const by = (type) => served.find((entry) => entry.types.includes(type));
    const out = {
      ...result,
      wants: result.wants.map((want) => (!want.met && want.id === 'amenity' && by(want.type) ? { ...want, met: true, reason: 'special-served', special: by(want.type).by } : want)),
      hates: result.hates.map((hate, index) => (index === letGo ? { ...hate, met: false, triggered: false, ignored: true } : hate)),
      ...(result.boost === undefined ? {} : { boost: round(result.boost + boosts.reduce((sum, boost) => sum + boost.value, 0)), boosts: [...(result.boosts || []), ...boosts] }),
    };
    out.happy = out.wants.every((want) => want.met) && out.hates.every((hate) => !hate.met) && (!out.dream || out.dream.met);
    out.points = residentPoints(out);
    return out;
  });
}
