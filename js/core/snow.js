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
const POWERED = 'full'; // power status of a running Snow machine
const NONE = new Set(); // no Snow machine running
// Snow machines that are running: placed with full power; services from the structure results, or null to count every placed one (the Worker's seedling check)
export function machinesOn(modules, services) {
  const machines = modules.filter(isSnowMachine);
  if (machines.length === 0) return NONE;
  if (services === null) return new Set(machines.map((instance) => instance.id));
  const consumers = (services && services.power && services.power.consumers) || {};
  return new Set(machines.filter((instance) => (consumers[instance.id] || {}).status === POWERED).map((instance) => instance.id));
}
// A layout with a running Snow machine is snowy all over
export const snowyLayout = (modules, on = NONE) => modules.some((instance) => isSnowMachine(instance) && on.has(instance.id));

// Snowy pieces within reach of a piece, itself left out; a running Snow machine reaches every piece
export const snowNear = (modules, instance, on = NONE, cells = WINTER_CROSS_CELLS) => modules.filter((other) => other.id !== instance.id && (isSnowMachine(other) ? on.has(other.id) : isSnowy(other) && voxelGap(other, instance) <= cells));

// In a snowy layout, residents housed in an igloo and snowmen get a happiness boost each; nothing changes without a running Snow machine
export function withSnowBonus(evaluations, modules, residents = [], on = NONE) {
  const machine = modules.find((instance) => isSnowMachine(instance) && on.has(instance.id));
  if (!machine) return evaluations;
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const kindOf = new Map(residents.map((resident) => [resident.id, resident.festive || null]));
  return evaluations.map((result) => {
    if (result.boost === undefined || result.home === null || result.home === undefined || !byId.has(result.home)) return result;
    const gains = [
      ...(festiveOf(byId.get(result.home)) === 'igloo' ? [{ source: SNOW_MACHINE.fv, by: machine.id, value: SNOW_MACHINE.igloo, why: 'igloo' }] : []),
      ...(kindOf.get(result.id) === 'snowman' ? [{ source: SNOW_MACHINE.fv, by: machine.id, value: SNOW_MACHINE.snowman, why: 'snowman' }] : []),
    ];
    if (gains.length === 0) return result;
    const value = gains.reduce((sum, gain) => sum + gain.value, 0);
    return { ...result, boost: Math.round((result.boost + value) * 100) / 100, boosts: [...(result.boosts || []), ...gains] };
  });
}
