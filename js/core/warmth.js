import { CELL_MM, STORY_MM } from '../config.js';
import { instanceCells } from './grid.js';
import { litCells } from './lights.js';
import { warmthOf } from './festive.js';

// Warmth (Frost Line, Run E1): a heat radius in cells from heat sources, counted like light ranges

// Centre of a piece in mm
export function centreOf(instance) {
  const cells = instanceCells(instance);
  const sum = cells.reduce((total, [x, y]) => [total[0] + x, total[1] + y], [0, 0]);
  return [(sum[0] / cells.length + 0.5) * CELL_MM, (sum[1] / cells.length + 0.5) * CELL_MM, (instance.z + (instance.h || 1) / 2) * STORY_MM];
}

// Heat sources: pieces with a warmth radius, plus warm homes (Warm hands) at a radius of their own
export function warmSources(modules, warmHomes = []) {
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const sources = modules.filter((instance) => warmthOf(instance) > 0).map((instance) => ({ id: instance.id, point: centreOf(instance), radius: warmthOf(instance), lit: true }));
  for (const { home, radius } of warmHomes) if (byId.has(home)) sources.push({ id: home, point: centreOf(byId.get(home)), radius, lit: true, hands: true });
  return sources;
}

// Warm cells and their keys; topLevel defaults to the tallest piece
export function warmthPlan(modules, warmHomes = []) {
  const sources = warmSources(modules, warmHomes);
  const top = modules.reduce((most, instance) => Math.max(most, instance.z + (instance.h || 1)), 0);
  const cells = litCells(sources, top);
  return { sources, cells, keys: new Set(cells.map(([x, y, level]) => `${x},${y},${level}`)) };
}

// True when any cell of the piece is warm
export const isWarm = (plan, instance) => instanceCells(instance).some(([x, y]) => {
  for (let level = instance.z; level < instance.z + (instance.h || 1); level++) if (plan.keys.has(`${x},${y},${level}`)) return true;
  return false;
});
