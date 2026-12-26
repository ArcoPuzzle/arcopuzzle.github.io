import { SNOWY_FESTIVE, WINTER_CROSS_CELLS } from '../config.js';
import { instanceCells } from './grid.js';
import { festiveOf } from './festive.js';

// Snow (Frost Line): the one test for "snow near a piece"; the Snow machine (Run E4) joins here

// Fewest straight-line cells between two pieces' voxels
export function voxelGap(first, second) {
  const voxels = (instance) => instanceCells(instance).flatMap(([x, y]) => Array.from({ length: instance.h || 1 }, (unused, step) => [x, y, instance.z + step]));
  let best = Infinity;
  for (const [ax, ay, az] of voxels(first)) for (const [bx, by, bz] of voxels(second)) best = Math.min(best, Math.hypot(ax - bx, ay - by, az - bz));
  return best;
}

// Pieces that count as snow: a snow fence, igloo or ice rink
export const isSnowy = (instance) => SNOWY_FESTIVE.includes(festiveOf(instance));

// Snowy pieces within reach of a piece, itself left out
export const snowNear = (modules, instance, cells = WINTER_CROSS_CELLS) => modules.filter((other) => other.id !== instance.id && isSnowy(other) && voxelGap(other, instance) <= cells);
