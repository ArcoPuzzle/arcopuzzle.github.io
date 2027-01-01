import { stallSkinFits, stallLookOf } from './events.js';
import { box, cyl } from './kit.js';
import { deco, strut, star, BULBS, LIT_BULBS } from './festiveparts.js';
import { STROKES } from './strokes.js';

// Market stall skins: drawn over the plain stall, never its ports, size or work
const ROCKET_PAPERS = [['candyRed', 'gold'], ['candyBlue', 'trim'], ['candyPurple', 'gold'], ['leafGreen', 'candyYellow'], ['candyPink', 'trim']]; // rocket paper and nose in turn
const ROCKET_MM = { radius: 0.62, body: 3.1, nose: 1.5, stick: 0.16 }; // one rocket
const COUNTER_STEP_MM = 4.6; // spacing of the goods on the counter
const CRATE_MM = { wide: 6, deep: 5, tall: 3.4, gap: 1.2, wall: 0.5 }; // crates on the stall floor
const BUNTING_MM = { step: 2.5, wide: 1.9, drop: 1.7, sag: 0.9 }; // flags along the eaves
const LANTERN_MM = { radius: 1.35, drop: 1.5 }; // paper lanterns on the gable ends
const SIGN_MM = { tall: 5.4, wide: 14.4, thick: 0.7, pen: 0.36, letter: [2, 3.2], step: 2.95 }; // the 2027 board
const TUBE = 6; // facets of thin round goods

// A rocket standing up: stick, paper body and nose
function rocket(kit, x, y, z, pick, scale = 1) {
  const [paper, nose] = ROCKET_PAPERS[pick % ROCKET_PAPERS.length];
  const r = ROCKET_MM.radius * scale;
  const foot = z + 1.1;
  const top = foot + ROCKET_MM.body * scale;
  deco(kit, [
    ['wood', cyl(x + r * 0.8, y, z - 0.1, top - 0.5, ROCKET_MM.stick, ROCKET_MM.stick, 5)],
    [paper, cyl(x, y, foot, top, r, r, TUBE + 2)],
    [nose, cyl(x, y, top - 0.05, top + ROCKET_MM.nose * scale, r * 1.35, 0.05, TUBE + 2)],
  ]);
}

// A cup of sparklers: thin sticks fanning out, two of them lit
function sparklers(kit, x, y, z, pick) {
  const parts = [[BULBS[pick % BULBS.length], cyl(x, y, z - 0.1, z + 1.7, 0.95, 1.15, 10)]];
  for (let stick = 0; stick < 7; stick++) {
    const turn = (stick / 7) * Math.PI * 2;
    const tip = [x + Math.cos(turn) * 1.25, y + Math.sin(turn) * 1.25, z + 3.7 + (stick % 3) * 0.3];
    parts.push(['darkStub', strut([x + Math.cos(turn) * 0.4, y + Math.sin(turn) * 0.4, z + 1.2], tip, 0.11, 4)]);
    parts.push([stick % 3 === 0 ? 'starLit' : 'gold', cyl(tip[0], tip[1], tip[2] - 0.25, tip[2] + 0.3, 0.26, 0.2, 5)]);
  }
  deco(kit, parts);
}

// The 2027 board on the front of the roof, a star at each end
function yearBoard(kit, { at, bar, near, start, end, eave }) {
  const centre = (start + end) / 2;
  const board = near + 1.2;
  const low = eave + 1.3;
  deco(kit, [['soot', bar(centre - SIGN_MM.wide / 2, centre + SIGN_MM.wide / 2, board, board + SIGN_MM.thick, low, low + SIGN_MM.tall)], ['gold', bar(centre - SIGN_MM.wide / 2 - 0.3, centre + SIGN_MM.wide / 2 + 0.3, board + 0.1, board + SIGN_MM.thick + 0.1, low - 0.3, low + SIGN_MM.tall + 0.3)], ['steel', bar(centre - 4, centre - 3.3, board + 0.5, board + 4.6, low + 1.2, low + 1.9)], ['steel', bar(centre + 3.3, centre + 4, board + 0.5, board + 4.6, low + 1.2, low + 1.9)]]);
  const [wide, tall] = SIGN_MM.letter;
  // Read from the front, whichever way the stall runs
  const flip = at(1, 0)[0] === 1 ? 1 : -1;
  const write = [];
  [...'2027'].forEach((letter, index) => {
    const left = (index - 1.5) * SIGN_MM.step - wide / 2;
    for (const ends of STROKES[letter]) write.push(['starLit', strut(...ends.map(([a, up]) => [...at(centre + flip * (left + a * wide), board - 0.05), low + 1.1 + up * tall]), SIGN_MM.pen, 5)]);
  });
  deco(kit, write);
  for (const side of [-1, 1]) star(kit, ...at(centre + side * (SIGN_MM.wide / 2 - 0.2), board + 0.3), low + SIGN_MM.tall + 1.4, 1.5);
}

// The fireworks stall; at: [along, across] to [x, y]; bar: a box from the stall's own axes
function fireworksStall(kit, setting, sign) {
  const { at, bar, near, far, start, end, floor, counter, eave, peak, postMm } = setting;
  const middle = (near + far) / 2;
  // Counter: rockets in stands and cups of sparklers by turns
  let pick = 0;
  for (let along = start + 3.6; along < end - 2.6; along += COUNTER_STEP_MM, pick++) {
    const across = near + 4.9;
    if (pick % 2 === 0) {
      deco(kit, [['wood', bar(along - 1.9, along + 1.9, across - 1.3, across + 1.3, counter - 0.1, counter + 0.9)]]);
      [-1.2, 0, 1.2].forEach((step, index) => rocket(kit, ...at(along + step, across), counter + 0.2, pick + index, 0.72));
    } else sparklers(kit, ...at(along, across), counter, pick);
  }
  // Floor behind the counter: open crates of big rockets
  const crates = Math.max(1, Math.floor((end - start - 3) / (CRATE_MM.wide + CRATE_MM.gap)));
  const room = (end - start - crates * CRATE_MM.wide) / (crates + 1);
  for (let crate = 0; crate < crates; crate++) {
    const from = start + room + crate * (CRATE_MM.wide + room);
    const back = far - postMm - 0.6 - CRATE_MM.deep;
    const [to, rear, top] = [from + CRATE_MM.wide, back + CRATE_MM.deep, floor + CRATE_MM.tall];
    deco(kit, [
      ['wood', bar(from, to, back, back + CRATE_MM.wall, floor - 0.1, top)], ['wood', bar(from, to, rear - CRATE_MM.wall, rear, floor - 0.1, top)],
      ['wood', bar(from, from + CRATE_MM.wall, back, rear, floor - 0.1, top)], ['wood', bar(to - CRATE_MM.wall, to, back, rear, floor - 0.1, top)],
      ['trim', bar(from + 0.1, to - 0.1, back + 0.1, rear - 0.1, floor - 0.1, floor + 1.6)],
    ]);
    for (let index = 0; index < 6; index++) rocket(kit, ...at(from + 1.4 + (index % 3) * 1.6, back + 1.6 + Math.floor(index / 3) * 1.8), floor + 1.5, crate * 2 + index, 1.15);
  }
  // Bunting along both eaves
  for (const [across, side] of [[near + 0.1, -1], [far - 0.1, 1]]) {
    const count = Math.max(2, Math.round((end - start) / BUNTING_MM.step));
    const spot = (share) => [start + (end - start) * share, eave - 0.1 - Math.abs(Math.sin(share * Math.PI * 2)) * BUNTING_MM.sag];
    for (let flag = 0; flag < count; flag++) {
      const [a0, z0] = spot(flag / count);
      const [a1, z1] = spot((flag + 1) / count);
      const parts = [['darkStub', strut([...at(a0, across), z0], [...at(a1, across), z1], 0.14, 4)]];
      const [mid, high] = [(a0 + a1) / 2, (z0 + z1) / 2];
      for (let row = 0; row < 3; row++) {
        const half = (BUNTING_MM.wide / 2) * (1 - row / 3);
        parts.push([BULBS[(flag + (side > 0 ? 2 : 0)) % BULBS.length], bar(mid - half, mid + half, across - 0.14, across + 0.14, high - ((row + 1) * BUNTING_MM.drop) / 3, high - (row * BUNTING_MM.drop) / 3)]);
      }
      deco(kit, parts);
    }
  }
  // Paper lanterns hung across each open gable end
  [start + 1.5, end - 1.5].forEach((along, end2) => {
    [0.26, 0.5, 0.74].forEach((share, index) => {
      const across = near + (far - near) * share;
      const hang = eave + (index === 1 ? (peak - eave) * 0.62 : 1.6);
      const [x, y] = at(along, across);
      const z = hang - LANTERN_MM.drop - LANTERN_MM.radius;
      const r = LANTERN_MM.radius;
      const group = LIT_BULBS[(index + end2 * 2) % LIT_BULBS.length];
      deco(kit, [
        ['darkStub', cyl(x, y, z + r, hang + 1.5, 0.12, 0.12, 4)],
        ['darkStub', cyl(x, y, z + r * 0.85, z + r * 1.1, r * 0.5, r * 0.5, 8)], ['darkStub', cyl(x, y, z - r * 1.1, z - r * 0.85, r * 0.5, r * 0.5, 8)],
        [group, cyl(x, y, z - r * 0.9, z - r * 0.3, r * 0.55, r, 10)], [group, cyl(x, y, z - r * 0.32, z + r * 0.32, r, r, 10)], [group, cyl(x, y, z + r * 0.3, z + r * 0.9, r, r * 0.55, 10)],
      ]);
    });
  });
  if (sign) yearBoard(kit, setting);
  const centre = (start + end) / 2;
  // A box of wrapped fountains by the middle post
  deco(kit, [['candyYellow', bar(centre - 1.6, centre + 1.6, middle - 1, middle + 1, floor - 0.1, floor + 1.3)], ['festiveRed', bar(centre - 0.3, centre + 0.3, middle - 1.05, middle + 1.05, floor, floor + 1.35)]]);
}

const LOOKS = { newyear27: (kit, setting) => fireworksStall(kit, setting, true), newyear: (kit, setting) => fireworksStall(kit, setting, false) };

// The roof cloth a stall skin wears, or the piece's own
const CLOTHS = { newyear27: 'candyPurple', newyear: 'candyPurple' };
export const wearsStallSkin = (kit) => !!kit.forms && !!kit.variant && stallSkinFits(stallLookOf(kit.variant), kit.variant.family);
export const stallCloth = (kit, own) => (wearsStallSkin(kit) ? CLOTHS[stallLookOf(kit.variant)] || own : own);

// Draws the skin a stall wears, in mesh builds only
export function stallSkinLook(kit, alongX, setting) {
  if (!wearsStallSkin(kit)) return;
  const at = (along, across) => (alongX ? [along, across] : [across, along]);
  const bar = (a0, a1, c0, c1, z0, z1) => (alongX ? box(a0, c0, z0, a1, c1, z1) : box(c0, a0, z0, c1, a1, z1));
  LOOKS[stallLookOf(kit.variant)](kit, { ...setting, at, bar });
}
