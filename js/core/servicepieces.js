import { ARCOLOGY_BASIC, CELL_MM, GRATE_FINENESS, SIDE_CLEAR_MM, STORY_MM } from '../config.js';
import { box, prismY } from './kit.js';
import { isServicePiece } from './catalog.js';

// Service wall and service floor: plain concrete with openings that lines pass through
// Skin names in lg order from 1; 0 or none is the default look
export const SERVICE_SKINS = {
  servicewall: ['sleeves', 'grille', 'breeze', 'brick'],
  servicefloor: ['edgeslot', 'doubleslot', 'sidegrille', 'fullgrate'],
};
const DEFAULT_LOOK = 'plain';
const SKIN_SEEDS = [9101, 9102, 9103, 9104]; // design seed a saved skin carries, in skin order

// All sizes in mm
const FLOOR_THICK_MM = 9; // service floor slab
export const WALL_FACES_MM = [0, CELL_MM]; // wall cube faces with openings
export const FLOOR_FACES_MM = [STORY_MM - FLOOR_THICK_MM, STORY_MM]; // floor underside and top, at the top of its cell
const DUCT_MM = [2, 0.5]; // duct start behind a face, its lining
const SCREEN_MM = 4; // breeze block depth on each face
const CUT_MM = 1; // cuts run this far past a face
const SINK = 0.25; // parts sunk into what holds them
const SQUARE_MM = [9, 1.5, 16, 8.5]; // default wall opening
const SLEEVE_AT_MM = [5.6, 10.2, 14.8, 19.4]; // sleeve centres along the wall
const SLEEVE_MM = [5, 2.1, 1.7, 0.8]; // sleeve height, outer and inner radius, reach past the wall
const SLEEVE_SIDES = 16; // facets on a sleeve
const SLEEVE_CLEAR_MM = 1.2; // half width of the clear square in a sleeve
const STRIP_MM = [2.5, 1.5, 22.5, 7.5]; // louvred strip along the bottom
const BLOCKS = 4; // breeze blocks across and up
const BLOCK_MM = [5.6, 0.8]; // breeze block size, its shell
const BLOCK_JOINT_MM = [0.3, 0.35]; // joint width and depth between blocks
const BRICK_MM = [6.25, 2.5]; // brick length and course height
const BRICK_JOINT_MM = [0.35, 0.35]; // brick joint width and depth
const MORTAR_IN_MM = 0.08; // drawn mortar sits this far behind the brick face
const VENT_MM = [8.75, 2.5, 16.25, 10]; // brick wall vent, three courses tall
const LOUVRE_MM = [1.5, 0.5, 1.1]; // louvre pitch, blade thickness, blade depth
const FRAME_MM = [0.6, 0.45]; // opening frame width and reach past the face
const GRATE_MM = [17, 9.5, 23, 15.5]; // default floor grate, near one edge
const SLOT_MM = [3.5, 2, 2.5]; // slot width, gap to the edge, gap to each end
const SIDE_SHARE = 1 / 3; // share of the slab that is grille
const BORDER_MM = 2; // concrete left round the big grilles
const BAR_MM = [2.4, 0.5, 0.6, 0.25]; // grate bar pitch, width, depth, drop below the top; open enough to see what stands under
const TIE_MM = [6, 0.6]; // cross bar pitch and width
const FINE_WIDTH = 0.6; // bar width at double fineness, share of the plain width
const PRINT_RIM_MM = 1; // printed concrete left round an opening at the sides

// Skin a piece shows: 0 the default, 1 and up by SERVICE_SKINS; its pick first, else its design's seed
export function serviceSkinOf(worn) {
  if (!isServicePiece(worn)) return 0;
  if (Number.isInteger(worn.lg)) return worn.lg >= 1 && worn.lg <= SERVICE_SKINS[worn.family].length ? worn.lg : 0;
  return SKIN_SEEDS.indexOf(worn.ws ?? worn.lk ?? worn.sk ?? worn.seed) + 1;
}
const lookOf = (worn) => SERVICE_SKINS[worn.family][serviceSkinOf(worn) - 1] || DEFAULT_LOOK;

// Skin pick a saved design stands for
export const designPick = (design) => SKIN_SEEDS.indexOf(design.seed >>> 0) + 1;

// Seed a saved copy of the look carries
export function serviceSeed(worn) {
  const skin = serviceSkinOf(worn);
  return skin > 0 ? SKIN_SEEDS[skin - 1] : ARCOLOGY_BASIC.find((entry) => entry.family === worn.family).seed;
}

// The skin pick a plan keeps with a piece, since lines need to know where its openings are
export const servicePick = (piece) => {
  const family = piece.family || String(piece.key).split(':')[0];
  return SERVICE_SKINS[family] && Number.isInteger(piece.lg) && piece.lg > 0 ? { lg: piece.lg } : {};
};

const slotAt = (low) => [low, SLOT_MM[2], low + SLOT_MM[0], CELL_MM - SLOT_MM[2]];
const FAR_SLOT = CELL_MM - SLOT_MM[1] - SLOT_MM[0]; // low edge of the slot by the far side
const BLOCK_EDGE = (CELL_MM - BLOCKS * BLOCK_MM[0]) / 2; // even margin round the breeze blocks
const blockHoles = Array.from({ length: BLOCKS * BLOCKS }, (unused, index) => {
  const [low, base] = [index % BLOCKS, Math.floor(index / BLOCKS)].map((step) => BLOCK_EDGE + step * BLOCK_MM[0] + BLOCK_MM[1]);
  const wide = BLOCK_MM[0] - BLOCK_MM[1] * 2;
  return [low, base, low + wide, base + wide];
});

// Openings per look as clear rectangles: along and up for a wall, along and across for a floor
// Openings with the same group count as one grille
const only = (...rects) => rects.map((rect) => ({ rect, group: 0 }));
const OPENINGS = {
  servicewall: {
    plain: only(SQUARE_MM),
    sleeves: only(...SLEEVE_AT_MM.map((at) => [at - SLEEVE_CLEAR_MM, SLEEVE_MM[0] - SLEEVE_CLEAR_MM, at + SLEEVE_CLEAR_MM, SLEEVE_MM[0] + SLEEVE_CLEAR_MM])),
    grille: only(STRIP_MM),
    breeze: only(...blockHoles),
    brick: only(VENT_MM),
  },
  servicefloor: {
    plain: only(GRATE_MM),
    edgeslot: only(slotAt(FAR_SLOT)),
    doubleslot: [slotAt(SLOT_MM[1]), slotAt(FAR_SLOT)].map((rect, group) => ({ rect, group })),
    sidegrille: only([CELL_MM - BORDER_MM - CELL_MM * SIDE_SHARE, BORDER_MM, CELL_MM - BORDER_MM, CELL_MM - BORDER_MM]),
    fullgrate: only([BORDER_MM, BORDER_MM, CELL_MM - BORDER_MM, CELL_MM - BORDER_MM]),
  },
};
export const openingsOf = (worn) => OPENINGS[worn.family][lookOf(worn)];

// Drawn metal over an opening: lines pass it, prints leave it out
const metal = (kit, group, shape) => kit.add(group, shape, { pass: true });

// Cube faces as built: the full cell on screen, clear of rails in print
const facesAt = (kit) => [sideGap(kit), CELL_MM - sideGap(kit)];

// Joints on the two faces with openings, or on all four sides
function joint(kit, [from, z0, to, z1], depth, round = true) {
  const [front, back] = facesAt(kit);
  for (const [low, high] of [[front - CUT_MM, front + depth], [back - depth, back + CUT_MM]]) {
    kit.cut(box(from, low, z0, to, high, z1));
    if (round) kit.cut(box(low, from, z0, high, to, z1));
  }
}

// Dark duct from behind one face to behind the other, drawn only
function duct(kit, [x0, z0, x1, z1], start = DUCT_MM[0]) {
  if (!kit.dress) return;
  const [front, back] = facesAt(kit);
  const [low, high] = [front + start, back - start];
  const wall = DUCT_MM[1];
  kit.cut(box(x0 - wall, low, z0 - wall, x1 + wall, high, z1 + wall));
  metal(kit, 'darkStub', box(x0 - wall - SINK, low, z0 - wall - SINK, x1 + wall + SINK, high, z0));
  metal(kit, 'darkStub', box(x0 - wall - SINK, low, z1, x1 + wall + SINK, high, z1 + wall + SINK));
  metal(kit, 'darkStub', box(x0 - wall - SINK, low, z0, x0, high, z1));
  metal(kit, 'darkStub', box(x1, low, z0, x1 + wall + SINK, high, z1));
}

// Mortar in a joint on all four sides, so no lit ledge shows in the groove; drawn only
function mortar(kit, [from, z0, to, z1], depth) {
  if (!kit.dress) return;
  const [front, back] = facesAt(kit).map((face, index) => face + (index ? -MORTAR_IN_MM : MORTAR_IN_MM));
  const [start, end] = [Math.max(from, front), Math.min(to, back)];
  const top = Math.min(z1, kit.H);
  for (const [low, high] of [[front, front + depth], [back - depth, back]]) {
    metal(kit, 'damp1', box(start, low, z0, end, high, top));
    metal(kit, 'damp1', box(low, start, z0, high, end, top));
  }
}

// Frame and blades over an opening, on both wall faces
function louvre(kit, [x0, z0, x1, z1]) {
  const [front, back] = facesAt(kit);
  const [pitch, thick, deep] = LOUVRE_MM;
  const [wide, out] = FRAME_MM;
  for (const [low, high, face] of [[front - out, front + deep, 1], [back - deep, back + out, -1]]) {
    metal(kit, 'steelStub', box(x0 - wide, low, z0 - wide, x1 + wide, high, z0 + SINK));
    metal(kit, 'steelStub', box(x0 - wide, low, z1 - SINK, x1 + wide, high, z1 + wide));
    metal(kit, 'steelStub', box(x0 - wide, low, z0, x0 + SINK, high, z1));
    metal(kit, 'steelStub', box(x1 - SINK, low, z0, x1 + wide, high, z1));
    // Blades lean down and out
    for (let z = z0 + pitch / 2; z + thick < z1; z += pitch) {
      const [outer, inner] = face > 0 ? [low, high] : [high, low];
      const blade = [[outer, z - thick], [outer, z], [inner, z + thick * 2], [inner, z + thick]];
      metal(kit, 'steelStub', { kind: 'prism', origin: [0, 0, 0], axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], poly: blade, from: x0, to: x1 });
    }
  }
}

const ring = (x, z, radius) => Array.from({ length: SLEEVE_SIDES }, (unused, step) => {
  const angle = ((step + 0.5) / SLEEVE_SIDES) * Math.PI * 2;
  return [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius];
});

const WALL_LOOKS = {
  plain: () => {},
  sleeves(kit) {
    const [height, outer, inner, out] = SLEEVE_MM;
    const [front, back] = facesAt(kit);
    const [start] = DUCT_MM;
    // A short steel sleeve at each face, a dark pipe between
    for (const at of SLEEVE_AT_MM) {
      metal(kit, 'steelStub', prismY(ring(at, height, outer), front - out, front + start));
      metal(kit, 'steelStub', prismY(ring(at, height, outer), back - start, back + out));
      metal(kit, 'darkStub', prismY(ring(at, height, outer), front + start, back - start));
    }
    for (const at of SLEEVE_AT_MM) for (const group of ['steelStub', 'darkStub']) kit.cut(prismY(ring(at, height, inner), front - out - CUT_MM, back + out + CUT_MM), group);
  },
  grille: (kit) => louvre(kit, STRIP_MM),
  breeze(kit) {
    const [wide, deep] = BLOCK_JOINT_MM;
    const [low, high] = [BLOCK_EDGE, CELL_MM - BLOCK_EDGE];
    for (let step = 0; step <= BLOCKS; step++) {
      const at = BLOCK_EDGE + step * BLOCK_MM[0];
      joint(kit, [low, at - wide / 2, high, at + wide / 2], deep, false);
      joint(kit, [at - wide / 2, low, at + wide / 2, high], deep, false);
    }
    // One duct behind both screens
    duct(kit, [low, low, high, high], SCREEN_MM);
  },
  brick(kit) {
    const [long, tall] = BRICK_MM;
    const [wide, deep] = BRICK_JOINT_MM;
    for (let course = 0; course * tall < kit.H; course++) {
      const base = course * tall;
      const joints = course > 0 ? [[-CUT_MM, base - wide / 2, CELL_MM + CUT_MM, base + wide / 2]] : [];
      for (let at = course % 2 ? long / 2 : long; at < CELL_MM; at += long) joints.push([at - wide / 2, base, at + wide / 2, base + tall]);
      for (const line of joints) {
        joint(kit, line, deep);
        mortar(kit, line, deep);
      }
    }
    const [x0, z0, x1, z1] = VENT_MM;
    kit.cut(box(x0, -CUT_MM, z0, x1, CELL_MM + CUT_MM, z1), 'damp1');
    louvre(kit, VENT_MM);
  },
};

// Prints sit inside the cell, clear of a neighbour's rails; the screen shows the full cell
const sideGap = (kit) => (kit.dress ? kit.inset : SIDE_CLEAR_MM);
const clipped = (kit, value) => (kit.dress ? value : Math.max(SIDE_CLEAR_MM + PRINT_RIM_MM, Math.min(CELL_MM - SIDE_CLEAR_MM - PRINT_RIM_MM, value)));

// A full cube with its look's openings on two opposite faces and a duct between
export function serviceWall(kit) {
  const look = lookOf(kit.variant);
  const [front, back] = facesAt(kit);
  kit.add('concrete', box(front, front, 0, back, back, kit.H));
  for (const { rect } of openingsOf(kit.variant)) {
    const [x0, z0, x1, z1] = rect;
    if (look === 'sleeves') continue;
    kit.cut(box(clipped(kit, x0), front - CUT_MM, z0, clipped(kit, x1), back + CUT_MM, z1));
    if (look !== 'breeze') duct(kit, rect);
  }
  if (look === 'sleeves') for (const at of SLEEVE_AT_MM) kit.cut(prismY(ring(at, SLEEVE_MM[0], SLEEVE_MM[1] - SINK), front - CUT_MM, back + CUT_MM));
  WALL_LOOKS[look](kit);
}

// Bars across an opening's short side, tied along it, level with the top
function grate(kit, [x0, y0, x1, y1], top) {
  const [pitch, wide, deep, drop] = BAR_MM;
  const [tiePitch, tieWide] = TIE_MM;
  const thin = FINE_WIDTH ** Math.log2(GRATE_FINENESS);
  const acrossX = x1 - x0 <= y1 - y0;
  const [from, to] = acrossX ? [y0, y1] : [x0, x1];
  const [low, high] = acrossX ? [x0, x1] : [y0, y1];
  const bar = (a0, a1, b0, b1, z0, z1) => metal(kit, 'steelStub', acrossX ? box(b0, a0, z0, b1, a1, z1) : box(a0, b0, z0, a1, b1, z1));
  const count = Math.round(Math.round((to - from) / pitch) * GRATE_FINENESS);
  const ties = Math.round(Math.round((high - low) / tiePitch) * GRATE_FINENESS);
  const [z0, z1] = [top - drop - deep, top - drop];
  for (let step = 1; step < count; step++) {
    const at = from + ((to - from) * step) / count;
    bar(at - (wide * thin) / 2, at + (wide * thin) / 2, low - SINK, high + SINK, z0, z1);
  }
  for (let step = 1; step < ties; step++) {
    const at = low + ((high - low) * step) / ties;
    bar(from - SINK, to + SINK, at - (tieWide * thin) / 2, at + (tieWide * thin) / 2, z0 + SINK / 2, z1 - SINK / 2);
  }
}

// A thin slab at the top of its cell with its look's grates; a print lies on the bed
export function serviceFloor(kit) {
  const faces = kit.dress ? FLOOR_FACES_MM : [0, FLOOR_THICK_MM];
  kit.slab('concrete', sideGap(kit), ...faces);
  for (const { rect } of openingsOf(kit.variant)) {
    const [low, near, high, far] = rect.map((value) => clipped(kit, value));
    kit.cut(box(low, near, faces[0] - CUT_MM, high, far, faces[1] + CUT_MM));
    grate(kit, rect, faces[1]);
  }
}

export const SERVICE_RECIPES = { servicewall: serviceWall, servicefloor: serviceFloor };
