import { SANTA_VISIT, FESTIVE_RESIDENTS, FESTIVE_PERKS, DEFAULT_RESIDENT_RARITY } from '../config.js';
import { makeRng, mixSeed } from './rng.js';
import { rollFestiveResident } from './festiveresidents.js';

// Santa's visit on a finished rung, and the Humbug's after him: the chance from the filed Arcology; shared by the Worker and the test page
const VISIT_SALT = 0x5a27a; // keeps the visit's rolls apart from the rung's own
const PERCENT = 100; // rows are in percent
export const VISIT_ID = 'visit'; // roll id of the visitor
export const VISIT_ORIGIN = 'visit:'; // origin prefix of a visitor's grant

// Who may come next, or null once both have joined; owned: kinds of one the account has
export const visitorOf = (owned = []) => SANTA_VISIT.order.find((kind) => !owned.includes(kind)) || null;

const fvOf = (key) => (/:f([a-z]+)/.exec(key) || [])[1] || null;
const festivePerks = (perks) => ((perks && perks.perks) || []).filter((perk) => Object.hasOwn(FESTIVE_PERKS, perk.id)).length;

// The counts behind the rows; plan: a cleaned plan, variants: plan key to variant, residents: plan key to {festive, perks, rarity}
export function visitCounts({ plan = null, variants = {}, residents = {}, level = null }) {
  const pieces = plan ? plan.pieces : [];
  const housed = plan ? Object.keys(plan.residents).map((key) => residents[key]).filter(Boolean) : [];
  const fvs = pieces.map((piece) => (variants[piece.key] ? variants[piece.key].fv : fvOf(piece.key))).filter(Boolean);
  const perks = housed.map((person) => ({ count: festivePerks(person.perks), each: SANTA_VISIT.perk[person.rarity] ?? SANTA_VISIT.perk[DEFAULT_RESIDENT_RARITY] }));
  return {
    residents: housed.filter((person) => Object.hasOwn(FESTIVE_RESIDENTS, person.festive || '')).length,
    modules: fvs.length,
    perks: perks.reduce((sum, entry) => sum + entry.count, 0),
    perkValue: perks.reduce((sum, entry) => sum + entry.count * entry.each, 0),
    workshop: fvs.includes('workshop') ? level || 'placed' : null,
    carolers: housed.filter((person) => person.festive === 'caroler').length,
    stringlights: fvs.filter((fv) => fv === 'stringlights').length,
  };
}

// The rows and the chance; kind: who would come
export function visitChance(kind, counts) {
  const rows = [
    { id: 'base', value: SANTA_VISIT.base },
    { id: 'residents', count: counts.residents, value: Math.min(SANTA_VISIT.residentsMost, counts.residents * SANTA_VISIT.resident) },
    { id: 'modules', count: counts.modules, value: Math.min(SANTA_VISIT.modulesMost, counts.modules * SANTA_VISIT.module) },
    { id: 'perks', count: counts.perks, value: counts.perkValue },
    { id: 'workshop', level: counts.workshop, value: counts.workshop ? SANTA_VISIT.workshop[counts.workshop] : 0 },
    ...(kind === 'humbug' ? ['carolers', 'stringlights'].map((id) => ({ id, count: counts[id], value: -SANTA_VISIT.hate * counts[id] })) : []),
  ];
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return { kind, rows, chance: Math.min(1, Math.max(SANTA_VISIT.base, total) / PERCENT) };
}

// What is left to do, with progress; residents and modules stop counting at their limits
export function visitTasks({ kind, rows }) {
  const own = Object.fromEntries(rows.map((row) => [row.id, row]));
  const most = { residents: SANTA_VISIT.residentsMost / SANTA_VISIT.resident, modules: SANTA_VISIT.modulesMost / SANTA_VISIT.module };
  return [
    ...['residents', 'modules'].map((id) => ({ id, count: Math.min(most[id], own[id].count), most: most[id], done: own[id].count >= most[id] })),
    { id: 'perks', count: own.perks.count, done: own.perks.count > 0 },
    { id: 'workshop', level: own.workshop.level, done: own.workshop.level === 'running' || own.workshop.level === 'full' },
    ...(kind === 'humbug' ? ['carolers', 'stringlights'].map((id) => ({ id, count: own[id].count, done: own[id].count === 0 })) : []),
  ];
}

// The roll of a first finish, from its stored seed
export function rollVisit(visit, seed) {
  if (!visit) return null;
  const mixed = mixSeed(seed >>> 0, VISIT_SALT);
  const roll = makeRng(mixed).next();
  return { ...visit, roll, won: roll < visit.chance, resident: rollFestiveResident(mixed, VISIT_ID, { kind: visit.kind }) };
}
