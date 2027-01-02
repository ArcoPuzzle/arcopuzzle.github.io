import { CELL_MM, PIPE_CUT_MM, PIPE_RADIUS_MM, PIVOT_OFF_MM, SERVICE_PASS_BENDS } from '../config.js';
import { instancePose, poseApply } from './grid.js';
import { isServicePiece, isServiceWall } from './catalog.js';
import { toLocal } from './strings.js';
import { openingsOf, FLOOR_FACES_MM, WALL_FACES_MM } from './servicepieces.js';

// Lines through service walls and floors: where a line may cross, and what a crossing costs
const FACE_TOL_MM = PIVOT_OFF_MM + 0.3; // a bend this close to a face sits on it
const EDGE_TOL_MM = PIPE_CUT_MM; // a line may graze an opening's edge this far
const KEEP_IN_MM = PIPE_RADIUS_MM + 0.25; // a clicked point keeps this far inside the opening
const CLICK_PAD_MM = 0.8; // a click this far outside an opening still counts
const NEAR_OPENINGS = 4; // other openings of a grille tried after the clicked one

const facesOf = (instance) => (isServiceWall(instance) ? WALL_FACES_MM : FLOOR_FACES_MM);
// Local axis a line crosses the piece along: a wall's depth, a floor's height
const acrossOf = (instance) => (isServiceWall(instance) ? 1 : 2);
// Local point in the opening's own plane
const planeOf = (instance, local) => (isServiceWall(instance) ? [local[0], local[2]] : [local[0], local[1]]);
const within = ([low, base, high, top], [along, up], pad) => along >= low - pad && along <= high + pad && up >= base - pad && up <= top + pad;
const openingAt = (instance, spot, pad) => openingsOf(instance).find(({ rect }) => within(rect, spot, pad)) || null;

const known = new WeakMap();
// Service pieces of a structure context
export function serviceIn(context) {
  if (!context.byId) return [];
  if (!known.has(context)) known.set(context, [...context.byId.values()].filter(isServicePiece));
  return known.get(context);
}

const worldAt = (instance, local) => poseApply(instancePose(instance), ...local);
const localAt = (instance, across, [along, up]) => (isServiceWall(instance) ? [along, across, up] : [along, up, across]);

// Outlines of a piece's openings on one face, in world mm
export const openingOutlines = (instance, face) => openingsOf(instance).map(({ rect: [low, base, high, top] }) => {
  const across = facesOf(instance)[face] + (face ? 1 : -1) * EDGE_TOL_MM;
  return [[low, base], [high, base], [high, top], [low, top]].map((spot) => worldAt(instance, localAt(instance, across, spot)));
});

// Where a segment crosses the middle of a service piece, or null
function crossing(instance, from, to) {
  const axis = acrossOf(instance);
  const [start, end] = [toLocal(instance, from), toLocal(instance, to)];
  const [low, high] = facesOf(instance);
  const middle = (low + high) / 2;
  if ((start[axis] - middle) * (end[axis] - middle) >= 0) return null;
  const share = (middle - start[axis]) / (end[axis] - start[axis]);
  const local = start.map((value, index) => value + (end[index] - value) * share);
  const spot = planeOf(instance, local);
  if (![...spot].every((value) => value >= 0 && value <= CELL_MM)) return null;
  return { instance, spot, opening: openingAt(instance, spot, EDGE_TOL_MM) };
}
export const crossingsOf = (context, from, to) => serviceIn(context).map((instance) => crossing(instance, from, to)).filter(Boolean);

// Face of a service piece a point sits on over an opening: {instance, face, opening}, or null
export function passPoint(context, point) {
  for (const instance of serviceIn(context)) {
    const local = toLocal(instance, point);
    const face = facesOf(instance).findIndex((value) => Math.abs(local[acrossOf(instance)] - value) <= FACE_TOL_MM);
    const opening = face < 0 ? null : openingAt(instance, planeOf(instance, local), EDGE_TOL_MM);
    if (opening) return { instance, face, opening };
  }
  return null;
}

// True when a segment leaves an opening straight on, not along the face
export function straightOut(context, from, to) {
  const pass = passPoint(context, from);
  if (!pass) return false;
  const [start, end] = [toLocal(pass.instance, from), toLocal(pass.instance, to)];
  const step = end.map((value, axis) => Math.abs(value - start[axis]));
  return step[acrossOf(pass.instance)] === Math.max(...step);
}

// Bends of a line: each opening it goes through costs a set number, the points either side of it nothing more
export function lineBends(context, points) {
  const plain = Math.max(0, points.length - 2);
  if (serviceIn(context).length === 0) return plain;
  const spared = new Set();
  let passes = 0;
  for (let index = 1; index < points.length; index++) {
    for (const { instance } of crossingsOf(context, points[index - 1], points[index])) {
      passes++;
      for (const at of [index - 1, index]) {
        if (at === 0 || at === points.length - 1) continue;
        const local = toLocal(instance, points[at]);
        const onFace = facesOf(instance).some((value) => Math.abs(local[acrossOf(instance)] - value) <= FACE_TOL_MM);
        if (onFace && openingAt(instance, planeOf(instance, local), EDGE_TOL_MM)) spared.add(at);
      }
    }
  }
  return plain - spared.size + passes * SERVICE_PASS_BENDS;
}

// Nearest opening a pointer ray meets on a face it can see: {instance, face, spot, opening, reach}, or null
export function openingOnRay(context, { origin, direction }) {
  let best = null;
  for (const instance of serviceIn(context)) {
    const axis = acrossOf(instance);
    const [start, ahead] = [toLocal(instance, origin), toLocal(instance, origin.map((value, index) => value + direction[index]))];
    const step = ahead.map((value, index) => value - start[index]);
    facesOf(instance).forEach((value, face) => {
      if (face ? step[axis] >= 0 : step[axis] <= 0) return;
      const reach = (value - start[axis]) / step[axis];
      if (reach <= 0 || (best && reach >= best.reach)) return;
      const spot = planeOf(instance, start.map((from, index) => from + step[index] * reach));
      const opening = openingAt(instance, spot, CLICK_PAD_MM);
      if (opening) best = { instance, face, spot, opening, reach };
    });
  }
  return best;
}

// World point just outside an opening, kept clear of its edges
export function openingPoint(instance, face, spot, opening, off) {
  const [low, base, high, top] = opening.rect;
  const keep = (value, from, to) => {
    const margin = Math.min(KEEP_IN_MM, (to - from) / 2);
    return Math.max(from + margin, Math.min(to - margin, value));
  };
  const across = facesOf(instance)[face] + (face ? off : -off);
  return worldAt(instance, localAt(instance, across, [keep(spot[0], low, high), keep(spot[1], base, top)]));
}

const gapTo = ([low, base, high, top], [along, up]) => Math.hypot(Math.max(low - along, 0, along - high), Math.max(base - up, 0, up - top));

// Ways a click on an opening goes through it, best first, each as the points it adds:
// by the clicked opening first, then the rest of its grille, nearest the line first
// none when the line has just come through that grille
export function openingRoutes(context, hit, points, off) {
  const { instance, opening } = hit;
  const last = points[points.length - 1];
  const before = points[points.length - 2];
  const here = before ? passPoint(context, last) : null;
  if (here && here.instance.id === instance.id && here.opening.group === opening.group && crossingsOf(context, before, last).some((entry) => entry.instance.id === instance.id)) return [];
  const local = toLocal(instance, last);
  const spot = planeOf(instance, local);
  const [low, high] = facesOf(instance);
  const near = local[acrossOf(instance)] > (low + high) / 2 ? 1 : 0;
  const rest = openingsOf(instance).filter((other) => other.group === opening.group && other !== opening).sort((first, second) => gapTo(first.rect, spot) - gapTo(second.rect, spot));
  const through = (other, wanted) => {
    const [enter, leave] = [near, 1 - near].map((face) => openingPoint(instance, face, wanted, other, off));
    // Already in line with the opening: one straight run
    return gapTo(other.rect, spot) === 0 ? [[leave], [enter, leave]] : [[enter, leave], [leave]];
  };
  return [...through(opening, spot), ...through(opening, hit.spot), ...rest.slice(0, NEAR_OPENINGS).flatMap((other) => through(other, spot))];
}
