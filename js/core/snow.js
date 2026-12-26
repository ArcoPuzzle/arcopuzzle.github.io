import { SNOWY_FESTIVE, WINTER_CROSS_CELLS, SNOW_MACHINE } from '../config.js';
import { instanceCells } from './grid.js';
import { festiveOf } from './festive.js';

// Snow (Frost Line): the one test for "snow near a piece"; a placed Snow machine (Run E4) snows on every piece

// Fewest straight-line cells between two pieces' voxels
export function voxelGap(first, second) {
  const voxels = (instance) => instanceCells(instance).flatMap(([x, y]) => Array.from({ length: instance.h || 1 }, (unused, step) => [x, y, instance.z + step]));
  let best = Infinity;
  for (const [ax, ay, az] of voxels(first)) for (const [bx, by, bz] of voxels(second)) best = Math.min(best, Math.hypot(ax - bx, ay - by, az - bz));
  return best;
}

// Pieces that count as snow: a snow fence, igloo or ice rink
export const isSnowy = (instance) => SNOWY_FESTIVE.includes(festiveOf(instance));
export const isSnowMachine = (instance) => festiveOf(instance) === SNOW_MACHINE.fv;
// A layout with a Snow machine placed is snowy all over
export const snowyLayout = (modules) => modules.some(isSnowMachine);

// Snowy pieces within reach of a piece, itself left out; a Snow machine reaches every piece
export const snowNear = (modules, instance, cells = WINTER_CROSS_CELLS) => modules.filter((other) => other.id !== instance.id && (isSnowMachine(other) || (isSnowy(other) && voxelGap(other, instance) <= cells)));

// In a snowy layout, residents housed in an igloo and snowmen get a happiness boost; nothing changes without a Snow machine
export function withSnowBonus(evaluations, modules, residents = []) {
  const machine = modules.find(isSnowMachine);
  if (!machine) return evaluations;
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const kindOf = new Map(residents.map((resident) => [resident.id, resident.festive || null]));
  return evaluations.map((result) => {
    if (result.boost === undefined || result.home === null || result.home === undefined || !byId.has(result.home)) return result;
    const value = (festiveOf(byId.get(result.home)) === 'igloo' ? SNOW_MACHINE.igloo : 0) + (kindOf.get(result.id) === 'snowman' ? SNOW_MACHINE.snowman : 0);
    if (value === 0) return result;
    return { ...result, boost: Math.round((result.boost + value) * 100) / 100, boosts: [...(result.boosts || []), { source: SNOW_MACHINE.fv, by: machine.id, value }] };
  });
}
