import { CELL_MM, SIDE_CLEAR_MM } from '../config.js';
import { SIDES, instanceCells, instancePose, moduleAt, poseUndo } from './grid.js';
import { ARCH_FAMILY, FAMILIES, holdsBalcony, holdsWall, isHang, isServiceFloor } from './catalog.js';
import { DECK_MM, RAIL_MM, SIDE_JOIN, SIDE_OPEN, SIDE_OWN, SIDE_RAIL, SIDE_WALL, isFilled, packCell } from './balconyplan.js';
import { profilePlan } from './profiles.js';
import { archInner } from './pieces.js';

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

// Another balcony at a cell on the same level
const balconyAt = (world, instance, [x, y]) => {
  const other = moduleAt(world, x, y, instance.z);
  return other && other.z === instance.z && isHang(other) ? other : null;
};
const wallAt = (world, instance, [x, y]) => {
  const other = moduleAt(world, x, y, instance.z);
  return other && other.id !== instance.id && holdsBalcony(other) ? other : null;
};

// Cell marks where a balcony joins the ones beside it and the wall it hangs from, or null for neither
export function balconyMarks(world, instance, hungAt) {
  const hung = hungAt(world, instance);
  let touches = false;
  const marks = instanceCells(instance).map(([x, y]) => {
    // Local side to the cell past it, and what stands there
    const past = (side) => SIDES[(side + instance.rot) & 3];
    const seen = [0, 1, 2, 3].map((side) => {
      const [stepX, stepY] = past(side);
      const other = balconyAt(world, instance, [x + stepX, y + stepY]);
      if (other) return { state: other.id === instance.id ? SIDE_OWN : SIDE_JOIN, other };
      if (hung && wallAt(world, instance, [x + stepX, y + stepY])) return { state: SIDE_WALL, other: null };
      const beside = moduleAt(world, x + stepX, y + stepY, instance.z);
      return { state: beside && !isServiceFloor(beside) ? SIDE_OPEN : SIDE_RAIL, other: null };
    });
    const corners = [0, 1, 2, 3].map((side) => {
      const next = (side + 1) & 3;
      const [one, two] = [seen[side], seen[next]];
      if (!isFilled(one.state) || !isFilled(two.state)) return false;
      if (one.state === SIDE_WALL && two.state === SIDE_WALL) return true;
      const cell = [x + past(side)[0] + past(next)[0], y + past(side)[1] + past(next)[1]];
      if (balconyAt(world, instance, cell)) return true;
      // Along a wall both balconies must reach it
      const beside = one.other || two.other;
      return (one.state === SIDE_WALL || two.state === SIDE_WALL) && !!wallAt(world, instance, cell) && (beside.id === instance.id || hungAt(world, beside));
    });
    const states = seen.map(({ state }) => (state === SIDE_OWN ? SIDE_RAIL : state));
    if (states.some(isFilled)) touches = true;
    return packCell(states, corners);
  });
  return touches ? marks : null;
}

// How far in each local side's railing moves to line up with the arch openings in front of it, or null
// formOf: the look an arch stands in
export function archShifts(world, instance, formOf) {
  const shifts = [0, 0, 0, 0];
  const own = instanceCells(instance);
  const has = (cells, [x, y], [stepX, stepY]) => cells.some((cell) => cell[0] === x + stepX && cell[1] === y + stepY);
  for (const cell of own) {
    SIDES.forEach((step, side) => {
      const ahead = [cell[0] + step[0], cell[1] + step[1]];
      const arch = moduleAt(world, ...ahead, instance.z);
      // Only the arch's open faces, not its ends
      if (!arch || arch.family !== ARCH_FAMILY || (side & 1) === (arch.rot & 1)) return;
      const span = instanceCells(arch);
      for (const end of [(side + 1) & 3, (side + 3) & 3]) {
        if (has(own, cell, SIDES[end]) || has(span, ahead, SIDES[end])) continue;
        shifts[(end - instance.rot + 4) & 3] = Math.round((archInner(span.length, formOf(world, arch), DECK_MM) - SIDE_CLEAR_MM - RAIL_MM) * 1000) / 1000;
      }
    });
  }
  return shifts.some(Boolean) ? shifts : null;
}

// Local floor strips from a hung balcony into wall faces set back from the cell edge, drawn only
export function wallFill(world, instance) {
  const pose = instancePose(instance);
  const fill = [];
  for (const { side, past, holders } of wallSides(world, instance)) {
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
  return fill;
}
