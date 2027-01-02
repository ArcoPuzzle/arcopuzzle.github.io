import { ARCH_FAMILIES, WALL_SPAN_FAMILIES, archEnds, sidePairs, spanEnds } from './supports.js';
import { CELL_MM, STORY_MM } from '../config.js';
import { SIDES, instanceCells, moduleAt } from './grid.js';
import { BUTT_SIDES, isBracket, isDocked, isHang, isProp, isServiceFloor, sideType } from './catalog.js';
import { bracketHolder, bracketWallCell, hangsOnBracket } from './brackets.js';
import { CLIMB_FAMILIES, LEAN_FAMILIES, beyond, runMeets, walkableAt, wallAt } from './climbs.js';
import { archWall, placementOf, sideHolds, spanHolds, supportsUnder, wallHold } from './placement.js';

// What a held piece needs from other pieces, as the cells that must be filled
// Every piece that needs another one has a rule here (pinned by tests/needs.test.js)
const PAD_MM = 0.4; // need boxes stand this far off the piece they cover

const need = (x, y, z, met) => ({ cell: [x, y, z], met: !!met });
const sharesCell = (cells, x, y) => cells.some((cell) => cell[0] === x && cell[1] === y);

// A top under each cell
function floorNeeds(world, instance, cells = instanceCells(instance)) {
  if (instance.z === 0) return [];
  const own = instanceCells(instance);
  const supports = supportsUnder(world, instance);
  return cells.map(([x, y]) => need(x, y, instance.z - 1, supports[own.findIndex((cell) => cell[0] === x && cell[1] === y)]));
}

function bracketNeeds(world, instance) {
  const holder = bracketHolder(world, instance);
  return [need(...bracketWallCell(instance), instance.z, holder && !hangsOnBracket(world, holder))];
}

const archNeeds = (world, instance) => archEnds(instanceCells(instance), instance.rot).map(([x, y]) => need(x, y, instance.z, archWall(world, instance, [x, y])));

// A floor to step onto at a level: the piece under it, or an open platform at it
function landingNeeds(world, instance, side, level, up, freeBuild) {
  return beyond(instance, side).flatMap(([x, y]) => {
    const met = walkableAt(world, x, y, level, instance.id, freeBuild) || runMeets(world, instance, x, y, level, up);
    const under = level > 0 ? moduleAt(world, x, y, level - 1) : null;
    if (level === 0 && met) return [];
    return [need(x, y, level === 0 || (met && !under) ? level : level - 1, met)];
  });
}

function climbNeeds(world, instance, freeBuild) {
  const toward = (BUTT_SIDES[instance.family] + instance.rot) & 3;
  const foot = instance.z === 0 ? [] : landingNeeds(world, instance, (toward + 2) & 3, instance.z, false, freeBuild);
  return [...landingNeeds(world, instance, toward, instance.z + instance.h, true, freeBuild), ...foot, ...floorNeeds(world, instance)];
}

// The building a strut or buttress leans on; by free build a prop stands alone
function leanNeeds(world, instance, freeBuild) {
  if (freeBuild && isProp(instance)) return floorNeeds(world, instance);
  const contact = beyond(instance, (BUTT_SIDES[instance.family] + instance.rot) & 3);
  const top = instance.z + instance.h - 1;
  const levels = instance.family === 'buttress' ? Array.from({ length: instance.h }, (unused, step) => instance.z + step) : [top];
  const propped = (x, y) => instance.family !== 'buttress' && moduleAt(world, x, y, top + 1);
  return [...contact.flatMap(([x, y]) => levels.map((level) => need(x, y, level, wallAt(world, x, y, level, instance.id) || propped(x, y)))), ...floorNeeds(world, instance)];
}

// Something under it, else a full piece on two opposite sides
function serviceFloorNeeds(world, instance) {
  const under = floorNeeds(world, instance);
  if (under.every((entry) => entry.met)) return under;
  if (sideHolds(world, instance)) {
    const held = sideHolds(world, instance).map((holder) => holder.id);
    const pair = sidePairs(instanceCells(instance)).find((cells) => cells.every(([x, y], index) => (moduleAt(world, x, y, instance.z) || {}).id === held[index]));
    return pair.map(([x, y]) => need(x, y, instance.z, true));
  }
  const count = (cells) => cells.filter(([x, y]) => moduleAt(world, x, y, instance.z)).length;
  const pairs = sidePairs(instanceCells(instance)).sort((first, second) => count(second) - count(first));
  return pairs[0].map(([x, y]) => need(x, y, instance.z, moduleAt(world, x, y, instance.z)));
}

// The wall a balcony hangs on, else a roof under each cell
function hangNeeds(world, instance) {
  const hold = wallHold(world, instance);
  if (!hold) return floorNeeds(world, instance);
  const cells = instanceCells(instance);
  const beside = cells.flatMap(([x, y]) => SIDES.map(([stepX, stepY]) => [x + stepX, y + stepY, x, y])).filter(([x, y]) => !sharesCell(cells, x, y) && (moduleAt(world, x, y, instance.z) || {}).id === hold.holder.id);
  const wall = beside.map(([x, y]) => need(x, y, instance.z, true));
  // Pointing out, the cells by the wall need a support too
  return hold.out ? [...wall, ...floorNeeds(world, instance, beside.map(([, , x, y]) => [x, y]))] : wall;
}

// Both dock faces of a docked bridge
function dockNeeds(world, instance) {
  const cells = instanceCells(instance);
  return cells.flatMap(([x, y]) => SIDES.flatMap(([stepX, stepY], side) => {
    if (sideType(instance, side) !== 'plug' || sharesCell(cells, x + stepX, y + stepY)) return [];
    const other = moduleAt(world, x + stepX, y + stepY, instance.z);
    return [need(x + stepX, y + stepY, instance.z, other && other.z === instance.z && sideType(other, (side + 2) & 3) === 'dock')];
  }));
}

// Each end of a span on a top, or in the Arcology against a wall
function spanNeeds(world, instance, arcology) {
  if (instance.z === 0) return [];
  const holds = spanHolds(world, instance);
  const walls = arcology && WALL_SPAN_FAMILIES.includes(instance.family);
  return spanEnds(instanceCells(instance)).flatMap(({ end, past }, index) => {
    const hold = holds[index];
    if (hold.kind === 'wall' && walls) return past.filter(([x, y]) => (moduleAt(world, x, y, instance.z) || {}).id === hold.id).map(([x, y]) => need(x, y, instance.z, true));
    const under = floorNeeds(world, instance, end);
    return hold.kind === 'floor' ? under.filter((entry) => entry.met) : under;
  });
}

// Cells a piece needs filled where it is held: [{cell: [x, y, z], met}], none when it can stand alone
export function needsOf(world, instance, { arcology = false, freeBuild = false } = {}) {
  if (isBracket(instance)) return bracketNeeds(world, instance);
  if (ARCH_FAMILIES.includes(instance.family)) return archNeeds(world, instance);
  if (CLIMB_FAMILIES.includes(instance.family)) return climbNeeds(world, instance, freeBuild);
  if (LEAN_FAMILIES.includes(instance.family)) return leanNeeds(world, instance, freeBuild);
  if (isServiceFloor(instance)) return serviceFloorNeeds(world, instance);
  if (isHang(instance)) return hangNeeds(world, instance);
  if (isDocked(instance)) return dockNeeds(world, instance);
  if (placementOf(instance) === 'Spanning') return spanNeeds(world, instance, arcology);
  return [];
}

// Needs as highlight boxes in mm: green when met, red when missing
export const needShapes = (needs) => needs.map(({ cell: [x, y, z], met }) => ({
  type: 'box',
  tone: met ? 'want' : 'hate',
  min: [x * CELL_MM - PAD_MM, y * CELL_MM - PAD_MM, z * STORY_MM - (z > 0 ? PAD_MM : 0)],
  max: [(x + 1) * CELL_MM + PAD_MM, (y + 1) * CELL_MM + PAD_MM, (z + 1) * STORY_MM + PAD_MM],
}));
