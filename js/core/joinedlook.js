import { CELL_MM, STORY_MM, CONNECTOR_CLEARANCE_MM, AMENITY_REACH_MM } from '../config.js';
import { FOOTPRINTS, SIDES, instanceCells, instancePose, moduleAt, poseUndo } from './grid.js';
import { AMENITY_IDS, OPEN_SIDE_FAMILIES } from './catalog.js';
import { box, inBox } from './kit.js';

// A joined piece is drawn as it stands alone, less what its neighbours cover
const FULL_MASK = 15; // every side a facade
const FLAT_MM = 0.9; // flat details kept beside an open neighbour stand out less than this
const PAST_MM = 1; // covers run this far past the farthest part
const CELL_BITS = 3; // bits per cell coordinate in a cover code
const WALL_MM = CONNECTOR_CLEARANCE_MM / 2; // wall face behind its cell edge

// Platforms that open toward a wall keep their fit; a lookout is an amenity and looks the same
const opensToWall = (variant) => OPEN_SIDE_FAMILIES.includes(variant.family) && !AMENITY_IDS.includes(variant.family);

// Cells and stories past a piece's sides that a neighbour fills, local; isOpen: a neighbour with no full wall
export function coversOf(world, instance, top, isOpen = () => false) {
  const pose = instancePose(instance);
  const codes = new Set();
  for (const [x, y] of instanceCells(instance)) {
    for (const [stepX, stepY] of SIDES) {
      for (let level = instance.z; level <= top; level++) {
        const other = moduleAt(world, x + stepX, y + stepY, level);
        if (!other || other.id === instance.id) continue;
        const [localX, localY] = poseUndo(pose, (x + stepX + 0.5) * CELL_MM, (y + stepY + 0.5) * CELL_MM).map((value) => Math.floor(value / CELL_MM) + 1);
        codes.add((((((level - instance.z) << CELL_BITS) | localY) << CELL_BITS) | localX) * 2 + (isOpen(other) ? 1 : 0));
      }
    }
  }
  return [...codes].sort((first, second) => first - second);
}

// The piece with every face drawn
export function wholeLook(variant) {
  const { trim = 0, cv, ...whole } = variant;
  if (opensToWall(variant)) return { ...variant, mask: variant.mask || ~trim & FULL_MASK };
  return { ...whole, mask: variant.mask || FULL_MASK };
}

// Boxes a neighbour covers, in the piece's own mm
export function coverBoxes(variant) {
  if (!variant.trim || opensToWall(variant)) return [];
  const cells = FOOTPRINTS[variant.fp];
  const own = (x, y) => cells.some((cell) => cell[0] === x && cell[1] === y);
  if (variant.cv) {
    return variant.cv.map((code) => {
      const at = code >> 1;
      const mask = (1 << CELL_BITS) - 1;
      const [x, y, level] = [(at & mask) - 1, ((at >> CELL_BITS) & mask) - 1, at >> (CELL_BITS * 2)];
      // Toward the piece the cover meets its wall, or stops short of flat details
      const grow = code & 1 ? -FLAT_MM : WALL_MM;
      const toward = SIDES.map(([stepX, stepY]) => (own(x + stepX, y + stepY) ? grow : 0));
      return box(x * CELL_MM - toward[2], y * CELL_MM - toward[3], level * STORY_MM, (x + 1) * CELL_MM + toward[0], (y + 1) * CELL_MM + toward[1], (level + 1) * STORY_MM);
    });
  }
  // Sides named without their cells are covered from end to end
  const reach = AMENITY_REACH_MM + PAST_MM;
  const width = (Math.max(...cells.map((cell) => cell[0])) + 1) * CELL_MM;
  const depth = (Math.max(...cells.map((cell) => cell[1])) + 1) * CELL_MM;
  const [low, high] = [-PAST_MM, (variant.h + 2) * STORY_MM];
  return [
    box(width - WALL_MM, -reach, low, width + reach, depth + reach, high),
    box(-reach, depth - WALL_MM, low, width + reach, depth + reach, high),
    box(-reach, -reach, low, WALL_MM, depth + reach, high),
    box(-reach, -reach, low, width + reach, WALL_MM, high),
  ].filter((unused, side) => (variant.trim >> side) & 1);
}

// True when a local point is covered
export const isCovered = (boxes, point) => boxes.some((shape) => inBox(shape, point));
