import { box, cyl, prismX, prismY, pyramid } from './kit.js';

// Frost Line festive module looks (Run E1): concrete bodies carved inside the footprint; colour details drawn only
const CURB_MM = 1.2; // low plinth every festive body stands on
const SINK_MM = 0.2; // details sink this far into the body
const ROOF_PITCH = 0.45; // pitched roofs: rise per mm of half width
const BULB_MM = 0.7; // string light bulb radius
const BULB_GAP_MM = 2.6; // spacing of bulbs along a run
const SNOW_CAP_MM = 1; // snow lying on a top
const ROUND = 16; // facets of round parts
const PIER_MM = 13; // the string lights' junction pier, where power comes in
const COURSE_MM = 3.2; // height of one snow block course
const GROOVE_MM = 0.35; // depth and height of a course groove

// The body inside the side clear
const inner = (kit) => [kit.clear, kit.clear, kit.W - kit.clear, kit.D - kit.clear];

// A pitched roof along x over a box, with snow along the ridge
function pitchedRoof(kit, [x0, y0, x1, y1], base, group) {
  const half = (y1 - y0) / 2;
  const snow = 0.4;
  const pitch = Math.min(ROOF_PITCH, (kit.H - snow - base) / half);
  const ridge = base + half * pitch;
  const mid = (y0 + y1) / 2;
  const reach = half * 0.45;
  kit.add(group, prismX([[y0, base], [y1, base], [mid, ridge]], x0, x1));
  kit.add('snowStub', prismX([[mid - reach, ridge - reach * pitch + SINK_MM], [mid + reach, ridge - reach * pitch + SINK_MM], [mid, ridge + snow]], x0, x1));
  return ridge;
}

// Shallow grooves round all four faces: snow or ice block courses
function courses(kit, group, from, to) {
  const lo = kit.inset;
  const hiX = kit.W - kit.inset;
  const hiY = kit.D - kit.inset;
  for (let z = from; z < to; z += COURSE_MM) {
    kit.cut(box(lo - 1, lo - 1, z, hiX + 1, lo + GROOVE_MM, z + GROOVE_MM), group);
    kit.cut(box(lo - 1, hiY - GROOVE_MM, z, hiX + 1, hiY + 1, z + GROOVE_MM), group);
    kit.cut(box(lo - 1, lo - 1, z, lo + GROOVE_MM, hiY + 1, z + GROOVE_MM), group);
    kit.cut(box(hiX - GROOVE_MM, lo - 1, z, hiX + 1, hiY + 1, z + GROOVE_MM), group);
  }
}

// Bulbs along a line, alternating colours, drawn only
function bulbRun(kit, from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const count = Math.max(2, Math.floor(length / BULB_GAP_MM));
  for (let step = 0; step <= count; step++) {
    const share = step / count;
    const sag = Math.sin(share * Math.PI) * 1.2;
    const point = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, from[2] + (to[2] - from[2]) * share - sag];
    kit.add(step % 3 === 0 ? 'festiveRed' : step % 3 === 1 ? 'lamp' : 'festiveGreen', cyl(point[0], point[1], point[2] - BULB_MM, point[2] + BULB_MM, BULB_MM, BULB_MM * 0.6, 6));
  }
}

export const FESTIVE_RECIPES = {
  // Hearth: a squat concrete chimney breast with a deep arched firebox and logs glowing inside
  hearth(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.62));
    kit.add('concrete', pyramid(midX, (y0 + y1) / 2 + 2, kit.H * 0.62, kit.H * 0.8, (x1 - x0) / 2, (x1 - x0) / 4));
    kit.add('concrete', box(midX - 3.5, (y0 + y1) / 2 - 1.5, kit.H * 0.78, midX + 3.5, (y0 + y1) / 2 + 5.5, kit.H - SNOW_CAP_MM));
    kit.cut(box(midX - 6, y0 - 1, CURB_MM + 1.5, midX + 6, y0 + 7, CURB_MM + 9));
    kit.cut(prismY([[midX - 6, CURB_MM + 9 - SINK_MM], [midX + 6, CURB_MM + 9 - SINK_MM], [midX, CURB_MM + 13]], y0 - 1, y0 + 7));
    kit.add('soot', box(midX - 6, y0 + 6.5, CURB_MM + 1.5, midX + 6, y0 + 7.2, CURB_MM + 12));
    for (const [dx, z] of [[-2.2, 0], [2.2, 0], [0, 1.6]]) kit.add('woodStub', prismX([[y0 + 3, CURB_MM + 2 + z], [y0 + 5.5, CURB_MM + 2 + z], [y0 + 5.5, CURB_MM + 3.4 + z], [y0 + 3, CURB_MM + 3.4 + z]], midX + dx - 2.5, midX + dx + 2.5));
    kit.add('glow', box(midX - 4, y0 + 3.5, CURB_MM + 4, midX + 4, y0 + 6, CURB_MM + 7));
    kit.add('festiveGreen', box(midX - 7, y0 - 0.4, kit.H * 0.55, midX + 7, y0 + SINK_MM, kit.H * 0.6));
    kit.add('snowStub', box(midX - 3.7, (y0 + y1) / 2 - 1.7, kit.H - SNOW_CAP_MM - SINK_MM, midX + 3.7, (y0 + y1) / 2 + 5.7, kit.H));
  },

  // String lights: a concrete footing, two posts and a sagging run of coloured bulbs between them
  stringlights(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midY = (y0 + y1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, CURB_MM * 2));
    kit.add('concrete', box(x0 + 5, y0 + 5, CURB_MM * 2 - SINK_MM, x1 - 5, y1 - 5, PIER_MM));
    kit.add('dark', box(x0 + 4.5, y0 + 4.5, PIER_MM - SINK_MM, x1 - 4.5, y1 - 4.5, PIER_MM + 0.8));
    const postTop = kit.H - 3;
    for (const x of [x0 + 2, x1 - 2]) {
      kit.add('steel', cyl(x, midY, CURB_MM * 2 - SINK_MM, postTop, 1, 0.8, 8));
      kit.add('steel', cyl(x, midY, postTop - SINK_MM, postTop + 1, 1.4, 0.4, 8));
      kit.anchors.lamps.push([x, midY, postTop + 1]);
    }
    kit.add('steelStub', box(x0 + 2, midY - 0.15, postTop - 0.6, x1 - 2, midY + 0.15, postTop - 0.3));
    bulbRun(kit, [x0 + 2, midY, postTop - 1], [x1 - 2, midY, postTop - 1]);
    bulbRun(kit, [x0 + 2, midY, postTop - 6], [x1 - 2, midY, postTop - 6]);
  },

  // Snow fence: timber slats on a concrete curb, a drift banked against it
  snowfence(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midY = (y0 + y1) / 2;
    kit.add('concrete', box(x0, midY - 2.5, 0, x1, midY + 2.5, CURB_MM * 2));
    for (let x = x0 + 1; x < x1 - 0.5; x += 2.4) kit.add('wood', box(x, midY - 0.6, CURB_MM * 2 - SINK_MM, x + 1.2, midY + 0.6, kit.H * 0.6 + ((x * 7) % 3)));
    for (const z of [kit.H * 0.25, kit.H * 0.5]) kit.add('wood', box(x0, midY + 0.5, z, x1, midY + 1.3, z + 1.2));
    kit.add('snow', prismX([[y0, 0], [midY - 0.4, 0], [midY - 0.4, kit.H * 0.28], [y0 + 3, CURB_MM]], x0, x1));
  },

  // Hot cocoa stand: a concrete kiosk with a serving hatch, a striped awning and a mug on the roof
  cocoastand(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.7));
    kit.cut(box(x0 + 2.5, y0 - 1, kit.H * 0.3, x1 - 2.5, y0 + 4, kit.H * 0.55));
    kit.add('concrete', box(x0 + 1.5, y0 - 0.5, kit.H * 0.28, x1 - 1.5, y0 + 4, kit.H * 0.3));
    for (let stripe = 0; stripe < 6; stripe++) {
      const sx = x0 + ((x1 - x0) / 6) * stripe;
      kit.add(stripe % 2 ? 'festiveRed' : 'trim', prismX([[y0 - 2.5, kit.H * 0.6], [y0 + 2, kit.H * 0.68], [y0 + 2, kit.H * 0.7], [y0 - 2.5, kit.H * 0.62]], sx, sx + (x1 - x0) / 6));
    }
    kit.add('cookie', cyl(midX, (y0 + y1) / 2, kit.H * 0.7 - SINK_MM, kit.H * 0.92, 3.4, 3.2, ROUND));
    kit.add('milk', cyl(midX, (y0 + y1) / 2, kit.H * 0.9, kit.H * 0.93, 2.8, 2.8, ROUND));
    kit.add('cookie', box(midX + 3, (y0 + y1) / 2 - 0.6, kit.H * 0.76, midX + 5, (y0 + y1) / 2 + 0.6, kit.H * 0.86));
  },

  // Chimney stack: the brick chimney with a snow cap and a wreath; its smoke counts as smoke
  chimneystack(kit, base) {
    base(kit);
    const midX = kit.W / 2;
    const midY = kit.D / 2;
    kit.add('festiveGreen', cyl(midX, kit.clear + 4.6, kit.H * 0.45, kit.H * 0.45 + 0.8, 2.6, 2.6, ROUND));
    kit.add('festiveRed', box(midX - 0.6, kit.clear + 4.4, kit.H * 0.42, midX + 0.6, kit.clear + 5.2, kit.H * 0.45));
    kit.add('snowStub', prismY([[kit.clear, 0], [midX - 3, 0], [midX - 3, SNOW_CAP_MM * 3], [kit.clear, SNOW_CAP_MM * 1.2]], midY - 6, midY + 6));
  },

  // Igloo: snow-block walls out to the footprint edge in courses, a low dome and an off-centre arched door
  igloo(kit) {
    const inset = kit.inset;
    const wall = kit.H * 0.9;
    const midX = kit.W / 2;
    const midY = kit.D / 2;
    kit.slab('snow', inset, 0, wall);
    courses(kit, 'snow', 3, wall - 1);
    kit.add('snow', cyl(midX, midY, wall - SINK_MM, kit.H, (kit.W - 2 * inset) / 2 - 1, 3, ROUND));
    const doorX = inset + 6;
    kit.cut(prismY([[doorX - 2.4, CURB_MM], [doorX + 2.4, CURB_MM], [doorX + 2.4, CURB_MM + 4.5], [doorX, CURB_MM + 6.5], [doorX - 2.4, CURB_MM + 4.5]], inset - 1, inset + 3), 'snow');
    kit.add('lamp', box(doorX - 2, inset + 2.8, CURB_MM, doorX + 2, inset + 3.2, CURB_MM + 4.5));
    kit.add('ice', box(kit.W - inset - 7, inset - 0.3, kit.H * 0.45, kit.W - inset - 3, inset + SINK_MM, kit.H * 0.6));
  },

  // Gingerbread house: cookie walls out to the footprint edge, an iced low roof, candy windows and a carved door
  gingerbreadhouse(kit) {
    const inset = kit.inset;
    const [x0, y0, x1, y1] = [inset, inset, kit.W - inset, kit.D - inset];
    const wall = kit.H * 0.88;
    kit.slab('cookie', inset, 0, wall);
    pitchedRoof(kit, [x0, y0, x1, y1], wall - SINK_MM, 'cookie');
    kit.add('snow', box(x0, y0 - 0.2, wall - 1, x1, y0 + 0.6, wall));
    kit.add('snow', box(x0, y1 - 0.6, wall - 1, x1, y1 + 0.2, wall));
    const midX = (x0 + x1) / 2;
    kit.cut(box(midX - 2.5, y0 - 1, 0, midX + 2.5, y0 + 2, 8), 'cookie');
    kit.add('festiveRed', box(midX - 2.5, y0 + 1.8, 0, midX + 2.5, y0 + 2.2, 8));
    for (const share of [0.22, 0.78]) {
      const wx = x0 + (x1 - x0) * share;
      kit.add('festiveRed', box(wx - 1.8, y0 - 0.3, wall * 0.5, wx + 1.8, y0 + SINK_MM, wall * 0.72));
      kit.add('snowStub', box(wx - 2.2, y0 - 0.5, wall * 0.72, wx + 2.2, y0 + SINK_MM, wall * 0.72 + 0.6));
    }
    for (let x = x0 + 1.5; x < x1 - 1; x += 3) kit.add(Math.round(x / 3) % 2 ? 'festiveRed' : 'festiveGreen', cyl(x, y0 - 0.2, wall * 0.3, wall * 0.3 + 1, 0.7, 0.7, 8));
  },

  // Elf bunkhouse: a row of small concrete cabins with round windows and pointed caps
  elfbunkhouse(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const long = x1 - x0 >= y1 - y0;
    const cabins = 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.6));
    for (let index = 0; index < cabins; index++) {
      const share = (index + 0.5) / cabins;
      const cx = long ? x0 + (x1 - x0) * share : (x0 + x1) / 2;
      const cy = long ? (y0 + y1) / 2 : y0 + (y1 - y0) * share;
      const half = (long ? (x1 - x0) / cabins : x1 - x0) / 2 - 0.8;
      kit.add('dark', pyramid(cx, cy, kit.H * 0.6 - SINK_MM, kit.H * 0.95, half, 0.6));
      kit.add('festiveRed', cyl(cx, cy, kit.H * 0.95 - SINK_MM, kit.H * 0.95 + 1.2, 0.9, 0.9, 8));
      const faceY = long ? y0 : cy;
      const faceX = long ? cx : x0;
      if (long) {
        kit.cut(box(faceX - 1.6, y0 - 1, kit.H * 0.32, faceX + 1.6, y0 + 1.5, kit.H * 0.44));
        kit.add('festiveGreen', box(faceX - 1.6, y0 - 0.3, CURB_MM, faceX + 1.6, y0 + SINK_MM, kit.H * 0.25));
      } else {
        kit.add('festiveGreen', box(x0 - 0.3, faceY - 1.6, CURB_MM, x0 + SINK_MM, faceY + 1.6, kit.H * 0.25));
      }
    }
    kit.add('snowStub', box(x0, y0, kit.H * 0.6 - SINK_MM, x1, y1, kit.H * 0.6 + 0.4));
  },

  // Ice rink: a low concrete rim around a sheet of ice, floodlight poles in two corners
  icerink(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    kit.add('concrete', box(x0, y0, 0, x1, y1, CURB_MM * 1.5));
    kit.carve(kit.clear + 1.5, CURB_MM * 0.8, CURB_MM * 2);
    kit.add('ice', box(x0 + 1.5, y0 + 1.5, CURB_MM * 0.8 - SINK_MM, x1 - 1.5, y1 - 1.5, CURB_MM * 1.1));
    for (const [x, y] of [[x0 + 1, y0 + 1], [x1 - 1, y1 - 1]]) {
      kit.add('steel', cyl(x, y, CURB_MM, kit.H - 2, 0.6, 0.5, 8));
      kit.add('lamp', box(x - 1.2, y - 1.2, kit.H - 2.5, x + 1.2, y + 1.2, kit.H - 1.5));
    }
    kit.add('festiveRed', box(x0 + 3, (y0 + y1) / 2 - 0.2, CURB_MM * 1.1, x1 - 3, (y0 + y1) / 2 + 0.2, CURB_MM * 1.1 + 0.1));
  },

  // Post office: a concrete hall with a mail slot wall, a red post box in front and a sign band
  postoffice(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    kit.add('concrete', box(x0, y0 + 3, 0, x1, y1, kit.H * 0.8));
    kit.add('concrete', box(x0, y0, 0, x1, y0 + 3.2, CURB_MM));
    for (let row = 0; row < 2; row++) for (let x = x0 + 2; x < x1 - 2; x += 3.2) kit.cut(box(x, y0 + 2.5, kit.H * (0.3 + row * 0.14), x + 2.2, y0 + 3.6, kit.H * (0.3 + row * 0.14) + 0.7));
    kit.add('festiveRed', box(x0 + 1, y0 + 0.6, CURB_MM - SINK_MM, x0 + 3.4, y0 + 2.8, CURB_MM + 5));
    kit.add('festiveRed', cyl(x0 + 2.2, y0 + 1.7, CURB_MM + 5 - SINK_MM, CURB_MM + 6, 1.4, 1.2, 10));
    kit.add('festiveRed', box(x0 + 1, y0 + 2.8, kit.H * 0.66, x1 - 1, y0 + 3.1, kit.H * 0.74));
  },

  // Boiler room: a concrete house with a riveted boiler drum, pipework and a short smoking stack
  boilerroom(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.45));
    kit.add('steel', prismX([[midY - 5, kit.H * 0.45 - SINK_MM], [midY + 5, kit.H * 0.45 - SINK_MM], [midY + 5, kit.H * 0.6], [midY, kit.H * 0.66], [midY - 5, kit.H * 0.6]], x0 + 1, x1 - 1));
    kit.add('rust', cyl(midX + 3, midY, kit.H * 0.6, kit.H, 1.8, 1.5, ROUND));
    kit.add('steel', box(x0 + 1, y0 - 0.2, kit.H * 0.2, x0 + 2, y0 + SINK_MM, kit.H * 0.42));
    kit.cut(box(midX - 3, y0 - 1, CURB_MM, midX + 1, y0 + 2, kit.H * 0.3));
    kit.add('glow', box(midX - 3, y0 + 1.5, CURB_MM, midX + 1, y0 + 2, kit.H * 0.3));
    kit.anchors.smoke.push([midX + 3, midY, kit.H]);
  },

  // Reindeer stable: a timber barn on a concrete base, a pitched roof, stable doors and hay
  reindeerstable(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const wall = kit.H * 0.55;
    kit.add('concrete', box(x0, y0, 0, x1, y1, CURB_MM * 2));
    kit.add('wood', box(x0 + 0.5, y0 + 4, CURB_MM * 2 - SINK_MM, x1 - 0.5, y1 - 0.5, wall));
    pitchedRoof(kit, [x0, y0 + 3.5, x1, y1], wall - SINK_MM, 'dark');
    for (const share of [0.3, 0.7]) {
      const dx = x0 + (x1 - x0) * share;
      kit.cut(box(dx - 3, y0 + 3, CURB_MM * 2, dx + 3, y0 + 5, wall - 2.5), 'wood');
      kit.add('woodStub', box(dx - 3, y0 + 4.6, CURB_MM * 2, dx + 3, y0 + 5, (wall - 2.5) / 2));
    }
    for (const dx of [x0 + 2.5, x1 - 4.5]) kit.add('plant', box(dx, y0 + 0.8, CURB_MM * 2 - SINK_MM, dx + 2.5, y0 + 3, CURB_MM * 2 + 1.8));
  },

  // Toy assembly line: a sawtooth-roofed shed with a conveyor of parcels running through it
  toyassembly(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const long = x1 - x0 >= y1 - y0;
    const wall = kit.H * 0.6;
    kit.add('concrete', box(x0, y0, 0, x1, y1, wall));
    const teeth = 3;
    for (let tooth = 0; tooth < teeth; tooth++) {
      if (long) {
        const a = x0 + ((x1 - x0) / teeth) * tooth;
        kit.add('concrete', prismY([[a, wall - SINK_MM], [a + (x1 - x0) / teeth, wall - SINK_MM], [a + (x1 - x0) / teeth, kit.H * 0.85]], y0, y1));
      } else {
        const a = y0 + ((y1 - y0) / teeth) * tooth;
        kit.add('concrete', prismX([[a, wall - SINK_MM], [a + (y1 - y0) / teeth, wall - SINK_MM], [a + (y1 - y0) / teeth, kit.H * 0.85]], x0, x1));
      }
    }
    const beltZ = CURB_MM + 3;
    if (long) {
      kit.cut(box(x0 - 1, y0 - 1, CURB_MM, x0 + 4, y0 + 6, beltZ + 4));
      kit.add('darkStub', box(x0, y0, beltZ - 0.6, x0 + 4.5, y0 + 5, beltZ));
      for (const [dx, group] of [[0.8, 'festiveRed'], [2.6, 'festiveGreen']]) kit.add(group, box(x0 + dx, y0 + 1.5, beltZ, x0 + dx + 1.4, y0 + 3.5, beltZ + 1.4));
    } else {
      kit.cut(box(x0 - 1, y0 - 1, CURB_MM, x0 + 6, y0 + 4, beltZ + 4));
      kit.add('darkStub', box(x0, y0, beltZ - 0.6, x0 + 5, y0 + 4.5, beltZ));
      for (const [dy, group] of [[0.8, 'festiveRed'], [2.6, 'festiveGreen']]) kit.add(group, box(x0 + 1.5, y0 + dy, beltZ, x0 + 3.5, y0 + dy + 1.4, beltZ + 1.4));
    }
  },

  // Christmas tree plaza: a paved deck with a tall stepped tree and a star, benches round it
  treeplaza(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, CURB_MM * 1.5));
    kit.add('concrete', cyl(midX, midY, CURB_MM * 1.5 - SINK_MM, CURB_MM * 3, 7, 7, ROUND));
    kit.add('wood', cyl(midX, midY, CURB_MM * 3 - SINK_MM, CURB_MM * 3 + 3, 1.2, 1.2, 8));
    const tiers = 4;
    const treeTop = kit.H - 2.5;
    for (let tier = 0; tier < tiers; tier++) {
      const low = CURB_MM * 3 + 2.5 + tier * ((treeTop - CURB_MM * 3 - 4) / tiers) * 0.9;
      const high = low + (treeTop - CURB_MM * 3) / tiers;
      kit.add('festiveGreen', cyl(midX, midY, low, high, 6.5 - tier * 1.4, 1.2, ROUND));
    }
    kit.add('lamp', pyramid(midX, midY, treeTop - 0.5, treeTop + 2, 1.2, 0.1));
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2;
      kit.add(index % 2 ? 'festiveRed' : 'lamp', cyl(midX + Math.cos(angle) * 4, midY + Math.sin(angle) * 4, CURB_MM * 3 + 5 + (index % 3) * 4, CURB_MM * 3 + 6 + (index % 3) * 4, 0.6, 0.6, 6));
    }
    for (const [bx, by] of [[x0 + 1.5, midY], [x1 - 3, midY]]) kit.add('wood', box(bx, by - 3, CURB_MM * 1.5 - SINK_MM, bx + 1.5, by + 3, CURB_MM * 1.5 + 1.5));
  },

  // Mountain of Cookies: a concrete oven with a glowing door, cookies spilling out into a pile
  cookies(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, y0 + 7, 0, x1, y1, kit.H * 0.7));
    kit.add('concrete', cyl(midX + 4, y1 - 4, kit.H * 0.7 - SINK_MM, kit.H * 0.95, 2, 1.6, ROUND));
    kit.cut(box(midX - 4.5, y0 + 6, CURB_MM + 2, midX + 4.5, y0 + 10, CURB_MM + 9));
    kit.add('glow', box(midX - 4.5, y0 + 9.5, CURB_MM + 2, midX + 4.5, y0 + 10, CURB_MM + 9));
    kit.add('concrete', box(x0, y0, 0, x1, y0 + 7.2, CURB_MM));
    const pile = [[0, 1.5, 0], [-3, 2.5, 0], [3, 2.8, 0], [-1.5, 3.5, 1], [1.8, 2, 1], [0, 3, 2], [-4.5, 1.2, 0], [4.2, 1.4, 0], [0.5, 5.5, 0], [-1, 4.8, 3]];
    for (const [dx, dy, level] of pile) kit.add('cookie', cyl(midX + dx, y0 + dy, CURB_MM - SINK_MM + level * 0.9, CURB_MM + 0.9 + level * 0.9, 1.9, 1.9, ROUND));
    for (const [dx, dy] of [[-1.5, 1.2], [3, 2.5], [0.5, 3.2]]) kit.add('darkStub', box(midX + dx - 0.3, y0 + dy - 0.3, CURB_MM + 0.9, midX + dx + 0.3, y0 + dy + 0.3, CURB_MM + 1.1));
  },

  // Pool of Milk: a big round concrete tub brimming with milk, a ladder up its side
  milk(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const radius = Math.min(x1 - x0, y1 - y0) / 2;
    kit.add('concrete', cyl(midX, midY, 0, kit.H * 0.55, radius, radius, ROUND));
    kit.cut(cyl(midX, midY, kit.H * 0.42, kit.H * 0.56, radius - 1.4, radius - 1.4, ROUND));
    kit.add('milk', cyl(midX, midY, kit.H * 0.42 - SINK_MM, kit.H * 0.5, radius - 1.4, radius - 1.4, ROUND));
    kit.add('milk', cyl(midX + radius - 1.6, midY, kit.H * 0.2, kit.H * 0.55, 0.6, 0.8, 8));
    for (let z = 3; z < kit.H * 0.55; z += 2.5) kit.add('steelStub', box(midX - 1.5, midY - radius - 0.6, z, midX + 1.5, midY - radius + SINK_MM, z + 0.4));
    kit.add('festiveRed', box(midX - radius, midY - 0.4, kit.H * 0.3, midX - radius + SINK_MM + 0.3, midY + 0.4, kit.H * 0.4));
  },
};
