import { PIECE_ID_BASE, ARCOLOGY_PLAN_PORTS } from '../js/config.js';
import * as A from '../js/core/arcology.js';
import { festiveVariant, festiveModule } from '../js/core/festive.js';
import { serviceBase } from '../js/core/wiring.js';
import { structureResults } from '../js/core/residents.js';
import { prewire, keepPassing } from '../js/core/prewire.js';
import { perksOfRow } from '../js/core/perks.js';

// A busy Arcology round Santa's Workshop, its lines drawn by the planner; shared by the special module tests
export const SEED = 7;
const FESTIVE_SEED = 100; // owned festive pieces share one seed each
export const WORKSHOP_SET = [['workshop', [2, 0, 0]], ['reindeerstable', [2, 2, 0]], ['elfbunkhouse', [4, 0, 0]], ['toyassembly', [0, 2, 0]], ['hearth', [1, 1, 0]]];
const HOMES = [[2, -1, 0], [3, -1, 0], [4, -1, 0], [4, 1, 0], [5, 1, 0], [4, 2, 0], [4, 3, 0]];
const SOURCES = [['power', [1, -1, 0]], ['power', [2, -2, 0]], ['water', [3, -2, 0]], ['water', [4, -2, 0]], ['power', [5, -1, 0]]];

// Stored rows as the Worker reads them
export const pieceRow = (fv, id) => {
  const { family, fp } = festiveVariant(fv, FESTIVE_SEED);
  return { id, family, fp, rarity: festiveModule(fv).rarity, seed: FESTIVE_SEED, quirk: null, skin_id: null, festive: fv };
};
export const residentRow = (id, { festive = null, rarity = 'common', hates = [], wants = [], perks = null } = {}) => ({
  id, rarity, status: 'arcology', temperament: 'threshold', notice_at: null, leaves_at: null, perk: null, perks, seed: id, home_family: null,
  data: JSON.stringify({ v: 1, id: `r${id}`, name: `R${id}`, sex: 'F', looks: 1000 + id, needs: ['water', 'power'], wants, hates, dream: null, start: null, home: null, ...(festive ? { festive } : {}) }),
});

// A plan of pieces [name, cell] with owned rows for the festive ones; residents: row to piece index
export function planOf(entries, housed, { wired = true } = {}) {
  const festive = [...new Set(entries.map(([name]) => name).filter((name) => !A.basicById(name)))];
  const pieces = entries.filter(([name]) => festive.includes(name)).map(([name], index) => pieceRow(name, index + 1));
  const groups = A.ownedGroups(pieces, {}, {});
  const keyOf = (name) => (A.basicById(name) ? A.basicById(name).key : groups.find((group) => group.variant.fv === name).key);
  const plan = { pieces: entries.map(([name, cell, extra = {}]) => ({ key: keyOf(name), cell, rot: 0, ...extra })), residents: Object.fromEntries(housed.map(([row, index]) => [A.residentKey(row.id), PIECE_ID_BASE + index])), wires: { connections: [], cuts: [] }, skins: {}, core: [0, 0], ports: ARCOLOGY_PLAN_PORTS };
  if (wired) plan.wires = linesOf(plan, groups);
  return { plan, pieces, residents: housed.map(([row]) => row), groups };
}

// The planner's own lines for a plan
export function linesOf(plan, groups) {
  return A.onArcologyPlinth(() => {
    const modules = A.withArcologyRules(A.planModules(plan, groups));
    const base = serviceBase(modules);
    A.withArcologyRules(base.modules);
    const seed = A.arcologySeedText ? A.arcologySeedText(SEED) : `arcology:${SEED}`;
    return keepPassing(base, prewire(base, structureResults(modules, seed, {}, { base }).services, seed));
  });
}

// Workshop, companions and count residents round it, Santa inside and an elf in the bunkhouse
export function santaPlan({ count = 12, santa = {}, elf = {}, leave = [], extra = [], more = [] } = {}) {
  const set = WORKSHOP_SET.filter(([fv]) => !leave.includes(fv));
  const entries = [...set, ...HOMES.map((cell) => ['home', cell]), ...SOURCES, ...extra];
  const at = (fv) => entries.findIndex(([name]) => name === fv);
  const first = set.length;
  const housed = [];
  if (!leave.includes('santa')) housed.push([residentRow(1, { festive: 'santa', rarity: 'exotic', ...santa }), at('workshop')]);
  if (!leave.includes('elf')) housed.push([residentRow(2, { festive: 'elf', ...elf }), leave.includes('elfbunkhouse') ? first + HOMES.length - 1 : at('elfbunkhouse')]);
  for (let index = 0; housed.length < count; index++) housed.push([residentRow(10 + index), first + (index % HOMES.length)]);
  return planOf(entries, [...housed, ...more.map(([row, name]) => [row, at(name)])]);
}

export const perksById = (rows) => Object.fromEntries(rows.map((row) => [A.residentKey(row.id), perksOfRow(row)]));
