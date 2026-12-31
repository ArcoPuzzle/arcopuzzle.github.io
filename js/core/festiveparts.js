import { box, cyl, prism, prismX, prismY, octagon } from './kit.js';
import { boundsOf } from './facefit.js';

// Shared parts of the Frost Line festive looks (Run FL3)
export const CURB_MM = 1.2; // low plinth most festive bodies stand on
export const SINK_MM = 0.2; // details sink this far into the body
export const ROUND = 16; // facets of round parts
const SNOW_MM = 0.9; // thickness of snow lying on a roof
const DRIP_MM = 2.6; // width of one icing or snow scallop
const LIP_MM = 0.15; // roof snow reaches this far past the gable ends
const DRIP_STEP = [0, 0.09, 0.03, 0.12, 0.05]; // how much further each scallop runs down, share of the slope
const BAND_MM = 1.7; // candy stripe height
const HOOK_STEPS = 8; // segments of a cane's hook
const PORT_ZONE_MM = [3, 3.4]; // decoration keeps this far round and in front of a port
const BULB_GAP_MM = 2.7; // spacing of bulbs along a run
const BULB_MM = 0.62; // bulb radius
export const BULBS = ['festiveRed', 'candyYellow', 'leafGreen', 'candyBlue', 'candyPink']; // bulb and bauble colours in turn
export const LIT_BULBS = ['litRed', 'litYellow', 'litGreen', 'litBlue', 'litPink']; // the same bulbs, glowing without power
export const GIFTS = [['festiveRed', 'gold'], ['leafGreen', 'festiveRed'], ['candyBlue', 'trim'], ['candyPink', 'trim'], ['candyYellow', 'festiveRed'], ['candyPurple', 'gold']]; // wrapping and ribbon

// The body inside the side clear
export const inner = (kit) => [kit.clear, kit.clear, kit.W - kit.clear, kit.D - kit.clear];

// A regular outline in the plane of a face
export function ngon(centerA, centerB, radius, sides = ROUND, turn = Math.PI / 2) {
  return Array.from({ length: sides }, (unused, step) => [centerA + radius * Math.cos(turn + (step / sides) * Math.PI * 2), centerB + radius * Math.sin(turn + (step / sides) * Math.PI * 2)]);
}

// A round bar from one point to another, any direction
export function strut(from, to, radius, sides = 8) {
  const along = to.map((value, axis) => value - from[axis]);
  const length = Math.hypot(...along);
  const dir = along.map((value) => value / length);
  const help = Math.abs(dir[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const first = cross(help, dir);
  const size = Math.hypot(...first);
  const axisA = first.map((value) => value / size);
  return prism(from, axisA, cross(dir, axisA), dir, ngon(0, 0, radius, sides), 0, length);
}

// One wall: boxes and outlines placed along it, out from it and into it
export function face(side, plane) {
  const out = side === 'S' || side === 'W' ? -1 : 1;
  const flat = side === 'S' || side === 'N';
  const reach = (outMm, inMm) => [plane + out * outMm, plane - out * inMm];
  return {
    box(a0, a1, z0, z1, outMm, inMm = SINK_MM) {
      const [far, near] = reach(outMm, inMm);
      return flat ? box(a0, far, z0, a1, near, z1) : box(far, a0, z0, near, a1, z1);
    },
    poly(points, outMm, inMm = SINK_MM) {
      const [far, near] = reach(outMm, inMm);
      return flat ? prismY(points, far, near) : prismX(points, far, near);
    },
    at: (a, z, outMm) => (flat ? [a, plane + out * outMm, z] : [plane + out * outMm, a, z]),
  };
}

// True when a shape reaches into the space of a port
function coversPort(kit, shape) {
  const [round, ahead] = PORT_ZONE_MM;
  const bounds = boundsOf(shape);
  return kit.ports.some(({ position, normal }) => [0, 1, 2].every((axis) => {
    const low = normal[axis] ? Math.min(-0.5, normal[axis] * ahead) : -round;
    const high = normal[axis] ? Math.max(0.5, normal[axis] * ahead) : round;
    return bounds.max[axis] > position[axis] + low && bounds.min[axis] < position[axis] + high;
  }));
}

// One drawn ornament: meshes only, left out whole where a port sits
export function deco(kit, parts) {
  if (!kit.forms || parts.some(([, shape]) => coversPort(kit, shape))) return;
  for (const [group, shape] of parts) kit.add(group, shape);
}

// Snow lying on a flat top, drawn only, never left out for a port
export const snowCap = (kit, x0, y0, x1, y1, z, tall = 0.8) => { if (kit.forms) kit.add('snowStub', box(x0 + 0.3, y0 + 0.3, z - 0.1, x1 - 0.3, y1 - 0.3, z + tall)); };

// A gable roof over a box, its ridge along x or y, with a scalloped blanket of snow or icing
export function gable(kit, [x0, y0, x1, y1], base, top, group, { axis = 'x', snow = 'snow', cover = 0.62 } = {}) {
  const [lo, hi, from, to] = axis === 'x' ? [y0, y1, x0, x1] : [x0, x1, y0, y1];
  const sweep = axis === 'x' ? prismX : prismY;
  const mid = (lo + hi) / 2;
  const half = (hi - lo) / 2;
  const ridge = snow ? top - SNOW_MM : top;
  const pitch = (ridge - base) / half;
  kit.add(group, sweep([[lo, base], [hi, base], [mid, ridge]], from, to));
  if (!snow) return pitch;
  const count = Math.max(1, Math.round((to - from) / DRIP_MM));
  const wide = (to - from) / count;
  for (let step = 0; step < count; step++) {
    const reach = half * (cover + DRIP_STEP[step % DRIP_STEP.length]);
    const low = ridge - reach * pitch;
    kit.add(snow, sweep([[mid - reach, low - 0.3], [mid + reach, low - 0.3], [mid + reach, low + SNOW_MM], [mid, top], [mid - reach, low + SNOW_MM]], from + wide * step - (step ? 0 : LIP_MM), from + wide * (step + 1) + (step < count - 1 ? 0.05 : LIP_MM)));
  }
  return pitch;
}

// A candy cane: a striped shaft and a closed hook, one printed piece
export function cane(kit, x, y, from, top, radius, hook, axis = 'x', dir = 1) {
  const turn = top - hook - radius;
  let band = 0;
  for (let z = from; z < turn; z += BAND_MM, band++) kit.add(band % 2 ? 'snow' : 'candyRed', cyl(x, y, z, Math.min(turn, z + BAND_MM) + 0.05, radius, radius, 10));
  const [across, along] = axis === 'x' ? [y, x] : [x, y];
  const sweep = axis === 'x' ? prismY : prismX;
  for (let step = 0; step < HOOK_STEPS; step++, band++) {
    const [a, b] = [Math.PI * (1 - step / HOOK_STEPS) + 0.02, Math.PI * (1 - (step + 1) / HOOK_STEPS) - 0.02];
    const spot = (angle, reach) => [along + dir * (hook + Math.cos(angle) * reach), turn + Math.sin(angle) * reach];
    kit.add(band % 2 ? 'snow' : 'candyRed', sweep([spot(a, hook - radius), spot(a, hook + radius), spot(b, hook + radius), spot(b, hook - radius)], across - radius * 0.9, across + radius * 0.9));
  }
  const tip = along + dir * hook * 2;
  const end = axis === 'x' ? [tip, across] : [across, tip];
  kit.add(band % 2 ? 'snow' : 'candyRed', cyl(end[0], end[1], turn - radius * 1.6, turn + 0.1, radius, radius, 10));
}

// A straight striped candy column, printed
export function candyPost(kit, x, y, from, to, radius) {
  for (let z = from, band = 0; z < to; z += BAND_MM, band++) kit.add(band % 2 ? 'snow' : 'candyRed', cyl(x, y, z, Math.min(to, z + BAND_MM + 0.05), radius, radius, 10));
}

// A five pointed star outline
export const starPoints = (a, z, radius) => Array.from({ length: 10 }, (unused, step) => {
  const angle = Math.PI / 2 + (step / 10) * Math.PI * 2;
  const reach = step % 2 ? radius * 0.45 : radius;
  return [a + Math.cos(angle) * reach, z + Math.sin(angle) * reach];
});

// A gold star seen from every side; on top of a piece it is part of the body
export function star(kit, x, y, z, radius, body = false) {
  const parts = [['gold', prismY(starPoints(x, z, radius), y - 0.45, y + 0.45)], ['gold', prismX(starPoints(y, z, radius), x - 0.45, x + 0.45)]];
  if (body) for (const [group, shape] of parts) kit.add(group, shape);
  else deco(kit, parts);
}

// A fir tree in tiers with snowy tips; printed, baubles drawn
export function tree(kit, x, y, from, to, radius, { tiers = 4, baubles = true, group = 'pine' } = {}) {
  const step = (to - from) / tiers;
  for (let tier = 0; tier < tiers; tier++) {
    const low = from + step * tier;
    const wide = radius * (1 - (tier / tiers) * 0.82);
    const high = tier === tiers - 1 ? to : low + step * 1.2;
    const narrow = tier === tiers - 1 ? 0.3 : wide * 0.42;
    kit.add(group, cyl(x, y, low, high, wide, narrow, ROUND));
    if (!baubles) continue;
    const count = Math.max(4, Math.round(wide * 1.1));
    for (let index = 0; index < count; index++) {
      const angle = ((index + (tier % 2) * 0.5) / count) * Math.PI * 2;
      const size = Math.min(0.95, radius * 0.11);
      const [bx, by] = [x + Math.cos(angle) * wide * 0.93, y + Math.sin(angle) * wide * 0.93];
      deco(kit, [[BULBS[(index + tier) % BULBS.length], cyl(bx, by, low - size * 0.5, low + size * 0.5, size, size, 8)], [BULBS[(index + tier) % BULBS.length], cyl(bx, by, low + size * 0.45, low + size * 1.2, size, size * 0.4, 8)]]);
    }
  }
}

// A wrapped present with a ribbon and a bow
export function present(kit, x, y, z, wide, tall, pick = 0) {
  const [paper, ribbon] = GIFTS[pick % GIFTS.length];
  const half = wide / 2;
  deco(kit, [
    [paper, box(x - half, y - half, z - SINK_MM, x + half, y + half, z + tall)],
    [ribbon, box(x - half * 0.2, y - half - 0.12, z - SINK_MM, x + half * 0.2, y + half + 0.12, z + tall + 0.15)],
    [ribbon, box(x - half - 0.12, y - half * 0.2, z - SINK_MM, x + half + 0.12, y + half * 0.2, z + tall + 0.15)],
    [ribbon, strut([x, y, z + tall], [x - half * 0.55, y, z + tall + half * 0.5], half * 0.2, 6)],
    [ribbon, strut([x, y, z + tall], [x + half * 0.55, y, z + tall + half * 0.5], half * 0.2, 6)],
  ]);
}

// A gumdrop
export const gumdrop = (kit, x, y, z, radius, pick = 0) => deco(kit, [[BULBS[pick % BULBS.length], cyl(x, y, z - SINK_MM, z + radius * 1.3, radius, radius * 0.55, 10)]]);

// A wreath with berries and a bow on a wall
export function wreath(kit, wall, a, z, radius) {
  const parts = [];
  for (let step = 0; step < 10; step++) {
    const angle = (step / 10) * Math.PI * 2;
    parts.push([step % 2 ? 'festiveGreen' : 'leafGreen', wall.poly(octagon(a + Math.cos(angle) * radius, z + Math.sin(angle) * radius, radius * 0.36), 0.75 + (step % 2) * 0.15)]);
    if (step % 3 === 1) parts.push(['festiveRed', wall.poly(octagon(a + Math.cos(angle) * radius, z + Math.sin(angle) * radius, radius * 0.14), 1)]);
  }
  for (const dir of [-1, 1]) parts.push(['festiveRed', wall.poly([[a, z - radius], [a + dir * radius * 0.7, z - radius * 0.55], [a + dir * radius * 0.7, z - radius * 1.4]], 1)]);
  deco(kit, parts);
}

// A glowing window: pane, cross bars, a sill with snow
export function pane(kit, wall, a, z, wide, tall, { frame = 'trim', glow = 'glow', arch = false } = {}) {
  const half = wide / 2;
  const outline = (grow) => (arch
    ? [[a - half - grow, z - grow], [a + half + grow, z - grow], [a + half + grow, z + tall - half * 0.7], [a + half * 0.55, z + tall + grow], [a - half * 0.55, z + tall + grow], [a - half - grow, z + tall - half * 0.7]]
    : [[a - half - grow, z - grow], [a + half + grow, z - grow], [a + half + grow, z + tall + grow], [a - half - grow, z + tall + grow]]);
  deco(kit, [
    [frame, wall.poly(outline(0.45), 0.25)],
    [glow, wall.poly(outline(0), 0.4)],
    [frame, wall.box(a - 0.18, a + 0.18, z, z + tall - (arch ? 0.3 : 0), 0.5)],
    [frame, wall.box(a - half, a + half, z + tall * 0.5 - 0.18, z + tall * 0.5 + 0.18, 0.5)],
    ['snowStub', wall.box(a - half - 0.7, a + half + 0.7, z - 0.9, z - 0.2, 0.9)],
  ]);
}

// An arched door with a frame, a knob and a small wreath
export function door(kit, wall, a, z, wide, tall, group = 'festiveRed', frame = 'trim') {
  const half = wide / 2;
  const outline = (grow) => [[a - half - grow, z], [a + half + grow, z], [a + half + grow, z + tall - half * 0.8], [a + half * 0.5, z + tall + grow], [a - half * 0.5, z + tall + grow], [a - half - grow, z + tall - half * 0.8]];
  deco(kit, [
    [frame, wall.poly(outline(0.6), 0.3)],
    [group, wall.poly(outline(0), 0.5)],
    ['gold', wall.poly(octagon(a + half * 0.6, z + tall * 0.42, 0.32), 0.85)],
    ['leafGreen', wall.poly(octagon(a, z + tall * 0.68, Math.min(1.1, half * 0.55)), 0.75)],
    ['festiveRed', wall.poly(octagon(a, z + tall * 0.68, Math.min(0.5, half * 0.25)), 0.9)],
  ]);
}

// Coloured bulbs on a wire along a wall
export function wallLights(kit, wall, a0, a1, z, gap = BULB_GAP_MM) {
  const count = Math.max(2, Math.round((a1 - a0) / gap));
  for (let step = 0; step < count; step++) {
    const from = a0 + ((a1 - a0) / count) * step;
    const to = a0 + ((a1 - a0) / count) * (step + 1);
    const mid = (from + to) / 2;
    deco(kit, [['darkStub', wall.box(from, to, z + BULB_MM * 0.7, z + BULB_MM * 0.7 + 0.25, 0.35)], [BULBS[step % BULBS.length], wall.poly(ngon(mid, z, BULB_MM, 6), 0.85)]]);
  }
}

// Coloured bulbs on a sagging wire between two points
export function sagLights(kit, from, to, sag = 1.2, gap = BULB_GAP_MM, bulbs = BULBS) {
  const length = Math.hypot(...from.map((value, axis) => to[axis] - value));
  const count = Math.max(3, Math.round(length / gap));
  const spot = (share) => from.map((value, axis) => value + (to[axis] - value) * share - (axis === 2 ? Math.sin(share * Math.PI) * sag : 0));
  for (let step = 0; step < count; step++) {
    const mid = spot((step + 0.5) / count);
    deco(kit, [['darkStub', strut(spot(step / count), spot((step + 1) / count), 0.17, 4)], [bulbs[step % bulbs.length], cyl(mid[0], mid[1], mid[2] - BULB_MM * 1.5, mid[2] + 0.1, BULB_MM, BULB_MM * 0.6, 8)]]);
  }
}

// A ball built from three rings
export const ball = (group, x, y, z, radius) => [[group, cyl(x, y, z - radius, z - radius * 0.4, radius * 0.45, radius * 0.92, 10)], [group, cyl(x, y, z - radius * 0.42, z + radius * 0.42, radius, radius, 10)], [group, cyl(x, y, z + radius * 0.4, z + radius, radius * 0.92, radius * 0.45, 10)]];

// Small toys, each standing on z
const TOYS = {
  teddy: (x, y, z, s) => [['cookieStub', cyl(x, y, z, z + s * 1.3, s * 0.75, s * 0.6, 10)], ...ball('cookieStub', x, y, z + s * 1.75, s * 0.62), ['cookieStub', cyl(x - s * 0.5, y, z + s * 2.1, z + s * 2.55, s * 0.25, s * 0.2, 8)], ['cookieStub', cyl(x + s * 0.5, y, z + s * 2.1, z + s * 2.55, s * 0.25, s * 0.2, 8)], ['festiveRed', cyl(x, y, z + s * 1.15, z + s * 1.4, s * 0.66, s * 0.6, 10)]],
  car: (x, y, z, s) => [['candyBlue', box(x - s * 1.2, y - s * 0.65, z + s * 0.3, x + s * 1.2, y + s * 0.65, z + s * 0.95)], ['candyYellow', box(x - s * 0.5, y - s * 0.55, z + s * 0.9, x + s * 0.7, y + s * 0.55, z + s * 1.5)], ...[-0.7, 0.7].map((dx) => ['darkStub', prismY(octagon(x + s * dx, z + s * 0.38, s * 0.38), y - s * 0.75, y + s * 0.75)])],
  ball: (x, y, z, s) => [...ball('candyPink', x, y, z + s * 0.9, s * 0.9), ['trim', cyl(x, y, z + s * 0.75, z + s * 1.05, s * 0.95, s * 0.95, 10)]],
  blocks: (x, y, z, s) => [['festiveRed', box(x - s * 1.1, y - s * 0.55, z, x, y + s * 0.55, z + s * 1.1)], ['leafGreen', box(x + s * 0.05, y - s * 0.55, z, x + s * 1.15, y + s * 0.55, z + s * 1.1)], ['candyYellow', box(x - s * 0.5, y - s * 0.55, z + s * 1.05, x + s * 0.6, y + s * 0.55, z + s * 2.15)]],
  soldier: (x, y, z, s) => [['trim', cyl(x, y, z, z + s * 0.8, s * 0.42, s * 0.42, 8)], ['festiveRed', cyl(x, y, z + s * 0.75, z + s * 1.7, s * 0.55, s * 0.5, 8)], ['peach', cyl(x, y, z + s * 1.65, z + s * 2.2, s * 0.42, s * 0.42, 8)], ['darkStub', cyl(x, y, z + s * 2.15, z + s * 2.95, s * 0.5, s * 0.45, 8)], ['gold', cyl(x, y, z + s * 1.15, z + s * 1.3, s * 0.58, s * 0.58, 8)]],
  rocket: (x, y, z, s) => [['trim', cyl(x, y, z + s * 0.3, z + s * 2, s * 0.5, s * 0.5, 10)], ['festiveRed', cyl(x, y, z + s * 1.95, z + s * 2.9, s * 0.52, s * 0.08, 10)], ['candyBlue', box(x - s * 0.95, y - s * 0.12, z, x + s * 0.95, y + s * 0.12, z + s * 0.9)], ['candyBlue', box(x - s * 0.12, y - s * 0.95, z, x + s * 0.12, y + s * 0.95, z + s * 0.9)]],
};
export const TOY_KINDS = ['teddy', 'car', 'soldier', 'ball', 'rocket', 'blocks'];
export const toy = (kit, kind, x, y, z, size = 1) => deco(kit, TOYS[kind](x, y, z - 0.1, size));

// A toy guard with boots, belt, face, jaw and a tall hat
export function guard(kit, x, y, z, s, front = -1) {
  const nose = y + front * s * 0.5;
  deco(kit, [
    ['darkStub', cyl(x, y, z - 0.1, z + s * 0.5, s * 0.75, s * 0.7, 10)],
    ['trim', cyl(x, y, z + s * 0.45, z + s * 1.6, s * 0.62, s * 0.66, 10)],
    ['festiveRed', cyl(x, y, z + s * 1.55, z + s * 3.3, s * 0.8, s * 0.85, 10)],
    ['darkStub', cyl(x, y, z + s * 1.75, z + s * 2.05, s * 0.86, s * 0.86, 10)],
    ['gold', box(x - s * 0.22, y + front * s * 0.75, z + s * 1.72, x + s * 0.22, y + front * s * 0.95, z + s * 2.08)],
    ...[-1, 1].flatMap((dir) => [['festiveRed', cyl(x + dir * s * 1.02, y, z + s * 1.8, z + s * 3.2, s * 0.26, s * 0.3, 8)], ['gold', cyl(x + dir * s * 1.0, y, z + s * 3.1, z + s * 3.4, s * 0.42, s * 0.36, 8)], ['peach', cyl(x + dir * s * 1.02, y, z + s * 1.5, z + s * 1.85, s * 0.24, s * 0.24, 8)]]),
    ['peach', cyl(x, y, z + s * 3.25, z + s * 4.5, s * 0.68, s * 0.68, 12)],
    ['snowStub', box(x - s * 0.42, Math.min(nose, nose + front * s * 0.34), z + s * 3.05, x + s * 0.42, Math.max(nose, nose + front * s * 0.34), z + s * 3.55)],
    ['darkStub', box(x - s * 0.36, Math.min(nose, nose + front * s * 0.26), z + s * 3.55, x + s * 0.36, Math.max(nose, nose + front * s * 0.26), z + s * 3.72)],
    ...[-0.25, 0.25].map((dx) => ['darkStub', box(x + s * dx - s * 0.09, Math.min(nose, nose + front * s * 0.24), z + s * 4.05, x + s * dx + s * 0.09, Math.max(nose, nose + front * s * 0.24), z + s * 4.28)]),
    ['darkStub', cyl(x, y, z + s * 4.45, z + s * 6, s * 0.76, s * 0.82, 12)],
    ['gold', cyl(x, y, z + s * 4.5, z + s * 4.75, s * 0.8, s * 0.8, 12)],
    ['festiveRed', cyl(x, y + front * s * 0.72, z + s * 5.2, z + s * 6.7, s * 0.14, s * 0.24, 6)],
  ]);
}

// A reindeer's head and neck, facing out along y
export function deerHead(kit, x, y, z, s, red = false, dir = -1) {
  const brow = [x, y + dir * s * 0.9, z + s * 1.5];
  deco(kit, [
    ['cookieStub', strut([x, y, z], brow, s * 0.5, 8)],
    ['cookieStub', strut([x, y + dir * s * 0.7, z + s * 1.55], [x, y + dir * s * 2.1, z + s * 1.15], s * 0.48, 8)],
    [red ? 'festiveRed' : 'darkStub', strut([x, y + dir * s * 2, z + s * 1.25], [x, y + dir * s * 2.4, z + s * 1.2], s * (red ? 0.32 : 0.24), 8)],
    ...[-1, 1].flatMap((side) => {
      const root = [x + side * s * 0.25, brow[1], brow[2] + s * 0.3];
      const bend = [x + side * s * 0.95, brow[1] - dir * s * 0.2, brow[2] + s * 1.1];
      return [
        ['trim', strut(root, bend, s * 0.13, 5)],
        ['trim', strut(bend, [bend[0] + side * s * 0.1, bend[1], bend[2] + s * 0.8], s * 0.11, 5)],
        ['trim', strut([(root[0] + bend[0]) / 2, root[1], (root[2] + bend[2]) / 2], [(root[0] + bend[0]) / 2, root[1], bend[2] + s * 0.4], s * 0.1, 5)],
        ['darkStub', strut([x + side * s * 0.42, brow[1] + dir * s * 0.25, brow[2] + s * 0.2], [x + side * s * 0.52, brow[1] + dir * s * 0.25, brow[2] + s * 0.2], s * 0.12, 6)],
      ];
    }),
  ]);
}

const SWIRL = { arms: 6, turn: 1.15, steps: 6 }; // peppermint: red arms, how far each turns on its way out in radians, points along an arm
// A peppermint sweet on a wall: a white round with curved red stripes from its middle to its edge
export function peppermint(kit, wall, a, z, radius, group = 'festiveRed') {
  const parts = [['snowStub', wall.poly(ngon(a, z, radius, 20), 0.45)]];
  const half = Math.PI / SWIRL.arms / 2;
  for (let arm = 0; arm < SWIRL.arms; arm++) {
    const start = (arm / SWIRL.arms) * Math.PI * 2;
    const spot = (share, dir) => {
      const angle = start + share * SWIRL.turn + dir * half;
      const reach = radius * (0.06 + share * 0.94);
      return [a + Math.cos(angle) * reach, z + Math.sin(angle) * reach];
    };
    // One band at a time keeps every outline simple
    for (let step = 0; step < SWIRL.steps; step++) {
      const [from, to] = [step / SWIRL.steps, (step + 1) / SWIRL.steps];
      parts.push([group, wall.poly([spot(from, -1), spot(to, -1), spot(to, 1), spot(from, 1)], 0.65)]);
    }
  }
  deco(kit, parts);
}

// The same sweet lying flat as a roof: a white round with curved red stripes over its top and down its side
export function peppermintRoof(kit, x, y, from, top, radius) {
  const lip = radius * 0.92;
  kit.add('snow', cyl(x, y, from, top - 0.9, radius, radius, 36));
  kit.add('snow', cyl(x, y, top - 0.95, top - 0.3, radius, lip, 36));
  const flat = (points, low, high) => prism([x, y, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], points, low, high);
  const half = Math.PI / SWIRL.arms / 2;
  for (let arm = 0; arm < SWIRL.arms; arm++) {
    const start = (arm / SWIRL.arms) * Math.PI * 2;
    const spot = (angle, reach) => [Math.cos(angle) * reach, Math.sin(angle) * reach];
    for (let step = 0; step < SWIRL.steps; step++) {
      const [a, b] = [step / SWIRL.steps, (step + 1) / SWIRL.steps];
      const at = (share, dir) => spot(start + share * SWIRL.turn + dir * half, lip * (0.05 + share * 0.95));
      deco(kit, [['festiveRed', flat([at(a, -1), at(b, -1), at(b, 1), at(a, 1)], top - 0.6, top)]]);
    }
    const end = start + SWIRL.turn;
    const rim = [-1, -0.33, 0.33, 1].map((dir) => end + dir * half);
    deco(kit, [['festiveRed', flat([...rim.map((angle) => spot(angle, radius * 1.025)), ...rim.map((angle) => spot(angle, radius * 0.9)).reverse()], from + 0.1, top - 0.25)]]);
  }
}
