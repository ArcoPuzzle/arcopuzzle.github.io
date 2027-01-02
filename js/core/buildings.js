import { BRIDGE_FAMILIES, FIRST_FLOOR } from '../config.js';
import { ARCH_FAMILY, FAMILIES, isBracket } from './catalog.js';
import { instanceCells, moduleAt, worldFromModules } from './grid.js';
import { archBridges } from './archbridge.js';
import { spanEnds } from './supports.js';
import { wallHold } from './placement.js';
import { bracketHolder } from './brackets.js';

// How a puzzle counts what is in a building, oldest first
export const BUILDING_RULES = {
  mass: 'mass', // pieces touching the home's own pieces
  tops: 'tops', // and bridge cells resting on them (Run S1)
  towers: 'towers', // every tower that holds a piece up
};

const topFloor = (instance) => instance.z + instance.h - 1 + FIRST_FLOOR;
const cellKey = (x, y) => `${x},${y}`;
const union = (sets) => new Set(sets.flatMap((set) => [...set]));

// Which towers each piece belongs to, decided only by what holds it up
// towers: [{members, floors, bridged}]; of(id): indexes of the towers a piece belongs to
export function towersOf(modules, analysis) {
  const world = worldFromModules(modules);
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const isBridge = (instance) => BRIDGE_FAMILIES.includes(instance.family);
  const near = (id) => {
    const entry = analysis.modules[id];
    return entry ? [...entry.side, ...entry.above, ...entry.below] : [];
  };
  // Pieces right under each cell, and what holds a piece with nothing under it
  const under = new Map();
  const holders = new Map();
  for (const instance of modules) {
    const cells = instanceCells(instance);
    under.set(instance.id, cells.map(([x, y]) => (instance.z > 0 && moduleAt(world, x, y, instance.z - 1)) || null));
    holders.set(instance.id, holdersOf(instance, cells));
  }
  function holdersOf(instance, cells) {
    if (instance.z === 0) return [];
    // A bracket belongs with the wall it is fixed to
    const fixed = isBracket(instance) ? bracketHolder(world, instance) : null;
    if (fixed) return [fixed.id];
    const below = under.get(instance.id).filter(Boolean).map((other) => other.id);
    // Docks and arch ends count as below in the analysis
    const held = ((analysis.modules[instance.id] || {}).below || []).filter((id) => !below.includes(id));
    // A span end over a gap hangs on the wall just past it
    if (isBridge(instance)) {
      for (const { end, past } of spanEnds(cells)) {
        if (end.some(([x, y]) => moduleAt(world, x, y, instance.z - 1))) continue;
        const wall = past.map(([x, y]) => moduleAt(world, x, y, instance.z)).find((other) => other && other.id !== instance.id);
        if (wall) held.push(wall.id);
      }
    }
    if (below.length + held.length > 0) return held;
    const wall = wallHold(world, instance);
    if (wall && wall.holder) return [wall.holder.id];
    // Anything else held from the side leans on the pieces that reach lower
    const beside = ((analysis.modules[instance.id] || {}).side || []).filter((id) => byId.get(id).z < instance.z);
    return beside.length > 0 ? beside : (analysis.modules[instance.id] || {}).side || [];
  }
  const supports = (instance) => [...under.get(instance.id).filter(Boolean).map((other) => other.id), ...holders.get(instance.id)];

  // Pieces that reach the plinth without crossing one of the given spans
  const groundedBut = (spans) => {
    const grounded = new Set();
    for (let grew = true; grew;) {
      grew = false;
      for (const instance of modules) {
        if (grounded.has(instance.id) || spans.has(instance.id)) continue;
        if (instance.z > 0 && !supports(instance).some((id) => grounded.has(id))) continue;
        grounded.add(instance.id);
        grew = true;
      }
    }
    return grounded;
  };
  // Arches as bridges, judged without the pieces that only stand on a span
  const spans = new Set(modules.filter(isBridge).map((instance) => instance.id));
  const arches = modules.filter((instance) => instance.family === ARCH_FAMILY);
  if (arches.length > 0) {
    const full = archBridges(modules, world);
    const open = arches.filter((arch) => full.get(arch.id).reason !== 'built-on').map((arch) => arch.id);
    const carried = groundedBut(new Set([...spans, ...open]));
    const status = archBridges(modules.filter((instance) => carried.has(instance.id) || spans.has(instance.id) || open.includes(instance.id)));
    for (const id of open) if (status.get(id).bridge) spans.add(id);
  }

  // Towers: grounded pieces that carry, joined by contact; small pieces that carry nothing join no towers
  const reached = groundedBut(spans);
  const loaded = new Set(modules.flatMap((instance) => under.get(instance.id).filter(Boolean).map((other) => other.id)));
  const small = (instance) => !FAMILIES[instance.family].stack && !loaded.has(instance.id);
  const grounded = new Set(modules.filter((instance) => reached.has(instance.id) && !small(instance)).map((instance) => instance.id));
  const own = new Map();
  const towers = [];
  for (const start of modules) {
    if (!grounded.has(start.id) || own.has(start.id)) continue;
    const queue = [start.id];
    own.set(start.id, towers.length);
    while (queue.length > 0) {
      for (const other of near(queue.pop())) {
        if (own.has(other) || !grounded.has(other)) continue;
        own.set(other, towers.length);
        queue.push(other);
      }
    }
    towers.push({ members: [], floors: 0, bridged: false });
  }
  // A small piece belongs to each tower it touches; alone on the plinth it is its own
  const touched = new Map();
  for (const instance of modules) {
    if (!reached.has(instance.id) || own.has(instance.id)) continue;
    const beside = new Set(near(instance.id).filter((id) => own.has(id) && grounded.has(id)).map((id) => own.get(id)));
    if (beside.size > 0 || instance.z > 0) touched.set(instance.id, beside);
    else own.set(instance.id, towers.push({ members: [], floors: 0, bridged: false }) - 1);
  }

  // A cell of a span over a piece belongs with that piece; its other cells with everything that holds the span
  const belongs = new Map();
  const cellTowers = (instance, x, y) => {
    if (!spans.has(instance.id)) return belongs.get(instance.id);
    const index = instanceCells(instance).findIndex((cell) => cellKey(...cell) === cellKey(x, y));
    const below = under.get(instance.id)[index];
    return below ? cellTowers(below, x, y) : belongs.get(instance.id);
  };
  for (const instance of modules) belongs.set(instance.id, new Set(own.has(instance.id) ? [own.get(instance.id)] : touched.get(instance.id) || []));
  for (let grew = true; grew;) {
    grew = false;
    for (const instance of modules) {
      const cells = instanceCells(instance);
      const next = union([belongs.get(instance.id), ...under.get(instance.id).map((other, index) => (other ? cellTowers(other, ...cells[index]) : new Set())), ...holders.get(instance.id).map((id) => belongs.get(id))]);
      if (next.size === belongs.get(instance.id).size) continue;
      belongs.set(instance.id, next);
      grew = true;
    }
  }
  for (const instance of modules) {
    for (const index of belongs.get(instance.id)) {
      towers[index].members.push(instance);
      towers[index].floors = Math.max(towers[index].floors, topFloor(instance));
    }
  }
  // A span that touches two towers links them
  for (const id of spans) {
    const joined = union([belongs.get(id), ...near(id).map((other) => belongs.get(other))]);
    if (joined.size >= 2) for (const index of joined) towers[index].bridged = true;
  }
  return { towers, of: (id) => [...(belongs.get(id) || [])].sort((first, second) => first - second) };
}

// Building lookup by home: its towers together, each still its own building
export function towerLookup(modules, analysis) {
  let found = null;
  return (id) => {
    found = found || towersOf(modules, analysis);
    const joined = found.of(id).map((index) => found.towers[index]);
    if (joined.length === 0) {
      const alone = modules.find((instance) => instance.id === id);
      return { members: [alone], floors: topFloor(alone), bridged: false };
    }
    return { members: [...new Set(joined.flatMap((tower) => tower.members))], floors: Math.max(...joined.map((tower) => tower.floors)), bridged: joined.some((tower) => tower.bridged) };
  };
}
