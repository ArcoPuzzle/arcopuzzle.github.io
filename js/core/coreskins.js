import { box, cyl, prismZ } from './kit.js';
import { face, wreath, wallLights, tree, star, strut, deco, BULBS } from './festiveparts.js';

// Core skins (Run FL3): drawn over the plain Core, never its ports, lettering or work
const TOP_LIGHTS_MM = 1.75; // light string this far under the roof edge
const CORNER_LIGHTS_MM = { from: 2.6, gap: 2.9, proud: 0.1 }; // corner bulbs: lowest, spacing, past the corner
const CORNER_BULB_MM = 0.6; // corner bulb radius
const WREATH_MM = { at: 6.5, high: 16.4, radius: 1.9 }; // wreath over the door
const RIM_SNOW_MM = { step: 2.9, wide: [2.6, 1.9, 3.1, 1.5, 2.2, 3.4, 1.7], tall: [0.8, 0.6, 0.95, 0.5, 0.75] }; // drifts along the roof edge: length, widths and heights in turn
const LEDGE_SNOW_MM = 0.6; // snow on the lintel and the office bay
const TREE_MM = { off: 5.2, tall: 15, radius: 4, pot: 1.6 }; // plinth tree: out from the face, height, foot, pot height
const TREE_ALONG = [0.5, 0.5, 0.5, 0.8]; // tree's place along each face, clear of the south door

// setting: the south wall's plane, and the tops of the lintel and the bay as [x0, x1, y0, y1, z]
const LOOKS = {
  frostline(kit, { back, ledges }) {
    const [low, wide, deep] = [kit.inset, kit.W - kit.inset, kit.D - kit.inset];
    const open = (side) => !((kit.trim >> side) & 1);
    const high = kit.H - TOP_LIGHTS_MM;
    const walls = [[0, face('E', wide), back, deep], [1, face('N', deep), low, wide], [2, face('W', low), back, deep], [3, face('S', back), low, wide]];
    for (const [side, wall, from, to] of walls) if (open(side)) wallLights(kit, wall, from + 0.8, to - 0.8, high);
    // Bulbs up the corners, where at least one of the two walls is open
    for (const [x, y, sides, dirX, dirY] of [[wide, back, [0, 3], 1, -1], [wide, deep, [0, 1], 1, 1], [low, deep, [2, 1], -1, 1], [low, back, [2, 3], -1, -1]]) {
      if (!sides.some(open)) continue;
      const [atX, atY] = [x + dirX * CORNER_LIGHTS_MM.proud, y + dirY * CORNER_LIGHTS_MM.proud];
      let step = 0;
      for (let z = CORNER_LIGHTS_MM.from; z < high - 1.4; z += CORNER_LIGHTS_MM.gap, step++) {
        deco(kit, [['darkStub', strut([atX, atY, z - CORNER_LIGHTS_MM.gap / 2], [atX, atY, z + CORNER_LIGHTS_MM.gap / 2], 0.16, 4)], [BULBS[(step + sides[0]) % BULBS.length], cyl(atX, atY, z - 0.6, z + 0.6, CORNER_BULB_MM, CORNER_BULB_MM, 8)]]);
      }
    }
    if (open(3)) wreath(kit, face('S', back), WREATH_MM.at, WREATH_MM.high, WREATH_MM.radius);
    for (const [x0, x1, y0, y1, z] of ledges) kit.add('snowStub', box(x0, y0, z - 0.1, x1, y1, z + LEDGE_SNOW_MM));
    // Snow along the roof edge, only with nothing on top
    if (kit.variant.crown !== 0) {
      let drift = 0;
      // place(from, to, reach): one drift along an edge, reaching in from it
      const edge = (from, to, place) => {
        for (let at = from; at < to - 0.5; at += RIM_SNOW_MM.step, drift++) kit.add('snowStub', prismZ(place(at, Math.min(to, at + RIM_SNOW_MM.step + 0.4), RIM_SNOW_MM.wide[drift % RIM_SNOW_MM.wide.length]), kit.H - 0.1, kit.H + RIM_SNOW_MM.tall[drift % RIM_SNOW_MM.tall.length]));
      };
      edge(low + 0.1, wide - 0.1, (a, b, reach) => [[a, back + 0.1], [b, back + 0.1], [b, back + reach * 0.8], [(a + b) / 2, back + reach], [a, back + reach * 0.8]]);
      edge(back + 1, deep - 0.1, (a, b, reach) => [[wide - 0.1, a], [wide - 0.1, b], [wide - reach * 0.8, b], [wide - reach, (a + b) / 2], [wide - reach * 0.8, a]]);
      edge(back + 1, deep - 6, (a, b, reach) => [[low + 0.1, a], [low + reach * 0.8, a], [low + reach, (a + b) / 2], [low + reach * 0.8, b], [low + 0.1, b]]);
      edge(low + 8, wide - 1, (a, b, reach) => [[a, deep - 0.1], [a, deep - reach * 0.8], [(a + b) / 2, deep - reach], [b, deep - reach * 0.8], [b, deep - 0.1]]);
    }
    // A small tree on the plinth beside the side the layout leaves free
    const side = kit.variant.ct;
    if (!Number.isInteger(side) || side < 0 || side > 3) return;
    const along = TREE_ALONG[side];
    const [x, y] = [[kit.W + TREE_MM.off, kit.D * along], [kit.W * along, kit.D + TREE_MM.off], [-TREE_MM.off, kit.D * along], [kit.W * along, -TREE_MM.off]][side];
    kit.add('festiveRed', cyl(x, y, 0, TREE_MM.pot, 1.3, 1.6, 10));
    kit.add('snowStub', cyl(x, y, 0, 0.35, 3.2, 2.7, 12));
    tree(kit, x, y, TREE_MM.pot, TREE_MM.tall, TREE_MM.radius);
    star(kit, x, y, TREE_MM.tall + 0.7, 1.2);
  },
};

// Draws the skin a Core wears, in mesh builds only
export function coreSkinLook(kit, setting) {
  const look = kit.forms && kit.variant ? LOOKS[kit.variant.cs] : null;
  if (look) look(kit, setting);
}
