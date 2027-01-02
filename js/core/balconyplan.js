import { CELL_MM, SIDE_CLEAR_MM, CONNECTOR_CLEARANCE_MM } from '../config.js';
import { FOOTPRINTS } from './grid.js';
import { openSides } from './catalog.js';

// Cell side states: railed edge, joined to a balcony, against a wall, open edge, more of the same piece
export const [SIDE_RAIL, SIDE_JOIN, SIDE_WALL, SIDE_OPEN, SIDE_OWN] = [0, 1, 2, 3, 4];
const SIDE_BITS = 2; // bits per side in a cell's mark
const CORNER_SHIFT = 8; // corner bits start here
export const DECK_MM = 3; // balcony floor height
export const BALCONY_TOP_MM = 8.5; // balcony railing height
export const RAIL_MM = 1.6; // railing thickness
const LAP_MM = 0.25; // parts run this far into the next
const EDGE_MM = CONNECTOR_CLEARANCE_MM / 2; // a joined or walled edge behind its cell edge
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // local sides, as SIDES

// One cell's mark for the bt field: four side states and the corners filled between them
export const packCell = (sides, corners) => sides.reduce((mark, state, side) => mark | (state << (SIDE_BITS * side)), 0) | (corners.reduce((mark, on, corner) => mark | (on ? 1 << corner : 0), 0) << CORNER_SHIFT);
export const isFilled = (state) => state === SIDE_JOIN || state === SIDE_WALL || state === SIDE_OWN;
// Corner between two neighbouring sides
export const cornerOf = (side, next) => (((side + 1) & 3) === next ? side : next);

// Side states and filled corners of every cell, local
export function balconyCells(variant) {
  const cells = FOOTPRINTS[variant.fp];
  const open = variant.df && !variant.mask ? variant.trim || 0 : openSides(variant);
  return cells.map(([x, y], index) => {
    const mark = variant.bt ? variant.bt[index] : 0;
    const sides = STEPS.map(([stepX, stepY], side) => {
      if (cells.some(([otherX, otherY]) => otherX === x + stepX && otherY === y + stepY)) return SIDE_OWN;
      if (variant.bt) return (mark >> (SIDE_BITS * side)) & 3;
      return (open >> side) & 1 ? SIDE_OPEN : SIDE_RAIL;
    });
    return { x, y, sides, corners: [0, 1, 2, 3].map((corner) => ((mark >> (CORNER_SHIFT + corner)) & 1) === 1) };
  });
}

// Rectangle on a cell side: from and to along it, near and far in from the cell edge
function sideRect({ x, y }, side, from, to, near, far) {
  const [baseX, baseY] = [x * CELL_MM, y * CELL_MM];
  if (side === 0) return [baseX + CELL_MM - far, baseY + from, baseX + CELL_MM - near, baseY + to];
  if (side === 1) return [baseX + from, baseY + CELL_MM - far, baseX + to, baseY + CELL_MM - near];
  if (side === 2) return [baseX + near, baseY + from, baseX + far, baseY + to];
  return [baseX + from, baseY + near, baseX + to, baseY + far];
}

// Floor and railing rectangles of a balcony, and the spots a post lamp may stand on: railed corners, then rail ends
export function balconyPlan(variant) {
  const cells = balconyCells(variant);
  const [wide, deep] = [Math.max(...cells.map((cell) => cell.x)) + 1, Math.max(...cells.map((cell) => cell.y)) + 1].map((count) => count * CELL_MM);
  const floors = [[SIDE_CLEAR_MM, SIDE_CLEAR_MM, wide - SIDE_CLEAR_MM, deep - SIDE_CLEAR_MM]];
  const rails = [];
  const posts = [];
  const [low, high] = [SIDE_CLEAR_MM, CELL_MM - SIDE_CLEAR_MM];
  // Railings line up with an arch's opening beside them
  const shift = variant.as || [0, 0, 0, 0];
  for (const cell of cells) {
    cell.sides.forEach((state, side) => {
      const near = SIDE_CLEAR_MM + shift[side];
      if (state === SIDE_OWN) return;
      const filled = isFilled(state);
      // The sides at each end of this one, low end first
      const ends = side & 1 ? [2, 0] : [3, 1];
      const reach = ends.map((next, end) => {
        const own = cell.sides[next] === SIDE_OWN;
        const moved = own ? 0 : shift[next];
        return { next, own, corner: cell.corners[cornerOf(side, next)], at: end === 0 ? low + moved : high - moved, floorAt: end === 0 ? low : high, cellEnd: end === 0 ? 0 : CELL_MM, out: end === 0 ? -1 : 1 };
      });
      if (filled) floors.push(sideRect(cell, side, low, high, EDGE_MM, SIDE_CLEAR_MM + LAP_MM));
      if (state === SIDE_RAIL) rails.push(sideRect(cell, side, reach[0].at - (reach[0].own ? LAP_MM : 0), reach[1].at + (reach[1].own ? LAP_MM : 0), near, near + RAIL_MM));
      for (const { next, own, corner, at, floorAt, cellEnd, out } of reach) {
        const span = (from, to) => [Math.min(from, to), Math.max(from, to)];
        if (filled && corner) {
          const past = own ? cellEnd + out * LAP_MM : cellEnd - out * EDGE_MM;
          floors.push(sideRect(cell, side, ...span(floorAt - out * LAP_MM, past), EDGE_MM, SIDE_CLEAR_MM + LAP_MM));
        } else if (filled) {
          // The strip ends here: a railing across it, joined to the next one round the corner
          rails.push(sideRect(cell, side, ...span(at - out * RAIL_MM, at), EDGE_MM, SIDE_CLEAR_MM + LAP_MM));
          if (isFilled(cell.sides[next])) rails.push(sideRect(cell, side, ...span(at - out * RAIL_MM, at), SIDE_CLEAR_MM, SIDE_CLEAR_MM + RAIL_MM));
        }
        // The body runs on into the next cell past this side's strip
        if (own && !corner && (filled || state === SIDE_RAIL)) rails.push(sideRect(cell, side, ...span(at - out * LAP_MM, cellEnd + out * LAP_MM), near, near + RAIL_MM));
        if (state !== SIDE_RAIL || own) continue;
        const spot = sideRect(cell, side, ...span(at - out * RAIL_MM, at), near, near + RAIL_MM);
        posts.push({ at: [(spot[0] + spot[2]) / 2, (spot[1] + spot[3]) / 2], railed: cell.sides[next] === SIDE_RAIL ? 2 : 1 });
      }
    });
  }
  // Deck as far as light may fall on it
  const deck = floors.reduce((box, floor) => [Math.min(box[0], floor[0]), Math.min(box[1], floor[1]), Math.max(box[2], floor[2]), Math.max(box[3], floor[3])]);
  return { floors, rails, posts, deck, wide, deep };
}

// Railing spot for a lamp: a corner railed both ways first, then the one farthest along a ground direction
export function bestPost(plan, facing, place = (point) => point) {
  const ranked = plan.posts.map(({ at, railed }) => {
    const [x, y] = place([...at, BALCONY_TOP_MM]);
    return { at, railed, score: x * facing[0] + y * facing[1] };
  }).sort((first, second) => second.railed - first.railed || second.score - first.score);
  return ranked.length > 0 ? ranked[0].at : null;
}
