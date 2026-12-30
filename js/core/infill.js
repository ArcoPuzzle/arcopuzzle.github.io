import { ARCOLOGY_BASIC } from '../config.js';
import { recess, glassPane } from './facade.js';
import { makeRng, mixSeed } from './rng.js';

// Infill block: a plain concrete 2x1x1 piece whose look is blank, a window or two, or a door (Run S1)
const SAME = ['family', 'fp', 'h', 'seed']; // fields that pick the piece
const PIECE = ARCOLOGY_BASIC.find((entry) => entry.id === 'infill');
const LOOK_SALT = 0x1f111; // keeps the look roll apart from other rolls
const LOOKS = [['blank', 3], ['window', 3], ['windows', 2], ['door', 2]]; // look and its weight
const OPENING_MM = 1.6; // window and door depth
const WINDOW_MM = [8, 9, 18]; // window width, sill, head
const DOOR_MM = [9, 1.5, 17]; // door width, threshold, head
const LEAF_MM = [0.6, 0.7]; // door leaf gap at each side, thickness

// True for the infill block itself, never a piece wearing another design
export const isInfill = (variant) => !!variant && SAME.every((field) => variant[field] === PIECE[field]);

export const infillLook = (seed) => makeRng(mixSeed(seed >>> 0, LOOK_SALT)).weighted(LOOKS);

function windowAt(kit, run, middle) {
  const [width, sill, head] = WINDOW_MM;
  kit.cut(recess(run, middle - width / 2, middle + width / 2, sill, head, OPENING_MM));
  glassPane(kit, run, middle - width / 2, middle + width / 2, sill, head, OPENING_MM);
}

function doorAt(kit, run, middle) {
  const [width, foot, head] = DOOR_MM;
  const [gap, thick] = LEAF_MM;
  kit.cut(recess(run, middle - width / 2, middle + width / 2, foot, head, OPENING_MM));
  kit.add('wood', run.box(middle - width / 2 + gap, middle + width / 2 - gap, foot, head - OPENING_MM - gap, OPENING_MM - thick, OPENING_MM + thick));
}

// Openings on one long side, picked by the look seed
export function infill(kit) {
  kit.slab('concrete', kit.inset, 0, kit.H);
  const look = infillLook(kit.variant.seed);
  if (look === 'blank') return;
  const rng = makeRng(mixSeed(kit.variant.seed >>> 0, LOOK_SALT + 1));
  const longest = Math.max(...kit.facades.map((run) => run.length));
  const run = rng.pick(kit.facades.filter((side) => side.length === longest));
  const [low, high] = [run.length / 4, (run.length * 3) / 4];
  if (look === 'windows') for (const middle of [low, high]) windowAt(kit, run, middle);
  else (look === 'door' ? doorAt : windowAt)(kit, run, rng.pick([low, high]));
}
