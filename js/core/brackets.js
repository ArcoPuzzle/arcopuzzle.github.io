import { ARCH_FAMILIES, archEnds, spanEnds, wallHang } from './supports.js';
import { BRIDGE_FAMILIES, CELL_MM, STORY_MM } from '../config.js';
import { SIDES, instanceCells, moduleAt, worldFromModules } from './grid.js';
import { JOINING_BRACKETS, bracketLook } from './pieces.js';
import { BUTT_SIDES, carries, holdsWall, isBracket, isHang } from './catalog.js';

// Brackets: a support fixed to a wall that carries the cell over it, one level of overhang only
export const BRACKET_LEVEL_REASON = 'Brackets must hang off something that stands on its own.';
// Draft UI copy
export const BRACKET_WALL_REASON = 'A bracket needs the side of a building to hang on';
export const BRACKET_HALF_REASON = 'At least half of this piece must rest on something other than brackets, or both of its ends must be held';
export const BRACKET_GAP_REASON = 'This piece hangs past its last bracket';
export const BRACKET_PLACE_REASON = 'Brackets only work in the Arcology';

const SPAN_CELLS_MIN = 3; // shortest wide piece that counts as a span
const NEW_ID = -1; // id of a piece not placed yet

// Cell a bracket is fixed to
export function bracketWallCell(instance) {
  const [stepX, stepY] = SIDES[(BUTT_SIDES.bracket + instance.rot) & 3];
  return [instance.x + stepX, instance.y + stepY];
}

// Module with a full wall a bracket is fixed to, or null
export function bracketHolder(world, instance) {
  const holder = moduleAt(world, ...bracketWallCell(instance), instance.z);
  return holder && holder.id !== instance.id && holdsWall(holder) && !isBracket(holder) ? holder : null;
}

// Cell and level a bracket carries
export const bracketCarries = (instance) => [instance.x, instance.y, instance.z + instance.h];

// The carried cell as a range shape in mm
export function carriedShape(instance) {
  const [x, y, z] = bracketCarries(instance);
  return { type: 'box', min: [x * CELL_MM, y * CELL_MM, z * STORY_MM], max: [(x + 1) * CELL_MM, (y + 1) * CELL_MM, (z + 1) * STORY_MM] };
}

const topsUnder = (world, instance) => instanceCells(instance).map(([x, y]) => {
  const below = instance.z > 0 ? moduleAt(world, x, y, instance.z - 1) : null;
  return below && below.id !== instance.id && below.z + below.h === instance.z ? below : null;
});

// Modules beside a piece at its own level, the ones past the given cells first
const besideOf = (world, instance, cells) => cells.map(([x, y]) => moduleAt(world, x, y, instance.z)).filter((other) => other && other.id !== instance.id && !isBracket(other));

// What holds a piece up: tops under it, arch and span ends, or the wall or group it hangs from
function holdersOf(world, instance) {
  if (instance.z === 0) return [];
  const cells = instanceCells(instance);
  if (ARCH_FAMILIES.includes(instance.family)) return besideOf(world, instance, archEnds(cells, instance.rot));
  const tops = topsUnder(world, instance);
  if (isHang(instance)) {
    const holderAt = ([x, y]) => besideOf(world, instance, [[x, y]]).find(holdsWall) || null;
    const hold = wallHang(cells, holderAt, (cell) => !!tops[cells.indexOf(cell)] && carries(tops[cells.indexOf(cell)], true));
    if (hold && hold.held) return [hold.holder, ...tops.filter(Boolean)];
  }
  const held = tops.filter(Boolean);
  // A span end over a gap hangs on the wall past it
  if (BRIDGE_FAMILIES.includes(instance.family)) for (const { end, past } of spanEnds(cells)) if (!end.some((cell) => tops[cells.findIndex((own) => own[0] === cell[0] && own[1] === cell[1])])) held.push(...besideOf(world, instance, past));
  if (held.length > 0) return held;
  return besideOf(world, instance, cells.flatMap(([x, y]) => SIDES.map(([stepX, stepY]) => [x + stepX, y + stepY])));
}

// True when a bracket stands anywhere on a piece's way down to the plinth
export function hangsOnBracket(world, instance, seen = new Set()) {
  if (isBracket(instance)) return true;
  if (seen.has(instance.id)) return false;
  seen.add(instance.id);
  return holdersOf(world, instance).some((holder) => hangsOnBracket(world, holder, seen));
}

// True for a cell between two held cells in a straight line of the piece
function betweenHeld(cells, held, [x, y]) {
  const heldAt = (ax, ay) => cells.some((cell, index) => cell[0] === ax && cell[1] === ay && held[index]);
  const own = (ax, ay) => cells.some((cell) => cell[0] === ax && cell[1] === ay);
  const reaches = ([stepX, stepY]) => {
    for (let step = 1; own(x + stepX * step, y + stepY * step); step++) if (heldAt(x + stepX * step, y + stepY * step)) return true;
    return false;
  };
  return [0, 1].some((axis) => reaches(SIDES[axis]) && reaches(SIDES[axis + 2]));
}

// True when a piece one cell wide, or a longer one, is held along both of its short ends, like a beam
function isSpan(cells, held) {
  const sizes = [0, 1].map((axis) => Math.max(...cells.map((cell) => cell[axis])) - Math.min(...cells.map((cell) => cell[axis])) + 1);
  const axis = sizes[0] >= sizes[1] ? 0 : 1;
  if (sizes[axis] < SPAN_CELLS_MIN && sizes[1 - axis] > 1) return false;
  const ends = [Math.min, Math.max].map((pick) => pick(...cells.map((cell) => cell[axis])));
  return cells.every((cell, index) => !ends.includes(cell[axis]) || held[index]);
}

// Reason a piece may not rest on the brackets under it, or ''
function restReason(world, instance, gapsOk = false) {
  const tops = topsUnder(world, instance);
  const onBrackets = tops.filter((top) => top && isBracket(top)).length;
  if (onBrackets === 0) return '';
  const real = tops.filter((top) => top && !isBracket(top));
  if (real.some((top) => hangsOnBracket(world, top))) return BRACKET_LEVEL_REASON;
  const cells = instanceCells(instance);
  const held = tops.map(Boolean);
  // Brackets go in one at a time, so a span may still be missing an end
  if (tops.length > 1 && real.length * 2 < tops.length && !isSpan(cells, held)) return BRACKET_HALF_REASON;
  return !gapsOk && cells.some((cell, index) => !held[index] && !betweenHeld(cells, held, cell)) ? BRACKET_GAP_REASON : '';
}

const fixReason = (world, bracket) => {
  const holder = bracketHolder(world, bracket);
  if (!holder) return BRACKET_WALL_REASON;
  return hangsOnBracket(world, holder) ? BRACKET_LEVEL_REASON : '';
};

// Reason a piece breaks the bracket rules where it stands, or ''
// A new piece is also refused when it would leave another bracket hanging off a bracket
export function bracketReason(world, instance, hung = false) {
  const exists = world.modules.has(instance.id);
  const bracket = isBracket(instance);
  if (!bracket && ![...world.modules.values()].some(isBracket)) return '';
  const placed = exists ? instance : { ...instance, id: NEW_ID };
  const joined = exists ? world : worldFromModules([...world.modules.values(), placed]);
  const own = bracket ? fixReason(joined, placed) : hung ? '' : restReason(joined, placed);
  if (own || exists) return own;
  const above = bracket ? moduleAt(joined, ...bracketCarries(placed)) : null;
  // Brackets under a wide piece go in one at a time
  const over = above && above.z === placed.z + placed.h ? restReason(joined, above, true) : '';
  if (over) return over;
  const others = [...world.modules.values()].filter((other) => isBracket(other) && fixReason(world, other) === '');
  return others.some((other) => fixReason(joined, other) === BRACKET_LEVEL_REASON) ? BRACKET_LEVEL_REASON : '';
}

// Sides where a haunch or corbel runs on into the one beside it: 1 local +y, 2 local -y
export function bracketJoins(world, instance) {
  if (!JOINING_BRACKETS.includes(bracketLook(instance))) return 0;
  return [1, 3].reduce((bits, side, index) => {
    const [stepX, stepY] = SIDES[(side + instance.rot) & 3];
    const other = moduleAt(world, instance.x + stepX, instance.y + stepY, instance.z);
    const joins = other && other.id !== instance.id && isBracket(other) && (other.rot & 3) === (instance.rot & 3) && JOINING_BRACKETS.includes(bracketLook(other));
    return joins ? bits | (1 << index) : bits;
  }, 0);
}

// Turns where a bracket finds a wall, the wanted one first
export const bracketTurns = (world, instance) => [0, 1, 2, 3].map((step) => (instance.rot + step) & 3).filter((rot) => bracketHolder(world, { ...instance, rot }));

// Levels where a bracket's cell is free beside a wall, low to high
export function bracketLevels(world, instance, height) {
  return Array.from({ length: height }, (unused, level) => level).filter((level) => !moduleAt(world, instance.x, instance.y, level) && bracketTurns(world, { ...instance, z: level }).length > 0);
}
