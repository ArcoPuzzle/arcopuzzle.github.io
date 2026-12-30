import { CELL_MM, SIDE_CLEAR_MM } from '../config.js';
import { SIDES, instanceCells, instancePose, moduleAt, poseUndo } from './grid.js';
import { FAMILIES, holdsWall } from './catalog.js';
import { profilePlan } from './profiles.js';

const FACE_GAP_MM = 0.1; // a wall's face behind its cell edge
const LEAST_FILL_MM = 0.5; // smaller strips are left out
const round = (value) => Math.round(value * 100) / 100;

// Side profiles a wall is drawn with: its own, or the worn design's
function drawnProfiles(holder) {
  const look = holder.lk !== undefined ? holder.lk : holder.sk;
  const worn = Array.isArray(holder.wd) ? { mask: holder.wd[0], prof: holder.wd[2] } : {};
  return profilePlan(look === undefined ? holder : { ...holder, seed: look, ...worn });
}

// Cells just past each world side of a piece with a full wall in every one: {side, holders}
export function wallSides(world, instance) {
  const cells = instanceCells(instance);
  const own = new Set(cells.map(([x, y]) => x + ',' + y));
  const found = [];
  SIDES.forEach(([stepX, stepY], side) => {
    const past = cells.map(([x, y]) => [x + stepX, y + stepY]).filter(([x, y]) => !own.has(x + ',' + y));
    const holders = past.map(([x, y]) => moduleAt(world, x, y, instance.z));
    if (holders.every((holder) => holder && holder.id !== instance.id && holdsWall(holder))) found.push({ side, past, holders });
  });
  return found;
}

// Strips past a cell edge where the wall's face is set back: [from, to, depth] along the side, world mm
function setBacks(holder, side, instance) {
  if (!FAMILIES[holder.family].rails) return [[-Infinity, Infinity, SIDE_CLEAR_MM]];
  const plan = drawnProfiles(holder);
  if (!plan) return [];
  const local = (side + 2 - holder.rot + 4) & 3;
  const face = plan[local];
  // Its own balcony at this level already fills the recess
  if (!(face.shift < 0) || face.levels.includes(instance.z - holder.z)) return [];
  const axis = side & 1 ? 0 : 1;
  const along = instanceCells(holder).map((cell) => cell[axis]);
  return [[Math.min(...along) * CELL_MM + face.pier + FACE_GAP_MM, (Math.max(...along) + 1) * CELL_MM - face.pier - FACE_GAP_MM, -face.shift]];
}

// How a hung balcony meets its walls: local side bits, and local floor strips into set back faces
export function wallReach(world, instance) {
  const pose = instancePose(instance);
  const fill = [];
  let sides = 0;
  for (const { side, past, holders } of wallSides(world, instance)) {
    sides |= 1 << ((side - instance.rot + 4) & 3);
    const axis = side & 1 ? 0 : 1;
    past.forEach((cell, index) => {
      for (const [low, high, depth] of setBacks(holders[index], side, instance)) {
        const from = Math.max(low, cell[axis] * CELL_MM + (low === -Infinity ? SIDE_CLEAR_MM : 0));
        const to = Math.min(high, (cell[axis] + 1) * CELL_MM - (high === Infinity ? SIDE_CLEAR_MM : 0));
        if (to - from < LEAST_FILL_MM) continue;
        const step = SIDES[side][1 - axis];
        const edge = (cell[1 - axis] + (step < 0 ? 1 : 0)) * CELL_MM;
        const corners = [[from, edge - step], [to, edge + step * depth]].map(([a, b]) => (axis === 0 ? poseUndo(pose, a, b) : poseUndo(pose, b, a)));
        fill.push([0, 1].map((at) => round(Math.min(corners[0][at], corners[1][at]))).concat([0, 1].map((at) => round(Math.max(corners[0][at], corners[1][at])))));
      }
    });
  }
  return { sides, fill };
}
