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
const AWNING_MM = 2.5; // the cocoa stand's awning reach past its hatch wall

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
  // Hearth: a squat concrete chimney breast with a deep arched firebox and logs glowing inside; the roof sits square on the walls
  hearth(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.62));
    kit.add('concrete', pyramid(midX, (y0 + y1) / 2, kit.H * 0.62, kit.H * 0.8, (x1 - x0) / 2, (x1 - x0) / 4));
    kit.add('concrete', box(midX - 3.5, (y0 + y1) / 2 - 1.5, kit.H * 0.62, midX + 3.5, (y0 + y1) / 2 + 5.5, kit.H - SNOW_CAP_MM));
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

  // Hot cocoa stand: a concrete kiosk with a serving hatch, a striped awning and a mug on the roof; the awning stays inside the footprint
  cocoastand(kit) {
    const [x0, edge, x1, y1] = inner(kit);
    const y0 = edge + AWNING_MM;
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.7));
    kit.cut(box(x0 + 2.5, y0 - 1, kit.H * 0.3, x1 - 2.5, y0 + 4, kit.H * 0.55));
    kit.add('concrete', box(x0 + 1.5, y0 - 0.5, kit.H * 0.28, x1 - 1.5, y0 + 4, kit.H * 0.3));
    for (let stripe = 0; stripe < 6; stripe++) {
      const sx = x0 + ((x1 - x0) / 6) * stripe;
      kit.add(stripe % 2 ? 'festiveRed' : 'trim', prismX([[edge, kit.H * 0.6], [y0 + 2, kit.H * 0.68], [y0 + 2, kit.H * 0.7], [edge, kit.H * 0.62]], sx, sx + (x1 - x0) / 6));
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

  // Special modules (Run E3): bodies carved inside the footprint, ports on the body, colour details drawn only

  // Toy store (Tinker & Tock Toys): a shop with a deep display window of toys and a clock in its stepped parapet
  toystore(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const long = x1 - x0 >= y1 - y0;
    const front = long ? y0 : x0;
    const [a0, a1] = long ? [x0, x1] : [y0, y1];
    const mid = (a0 + a1) / 2;
    const span = (from, to, depth, z0, z1) => (long ? box(from, front - 1, z0, to, front + depth, z1) : box(front - 1, from, z0, front + depth, to, z1));
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.72));
    kit.add('concrete', long ? box(mid - 7, y0, kit.H * 0.72 - SINK_MM, mid + 7, y1, kit.H - 1) : box(x0, mid - 7, kit.H * 0.72 - SINK_MM, x1, mid + 7, kit.H - 1));
    kit.cut(span(a0 + 3, a1 - 3, 5, CURB_MM + 2, kit.H * 0.55));
    kit.add('glow', long ? box(a0 + 3, front + 4.6, CURB_MM + 2, a1 - 3, front + 5, kit.H * 0.55) : box(front + 4.6, a0 + 3, CURB_MM + 2, front + 5, a1 - 3, kit.H * 0.55));
    for (let step = 0, at = a0 + 5; at < a1 - 5; step++, at += 4.5) {
      const group = step % 3 === 0 ? 'festiveRed' : step % 3 === 1 ? 'festiveGreen' : 'lamp';
      kit.add(group, long ? cyl(at, front + 3, CURB_MM + 2 - SINK_MM, CURB_MM + 5 + (step % 2) * 2, 1, 0.8, 8) : cyl(front + 3, at, CURB_MM + 2 - SINK_MM, CURB_MM + 5 + (step % 2) * 2, 1, 0.8, 8));
    }
    const clockZ = kit.H * 0.84;
    kit.add('lamp', long ? prismY([[mid - 3, clockZ - 3], [mid + 3, clockZ - 3], [mid + 3, clockZ + 3], [mid - 3, clockZ + 3]], front - 0.3, front + SINK_MM) : prismX([[mid - 3, clockZ - 3], [mid + 3, clockZ - 3], [mid + 3, clockZ + 3], [mid - 3, clockZ + 3]], front - 0.3, front + SINK_MM));
    kit.add('darkStub', long ? box(mid - 0.2, front - 0.5, clockZ - 0.2, mid + 0.2, front, clockZ + 2.4) : box(front - 0.5, mid - 0.2, clockZ - 0.2, front, mid + 0.2, clockZ + 2.4));
    kit.add('darkStub', long ? box(mid - 0.2, front - 0.5, clockZ - 0.2, mid + 1.8, front, clockZ + 0.2) : box(front - 0.5, mid - 0.2, clockZ - 0.2, front, mid + 1.8, clockZ + 0.2));
    kit.add('festiveRed', span(a0 + 1, a1 - 1, 0.4, kit.H * 0.6, kit.H * 0.68));
  },

  // Snow globe pavilion: a square concrete drum, a lit band and a dome of ice over a small tree and snow
  snowglobe(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const radius = Math.min(x1 - x0, y1 - y0) / 2 - 1.5;
    const base = 7;
    kit.add('concrete', box(x0, y0, 0, x1, y1, base));
    kit.add('lamp', box(x0 - 0.3, y0 - 0.3, base - 2, x1 + 0.3, y1 + 0.3, base - 1.2));
    kit.add('snow', cyl(midX, midY, base - SINK_MM, base + 1.5, radius, radius - 0.5, ROUND));
    kit.add('festiveGreen', pyramid(midX, midY, base + 1.4, base + 9, 3.2, 0.2));
    const rings = 6;
    const top = kit.H - 0.5;
    for (let ring = 0; ring < rings; ring++) {
      const low = base + ((top - base) / rings) * ring;
      const high = low + (top - base) / rings + SINK_MM;
      const shareLow = (low - base) / (top - base);
      const shareHigh = Math.min(1, (high - base) / (top - base));
      const wide = (share) => Math.max(0.6, radius * Math.sqrt(Math.max(0, 1 - (share * 0.95) ** 2)));
      kit.add('ice', cyl(midX, midY, low, high, wide(shareLow), wide(shareHigh), ROUND));
    }
  },

  // Candy cane grove: a raised concrete bed of soil with striped canes standing in rows
  candycane(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const bed = 6;
    kit.add('concrete', box(x0, y0, 0, x1, y1, bed));
    kit.cut(box(x0 + 1.5, y0 + 1.5, bed - 1.5, x1 - 1.5, y1 - 1.5, bed + 1));
    kit.add('plant', box(x0 + 1.5, y0 + 1.5, bed - 1.5 - SINK_MM, x1 - 1.5, y1 - 1.5, bed - 1));
    const long = x1 - x0 >= y1 - y0;
    const [a0, a1] = long ? [x0, x1] : [y0, y1];
    const [b0, b1] = long ? [y0, y1] : [x0, x1];
    let index = 0;
    for (let a = a0 + 5; a < a1 - 7; a += 7) for (const b of [b0 + 6, b1 - 6]) {
      const [cx, cy] = long ? [a + (index % 2) * 2, b] : [b, a + (index % 2) * 2];
      const tall = 14 + (index % 3) * 2;
      for (let z = bed - 1.2, band = 0; z < bed + tall; z += 1.6, band++) kit.add(band % 2 ? 'snow' : 'festiveRed', cyl(cx, cy, z, Math.min(bed + tall, z + 1.6 + SINK_MM), 0.7, 0.7, 8));
      kit.add('festiveRed', long ? prismY([[cx - 0.7, bed + tall - 0.6], [cx + 3.2, bed + tall - 0.6], [cx + 3.2, bed + tall + 0.8], [cx - 0.7, bed + tall + 0.8]], cy - 0.7, cy + 0.7) : prismX([[cy - 0.7, bed + tall - 0.6], [cy + 3.2, bed + tall - 0.6], [cy + 3.2, bed + tall + 0.8], [cy - 0.7, bed + tall + 0.8]], cx - 0.7, cx + 0.7));
      kit.add('festiveRed', long ? cyl(cx + 3.2, cy, bed + tall - 2, bed + tall + 0.2, 0.7, 0.7, 8) : cyl(cx, cy + 3.2, bed + tall - 2, bed + tall + 0.2, 0.7, 0.7, 8));
      index++;
    }
  },

  // The Humbug's Cave: a craggy concrete hill with a dark arched mouth, two odd yellow eyes inside and snow on top
  humbugcave(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const long = x1 - x0 >= y1 - y0;
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.55));
    kit.add('concrete', box(x0 + 1.5, y0 + 1.5, kit.H * 0.55 - SINK_MM, x1 - 1.5, y1 - 1.5, kit.H * 0.78));
    kit.add('concrete', pyramid(midX + (long ? 4 : 0), midY + (long ? 0 : 4), kit.H * 0.78 - SINK_MM, kit.H - 1.2, Math.min(x1 - x0, y1 - y0) / 2 - 2.5, 2));
    for (const [dx, dy, size] of [[-0.3, -0.25, 3.5], [0.28, 0.2, 4], [-0.15, 0.3, 3]]) {
      const cx = midX + (x1 - x0) * dx;
      const cy = midY + (y1 - y0) * dy;
      kit.add('concrete', pyramid(cx, cy, kit.H * 0.55 - SINK_MM, kit.H * 0.55 + size * 1.4, size, 0.6));
    }
    const mouthX = long ? x0 + (x1 - x0) * 0.32 : midX;
    const mouthY = long ? y0 : y0;
    kit.cut(prismY([[mouthX - 5, 0], [mouthX + 5, 0], [mouthX + 5, kit.H * 0.35], [mouthX, kit.H * 0.55], [mouthX - 5, kit.H * 0.35]], mouthY - 1, mouthY + 6));
    kit.add('dark', box(mouthX - 5, mouthY + 5.5, CURB_MM * 0.5, mouthX + 5, mouthY + 6, kit.H * 0.5));
    kit.add('lamp', box(mouthX - 2.6, mouthY + 5.2, kit.H * 0.3, mouthX - 1.2, mouthY + 5.6, kit.H * 0.3 + 1.2));
    kit.add('lamp', box(mouthX + 0.8, mouthY + 5.2, kit.H * 0.27, mouthX + 2.6, mouthY + 5.6, kit.H * 0.27 + 1.6));
    kit.add('festiveGreen', box(x1 - 7, y0 - 0.3, kit.H * 0.2, x1 - 2, y0 + SINK_MM, kit.H * 0.4));
    kit.add('snowStub', pyramid(midX + (long ? 4 : 0), midY + (long ? 0 : 4), kit.H - 3.4, kit.H, 2.6, 0.6));
  },

  // Ski lodge: a two-storey concrete base under a steep timber A-frame, a glazed gable, skis by the door, a chimney
  skilodge(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const long = x1 - x0 >= y1 - y0;
    const eave = kit.H * 0.6;
    kit.add('concrete', box(x0, y0, 0, x1, y1, eave));
    if (long) kit.add('wood', prismX([[y0 - 0.2, eave - SINK_MM], [y1 + 0.2, eave - SINK_MM], [(y0 + y1) / 2, kit.H - 1]], x0, x1));
    else kit.add('wood', prismY([[x0 - 0.2, eave - SINK_MM], [x1 + 0.2, eave - SINK_MM], [(x0 + x1) / 2, kit.H - 1]], y0, y1));
    const gable = long ? x0 : y0;
    const across = long ? [y0, y1] : [x0, x1];
    const midA = (across[0] + across[1]) / 2;
    const glass = [[midA - 6, eave + 1], [midA + 6, eave + 1], [midA, eave + 13]];
    kit.add('glow', long ? prismX(glass, gable - 0.3, gable + SINK_MM) : prismY(glass, gable - 0.3, gable + SINK_MM));
    for (const share of [0.3, 0.7]) {
      const at = long ? x0 + (x1 - x0) * share : y0 + (y1 - y0) * share;
      kit.cut(long ? box(at - 2, y0 - 1, kit.H * 0.25, at + 2, y0 + 1.5, kit.H * 0.45) : box(x0 - 1, at - 2, kit.H * 0.25, x0 + 1.5, at + 2, kit.H * 0.45));
    }
    for (const offset of [0, 1.6]) {
      const at = (long ? x1 : y1) - 4 - offset;
      kit.add('festiveRed', long ? box(at - 0.5, y0 - 1.2, CURB_MM, at + 0.5, y0 + SINK_MM, kit.H * 0.38) : box(x0 - 1.2, at - 0.5, CURB_MM, x0 + SINK_MM, at + 0.5, kit.H * 0.38));
    }
    const chimney = long ? [x1 - 6, (y0 + y1) / 2 + 3] : [(x0 + x1) / 2 + 3, y1 - 6];
    kit.add('concrete', box(chimney[0] - 2, chimney[1] - 2, eave - SINK_MM, chimney[0] + 2, chimney[1] + 2, kit.H - 0.6));
    kit.add('snowStub', box(chimney[0] - 2.2, chimney[1] - 2.2, kit.H - 1.2, chimney[0] + 2.2, chimney[1] + 2.2, kit.H));
    kit.anchors.smoke.push([chimney[0], chimney[1], kit.H]);
  },

  // Nutcracker theatre: a concrete house with a proscenium arch, red curtains, a bulb marquee and two guards
  nutcracker(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, y0 + 4, 0, x1, y1, kit.H * 0.85));
    kit.add('concrete', box(x0, y0, 0, x1, y0 + 4.2, CURB_MM * 1.5));
    kit.add('concrete', prismY([[midX - 14, kit.H * 0.85 - SINK_MM], [midX + 14, kit.H * 0.85 - SINK_MM], [midX, kit.H - 0.5]], y0 + 4, y0 + 10));
    kit.cut(prismY([[midX - 9, CURB_MM * 1.5], [midX + 9, CURB_MM * 1.5], [midX + 9, kit.H * 0.5], [midX, kit.H * 0.62], [midX - 9, kit.H * 0.5]], y0 + 3, y0 + 8));
    kit.add('dark', box(midX - 9, y0 + 7.6, CURB_MM * 1.5, midX + 9, y0 + 8, kit.H * 0.6));
    for (const side of [-1, 1]) kit.add('festiveRed', prismY([[midX + side * 9, CURB_MM * 1.5], [midX + side * 5.5, CURB_MM * 1.5], [midX + side * 8, kit.H * 0.45], [midX + side * 9, kit.H * 0.5]], y0 + 6.5, y0 + 7.6));
    for (let x = x0 + 2; x <= x1 - 2; x += 2.5) kit.add('lamp', cyl(x, y0 + 3.9, kit.H * 0.7, kit.H * 0.7 + 1, 0.55, 0.55, 6));
    for (const side of [-1, 1]) {
      const gx = midX + side * 13;
      kit.add('festiveRed', cyl(gx, y0 + 2, CURB_MM * 1.5 - SINK_MM, CURB_MM * 1.5 + 7, 1.4, 1.2, 10));
      kit.add('cookie', cyl(gx, y0 + 2, CURB_MM * 1.5 + 7 - SINK_MM, CURB_MM * 1.5 + 9, 1.1, 1.1, 10));
      kit.add('dark', cyl(gx, y0 + 2, CURB_MM * 1.5 + 9 - SINK_MM, CURB_MM * 1.5 + 12, 1.3, 1.1, 10));
      kit.add('lamp', box(gx - 1.5, y0 + 0.4, CURB_MM * 1.5 + 4, gx + 1.5, y0 + 1, CURB_MM * 1.5 + 4.6));
    }
  },

  // Gingerbread Mansion: cookie walls to the footprint edge, iced roof, a central gable, striped columns, gumdrop turrets
  gingerbreadmansion(kit) {
    const inset = kit.inset;
    const [x0, y0, x1, y1] = [inset, inset, kit.W - inset, kit.D - inset];
    const wall = kit.H * 0.62;
    const midX = (x0 + x1) / 2;
    kit.slab('cookie', inset, 0, wall);
    pitchedRoof(kit, [x0 + 3, y0 + 3, x1 - 3, y1 - 3], wall - SINK_MM, 'cookie');
    kit.add('cookie', prismY([[midX - 9, wall - SINK_MM], [midX + 9, wall - SINK_MM], [midX, kit.H - 1]], y0, y0 + 6));
    kit.add('snow', box(x0, y0 - 0.2, wall - 1, x1, y0 + 0.6, wall));
    kit.cut(prismY([[midX - 3, 0], [midX + 3, 0], [midX + 3, 8], [midX, 10.5], [midX - 3, 8]], y0 - 1, y0 + 2), 'cookie');
    kit.add('festiveRed', box(midX - 3, y0 + 1.8, 0, midX + 3, y0 + 2.2, 9));
    for (const side of [-1, 1]) for (let z = 0, band = 0; z < wall - 1; z += 1.8, band++) kit.add(band % 2 ? 'snow' : 'festiveRed', cyl(midX + side * 5, y0 + 0.4, z, Math.min(wall - 1, z + 1.8 + SINK_MM), 0.8, 0.8, 8));
    for (const wx of [x0 + 7, x1 - 7]) {
      kit.add('festiveGreen', box(wx - 2.2, y0 - 0.3, wall * 0.35, wx + 2.2, y0 + SINK_MM, wall * 0.7));
      kit.add('snowStub', box(wx - 2.6, y0 - 0.5, wall * 0.7, wx + 2.6, y0 + SINK_MM, wall * 0.7 + 0.6));
    }
    for (const [cx, cy] of [[x0 + 3, y0 + 3], [x1 - 3, y0 + 3], [x0 + 3, y1 - 3], [x1 - 3, y1 - 3]]) {
      kit.add('cookie', cyl(cx, cy, wall - SINK_MM, wall + 4, 2.6, 2.6, ROUND));
      kit.add((cx < midX) === (cy < (y0 + y1) / 2) ? 'festiveRed' : 'festiveGreen', cyl(cx, cy, wall + 4 - SINK_MM, wall + 6.5, 2.4, 0.8, ROUND));
    }
  },

  // Ice Palace: ice-block walls in courses, two round towers with pointed caps, battlements and an arched door
  icepalace(kit) {
    const inset = kit.inset;
    const [x0, y0, x1, y1] = [inset, inset, kit.W - inset, kit.D - inset];
    const long = x1 - x0 >= y1 - y0;
    const wall = kit.H * 0.62;
    kit.slab('ice', inset, 0, wall);
    courses(kit, 'ice', 3, wall - 1);
    const towers = long ? [[x0 + 6, (y0 + y1) / 2], [x1 - 6, (y0 + y1) / 2]] : [[(x0 + x1) / 2, y0 + 6], [(x0 + x1) / 2, y1 - 6]];
    for (const [cx, cy] of towers) {
      kit.add('ice', cyl(cx, cy, wall - SINK_MM, kit.H * 0.84, 5, 4.6, ROUND));
      kit.add('ice', pyramid(cx, cy, kit.H * 0.84 - SINK_MM, kit.H - 0.5, 5.2, 0.2));
      kit.add('snowStub', cyl(cx, cy, kit.H * 0.84 - SINK_MM, kit.H * 0.84 + 0.6, 5.3, 5.3, ROUND));
    }
    const [a0, a1] = long ? [x0 + 12, x1 - 12] : [y0 + 12, y1 - 12];
    for (let a = a0, step = 0; a < a1 - 1; a += 3, step++) if (step % 2 === 0) kit.add('ice', long ? box(a, y0, wall - SINK_MM, a + 2, y1, wall + 2.5) : box(x0, a, wall - SINK_MM, x1, a + 2, wall + 2.5));
    const doorX = (x0 + x1) / 2;
    kit.cut(prismY([[doorX - 3, 0], [doorX + 3, 0], [doorX + 3, 9], [doorX, 12], [doorX - 3, 9]], y0 - 1, y0 + 2.5), 'ice');
    kit.add('lamp', box(doorX - 3, y0 + 2.3, 0, doorX + 3, y0 + 2.7, 11));
  },

  // Toy Factory: a sawtooth-roofed concrete works, a candy-striped smoking stack, a gear sign and a loading door
  toyfactory(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const wall = kit.H * 0.5;
    kit.add('concrete', box(x0, y0, 0, x1, y1, wall));
    const teeth = 4;
    for (let tooth = 0; tooth < teeth; tooth++) {
      const a = x0 + ((x1 - x0) / teeth) * tooth;
      kit.add('concrete', prismY([[a, wall - SINK_MM], [a + (x1 - x0) / teeth, wall - SINK_MM], [a + (x1 - x0) / teeth, kit.H * 0.78]], y0 + 8, y1));
      kit.add('glow', prismY([[a + (x1 - x0) / teeth - 0.6, wall + 0.5], [a + (x1 - x0) / teeth - SINK_MM, wall + 0.5], [a + (x1 - x0) / teeth - SINK_MM, kit.H * 0.74], [a + (x1 - x0) / teeth - 0.6, kit.H * 0.74]], y0 + 9, y1 - 1));
    }
    const stack = [x1 - 6, y0 + 4];
    for (let z = wall - SINK_MM, band = 0; z < kit.H - 0.5; z += 2.5, band++) kit.add(band % 2 ? 'snow' : 'festiveRed', cyl(stack[0], stack[1], z, Math.min(kit.H - 0.5, z + 2.5 + SINK_MM), 2.2, 2.0, ROUND));
    kit.anchors.smoke.push([stack[0], stack[1], kit.H - 0.5]);
    const gearX = x0 + 10;
    kit.add('steel', prismY([[gearX - 4, wall * 0.45], [gearX + 4, wall * 0.45], [gearX + 4, wall * 0.9], [gearX - 4, wall * 0.9]], y0 - 0.4, y0 + SINK_MM));
    for (let tooth = 0; tooth < 8; tooth++) {
      const angle = (tooth / 8) * Math.PI * 2;
      kit.add('steelStub', box(gearX + Math.cos(angle) * 4.3 - 0.6, y0 - 0.5, wall * 0.675 + Math.sin(angle) * 2.6 - 0.6, gearX + Math.cos(angle) * 4.3 + 0.6, y0, wall * 0.675 + Math.sin(angle) * 2.6 + 0.6));
    }
    kit.cut(box((x0 + x1) / 2 - 5, y0 - 1, CURB_MM, (x0 + x1) / 2 + 5, y0 + 3, wall * 0.75));
    kit.add('darkStub', box((x0 + x1) / 2 - 5, y0 + 2.6, CURB_MM, (x0 + x1) / 2 + 5, y0 + 3, wall * 0.75));
    for (const [dx, group] of [[-3, 'festiveRed'], [0, 'festiveGreen'], [3, 'lamp']]) kit.add(group, box((x0 + x1) / 2 + dx - 1.2, y0 + 0.4, CURB_MM - SINK_MM, (x0 + x1) / 2 + dx + 1.2, y0 + 2.8, CURB_MM + 2.4));
  },

  // Santa's Workshop: a two-storey timber-and-concrete hall, a steep snowy roof, great glowing doors, a bell cupola, a sleigh
  workshop(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const wall = kit.H * 0.55;
    kit.add('concrete', box(x0, y0 + 6, 0, x1, y1, wall));
    kit.add('concrete', box(x0, y0, 0, x1, y0 + 6.2, CURB_MM * 1.5));
    kit.add('wood', box(x0 + 0.5, y0 + 5.6, kit.H * 0.25, x1 - 0.5, y0 + 6.2, wall - 0.5));
    const ridge = pitchedRoof(kit, [x0, y0 + 6, x1, y1], wall - SINK_MM, 'dark');
    kit.add('snow', prismX([[y0 + 5.5, wall + 0.3], [y0 + 9, wall + 0.3], [y0 + 9, wall + 1.6]], x0, x1));
    kit.cut(prismY([[midX - 7, CURB_MM * 1.5], [midX + 7, CURB_MM * 1.5], [midX + 7, kit.H * 0.3], [midX, kit.H * 0.38], [midX - 7, kit.H * 0.3]], y0 + 5, y0 + 9));
    kit.add('glow', box(midX - 7, y0 + 8.6, CURB_MM * 1.5, midX + 7, y0 + 9, kit.H * 0.36));
    kit.add('festiveGreen', box(midX - 2.5, y0 + 5.2, kit.H * 0.4, midX + 2.5, y0 + 5.6 + SINK_MM, kit.H * 0.4 + 5));
    kit.add('festiveRed', box(midX - 0.8, y0 + 5, kit.H * 0.4, midX + 0.8, y0 + 5.2 + SINK_MM, kit.H * 0.4 + 1.6));
    const cupola = [midX, (y0 + 6 + y1) / 2];
    kit.add('wood', box(cupola[0] - 3, cupola[1] - 3, ridge - 2, cupola[0] + 3, cupola[1] + 3, kit.H * 0.9));
    kit.cut(box(cupola[0] - 3.5, cupola[1] - 1.5, kit.H * 0.82, cupola[0] + 3.5, cupola[1] + 1.5, kit.H * 0.88), 'wood');
    kit.add('lamp', cyl(cupola[0], cupola[1], kit.H * 0.82 - SINK_MM, kit.H * 0.86, 1.2, 0.6, 10));
    kit.add('dark', pyramid(cupola[0], cupola[1], kit.H * 0.9 - SINK_MM, kit.H - 0.5, 3.6, 0.2));
    const chimney = [x1 - 7, y1 - 7];
    kit.add('concrete', box(chimney[0] - 2.2, chimney[1] - 2.2, wall - SINK_MM, chimney[0] + 2.2, chimney[1] + 2.2, kit.H * 0.85));
    kit.anchors.smoke.push([chimney[0], chimney[1], kit.H * 0.85]);
    for (const dx of [-1, 1]) for (let z = CURB_MM * 1.5 - SINK_MM, band = 0; z < kit.H * 0.3; z += 1.6, band++) kit.add(band % 2 ? 'snow' : 'festiveRed', cyl(midX + dx * 10, y0 + 2.5, z, Math.min(kit.H * 0.3, z + 1.6 + SINK_MM), 0.8, 0.8, 8));
    const sleigh = x0 + 3;
    kit.add('festiveRed', prismY([[sleigh, CURB_MM * 1.5 + 1], [sleigh + 7, CURB_MM * 1.5 + 1], [sleigh + 8, CURB_MM * 1.5 + 4], [sleigh - 0.5, CURB_MM * 1.5 + 3]], y0 + 1, y0 + 4.5));
    for (const y of [y0 + 1.2, y0 + 4.3]) kit.add('steel', box(sleigh - 1, y - 0.3, CURB_MM * 1.5 - SINK_MM, sleigh + 8, y + 0.3, CURB_MM * 1.5 + 1.1));
  },

  // Snow machine: a low concrete plant room, a steel drum and a snow cannon arching up from it, a heap of snow below
  snowmachine(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const house = kit.H * 0.3;
    kit.add('concrete', box(x0, y0, 0, x1, y1, house));
    for (let slat = 0; slat < 5; slat++) kit.add('steelStub', box(x0 + 4, y0 - 0.3, CURB_MM + 2 + slat * 1.6, midX - 2, y0 + SINK_MM, CURB_MM + 2.6 + slat * 1.6));
    const drum = Math.min(x1 - x0, y1 - y0) * 0.22;
    kit.add('steel', cyl(midX, midY, house - SINK_MM, kit.H * 0.5, drum, drum, ROUND));
    kit.add('ice', cyl(midX, midY, kit.H * 0.5 - SINK_MM, kit.H * 0.52, drum * 0.8, drum * 0.8, ROUND));
    const from = [midX, midY, kit.H * 0.5];
    const to = [x1 - 5, y0 + 5, kit.H * 0.88];
    const segments = 16;
    for (let step = 0; step < segments; step++) {
      const share = step / segments;
      const point = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, from[2] + (to[2] - from[2]) * Math.sin((share * Math.PI) / 2)];
      const reach = (kit.H * 0.38) / segments + 1.6;
      kit.add('steel', cyl(point[0], point[1], point[2] - SINK_MM, point[2] + reach, 2.2 - share * 0.6, 2.2 - share * 0.6, 10));
    }
    kit.add('ice', cyl(to[0], to[1], to[2] - 1, to[2] + 1.6, 2.2, 1.4, 10));
    const heap = [x0 + 7, y1 - 7];
    for (let layer = 0; layer < 4; layer++) kit.add('snow', cyl(heap[0], heap[1], house - SINK_MM + layer * 1.1, house + (layer + 1) * 1.1, 5.5 - layer * 1.3, 5.5 - layer * 1.3, ROUND));
    kit.add('darkStub', box(x1 - 7, y1 - 0.3, CURB_MM + 3, x1 - 3, y1 + SINK_MM, CURB_MM + 7));
    kit.add('glow', box(x1 - 6, y1 - 0.2, CURB_MM + 5, x1 - 4, y1 + SINK_MM + 0.1, CURB_MM + 6));
    // Power intake panel set into the wall around the port
    kit.add('darkStub', box(x1 - 16, y1 - 0.3, CURB_MM + 2, x1 - 10, y1 + SINK_MM, CURB_MM + 8));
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
