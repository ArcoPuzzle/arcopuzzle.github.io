import { box, cyl, prism, prismX, prismY, pyramid } from './kit.js';
import { CURB_MM, SINK_MM, ROUND, BULBS, LIT_BULBS, starPoints, ball, inner, ngon, strut, face, deco, snowCap, gable, cane, star, tree, present, peppermint, wreath, pane, door, wallLights, sagLights, toy, TOY_KINDS, deerHead } from './festiveparts.js';
import { SPECIAL_RECIPES } from './festivespecials.js';

// Frost Line festive module looks: solid bodies carved inside the footprint; small colour details drawn only
const SNOW_CAP_MM = 1; // snow lying on a top
const PIER_MM = 13; // the string lights' junction pier, where power comes in
const COURSE_MM = 3.1; // height of one snow block course
const GROOVE_MM = 0.35; // depth and height of a course groove
const BLOCKS = 9; // snow blocks round one igloo course
const DOME_MM = { radius: 11.6, wall: 8.5, y: 13.2 }; // igloo: radius, upright part, centre set back behind the tunnel
const DOME_POWER = 2.35; // roundness of the dome's shoulder, 2 is an ellipse
const TUNNEL_MM = { half: 5, tall: 10.5, open: 3, depth: 7 }; // igloo entrance: half width, height, half opening, depth
const AWNING_MM = 2.5; // the cocoa stand's awning reach past its hatch wall
const COOKIE_MM = { radius: [2.3, 3.1], thick: 1.05, count: 46 }; // cookies on the mountain: radius range, thickness, how many
export const HEAP_MM = { x: 13.6, y: 11, radius: 9.2, tall: 14 }; // the cookie mountain: middle, base radius, height
const DRIFT_MM = { tops: [4.6, 7.4, 6.2, 9.6, 8.4, 6, 5], feet: [6.2, 7.8, 9.4, 8, 8.6, 7, 6.4], slices: 19, lump: 0.15, profile: [[0, 1], [0.16, 0.97], [0.34, 0.76], [0.52, 0.52], [0.7, 0.34], [0.88, 0.2]] }; // snow fence: top and reach along the drift, slices, how lumpy, its slope as shares of reach and top
const STACK_LIGHTS = [0.27, 0.6, 0.78]; // chimney stack: heights of its bulb strings, share of the piece
const BOILER_MM = { ledge: 6, back: 6.4, wall: 30, drum: 8, roof: 5 }; // boiler room: foot height, front wall set back, eaves, boiler radius, roof tooth
const FIR_MM = { from: 8.4, radius: 10, tiers: 9, star: 3.1, string: 24, turns: 6.5, gap: 2.3, bauble: 0.95 }; // the plaza's fir: lowest boughs, radius, layers of boughs, star radius, height the post strings meet it, turns and spacing of its lights, bauble radius
const BAUBLES = ['festiveRed', 'gold', 'candyBlue', 'trim']; // bauble colours in turn
export const POOL_MM = { rim: 8.6, milk: 7.4, wall: 1.7 }; // pool of milk: rim height, milk level, wall thickness

// A cookie lying at a tilt, chips on its upper side
function cookie(kit, at, normal, radius, dark, hold) {
  const half = COOKIE_MM.thick / 2;
  const move = (distance) => at.map((value, axis) => value + normal[axis] * distance);
  kit.add(dark ? 'biscuitDark' : 'biscuit', strut(move(-half), move(half), radius, 12));
  // A core inside the heap holds the cookie
  kit.add('biscuitDark', strut(at, hold, 0.7, 6));
  const side = Math.abs(normal[2]) > 0.95 ? [1, 0, 0] : [-normal[1], normal[0], 0].map((value) => value / Math.hypot(normal[0], normal[1]));
  const up = [normal[1] * side[2] - normal[2] * side[1], normal[2] * side[0] - normal[0] * side[2], normal[0] * side[1] - normal[1] * side[0]];
  for (const [a, b] of [[0.45, 0.2], [-0.4, 0.45], [-0.15, -0.5], [0.4, -0.45]]) {
    const spot = (distance) => at.map((value, axis) => value + side[axis] * a * radius + up[axis] * b * radius + normal[axis] * distance);
    deco(kit, [['darkStub', strut(spot(half - 0.1), spot(half + 0.22), radius * 0.13, 6)]]);
  }
}

// The plaza's fir: layered boughs in a tall cone, lit strings winding round, baubles and snow; gives its radius at a height
function grandFir(kit, x, y, top) {
  const { from, radius, tiers } = FIR_MM;
  const step = (top - from) / tiers;
  const layers = Array.from({ length: tiers }, (unused, tier) => {
    const low = from + step * tier;
    const wide = radius * (1 - tier / tiers) ** 0.92;
    const last = tier === tiers - 1;
    return { low, wide, high: last ? top : low + step * 1.75, narrow: last ? 0.35 : wide * 0.36 };
  });
  const surface = (z) => Math.max(0.3, ...layers.filter(({ low, high }) => z >= low && z <= high).map(({ low, high, wide, narrow }) => wide + ((narrow - wide) * (z - low)) / (high - low)));
  const at = (angle, reach, z) => [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, z];
  layers.forEach(({ low, high, wide, narrow }, tier) => {
    kit.add('pine', cyl(x, y, low, high, wide, narrow, ROUND));
    // Bough tips past the skirt, every other one a shade darker
    const boughs = Math.max(6, Math.round(wide * 1.7));
    for (let bough = 0; bough < boughs; bough++) {
      const angle = ((bough + (tier % 2) * 0.5) / boughs) * Math.PI * 2;
      deco(kit, [[bough % 2 ? 'leafGreen' : 'festiveGreen', strut(at(angle, wide * 0.6, low + step * 0.62), at(angle, wide * 1.07, low - 0.25), 0.62, 5)]]);
      if ((bough + tier) % 3 === 0) deco(kit, [['snowStub', strut(at(angle, wide * 0.7, low + step * 0.62), at(angle, wide * 1.02, low + 0.35), 0.5, 5)]]);
      // Baubles hang from the tips between
      if ((bough + tier) % 3 === 1) {
        const [bx, by] = at(angle, wide * 1.03, 0);
        const size = FIR_MM.bauble * (0.65 + 0.35 * (wide / radius));
        deco(kit, ball(BAUBLES[(bough + tier) % BAUBLES.length], bx, by, low - size * 0.9, size));
      }
    }
  });
  // One string of lights from the tip down to the lowest boughs
  const spot = (share) => {
    const z = top - 2 - (top - 2 - from - 1.2) * share;
    return at(Math.sqrt(share) * FIR_MM.turns * Math.PI * 2, surface(z) + 0.35, z);
  };
  let share = 0.02;
  let last = spot(share);
  for (let bulb = 0; share < 1; bulb++) {
    const reach = Math.hypot(last[0] - x, last[1] - y);
    share += (FIR_MM.gap * Math.sqrt(share)) / (Math.max(1, reach) * FIR_MM.turns * Math.PI);
    const next = spot(Math.min(1, share));
    deco(kit, [['darkStub', strut(last, next, 0.14, 4)]]);
    deco(kit, [[LIT_BULBS[bulb % LIT_BULBS.length], cyl(next[0], next[1], next[2] - 0.6, next[2] + 0.6, 0.62, 0.45, 7)]]);
    last = next;
  }
  return surface;
}

export const FESTIVE_RECIPES = {
  // Hearth: a brick fireplace, an arched fire, a timber mantel with stockings, a stepped breast up to the flue
  hearth(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const wall = 14.5;
    const front = face('S', y0);
    kit.add('brick', box(x0, y0, 0, x1, y1, wall));
    kit.add('brick', pyramid(midX, midY, wall, 19, (x1 - x0) / 2, 5.2));
    kit.add('brick', box(midX - 4.6, midY - 4.6, 18, midX + 4.6, midY + 4.6, kit.H - 2));
    kit.add('concrete', box(midX - 5.4, midY - 5.4, kit.H - 2.8, midX + 5.4, midY + 5.4, kit.H - SNOW_CAP_MM));
    kit.cut(prismY([[midX - 4.6, 1.6], [midX + 4.6, 1.6], [midX + 4.6, 7.4], [midX + 2.6, 9.4], [midX - 2.6, 9.4], [midX - 4.6, 7.4]], y0 - 1, y0 + 7), 'brick');
    kit.add('soot', box(midX - 4.8, y0 + 6.5, 1.4, midX + 4.8, y0 + 7.3, 9.6));
    kit.add('concrete', box(x0 + 1.2, y0 - 1, 0, x1 - 1.2, y0 + 2, 1.7));
    // Mantel beam
    kit.add('wood', box(x0 - 0.6, y0 - 1.3, 11.4, x1 + 0.6, y0 + 1, 13));
    for (const [dx, dz] of [[-1.7, 0], [1.7, 0], [0, 1.5]]) deco(kit, [['woodStub', strut([midX + dx - 1.9, y0 + 3.6, 2.5 + dz], [midX + dx + 1.9, y0 + 4.2, 2.5 + dz], 0.85)]]);
    for (const [dx, dy, tall, wide] of [[-1.9, 4.4, 4.2, 1.5], [1.7, 4.8, 4.8, 1.6], [0, 3.8, 5.6, 1.9]]) deco(kit, [['ember', cyl(midX + dx, y0 + dy, 2.6, 2.6 + tall, wide, 0.2, 7)], ['flame', cyl(midX + dx, y0 + dy - 0.7, 2.6, 2.6 + tall * 0.7, wide * 0.6, 0.15, 7)]]);
    [[-7.4, 'festiveRed'], [7.4, 'leafGreen']].forEach(([dx, group]) => {
      const a = midX + dx;
      deco(kit, [[group, front.poly([[a - 0.8, 7.6], [a + 0.8, 7.6], [a + 0.8, 11.2], [a - 0.8, 11.2]], 1.1)], [group, front.poly([[a - 0.8, 6.6], [a + 1.7, 6.6], [a + 1.7, 7.7], [a - 0.8, 8]], 1.1)], ['snowStub', front.box(a - 1, a + 1, 10.4, 11.4, 1.3)]]);
    });
    wreath(kit, face('S', midY - 4.6), midX, 21, 1.6);
    for (const dx of [-6.6, 6.6]) deco(kit, [['trim', cyl(midX + dx, y0 - 0.3, 12.8, 14.8, 0.45, 0.45, 8)], ['flame', cyl(midX + dx, y0 - 0.3, 14.7, 15.6, 0.35, 0.05, 6)]]);
    deco(kit, [['festiveGreen', front.box(x0 - 0.3, x1 + 0.3, 12.8, 13.5, 0.9)]]);
    for (let step = 0; step < 5; step++) deco(kit, [[BULBS[step], front.poly(ngon(x0 + 2.2 + step * 3.65, 13.1, 0.55, 6), 1.4)]]);
    // Bricks standing proud here and there
    for (const [side, plane, rows] of [['S', y0, [[x0 + 2.4, 3], [x1 - 2.2, 4.6], [x0 + 2, 5.4]]], ['E', x1, [[8, 4], [15, 8], [11, 11], [18, 3]]], ['W', x0, [[8, 9], [16, 5], [12, 2.4]]], ['N', y1, [[7, 4], [16, 9], [12, 6]]]]) for (const [a, z] of rows) deco(kit, [['accentRed', face(side, plane).box(a - 1.2, a + 1.2, z, z + 1, 0.22)]]);
    kit.add('snow', box(midX - 5.4, midY - 5.4, kit.H - 1.2, midX + 5.4, midY + 5.4, kit.H));
    kit.anchors.smoke.push([midX, midY, kit.H]);
  },

  // String lights: a concrete footing, two posts and two sagging runs of coloured bulbs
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
      deco(kit, [['snowStub', cyl(x, midY, postTop + 0.6, postTop + 1.6, 1.1, 0.4, 8)]]);
    }
    sagLights(kit, [x0 + 2, midY, postTop], [x1 - 2, midY, postTop], 2.4);
    sagLights(kit, [x0 + 2, midY, postTop - 4], [x1 - 2, midY, postTop - 4], 2.4);
    snowCap(kit, x0 + 4.8, y0 + 4.8, x1 - 4.8, y1 - 4.8, PIER_MM + 0.8);
  },

  // Snow fence: timber slats on a concrete curb, a drift banked against it
  snowfence(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midY = (y0 + y1) / 2;
    kit.add('concrete', box(x0, midY - 2.5, 0, x1, midY + 2.5, CURB_MM * 2));
    for (let x = x0 + 1; x < x1 - 0.5; x += 2.4) {
      const top = kit.H * 0.6 + ((x * 7) % 3);
      kit.add('wood', box(x, midY - 0.6, CURB_MM * 2 - SINK_MM, x + 1.2, midY + 0.6, top));
      deco(kit, [['snowStub', box(x - 0.15, midY - 0.75, top - 0.1, x + 1.35, midY + 0.75, top + 0.6)]]);
    }
    for (const z of [kit.H * 0.25, kit.H * 0.5]) kit.add('wood', box(x0, midY + 0.5, z, x1, midY + 1.3, z + 1.2));
    // The drift: thin slices whose height, reach and lumps run on from one to the next
    const { tops, feet, slices, lump, profile } = DRIFT_MM;
    const along = (list, share) => {
      const at = share * (list.length - 1);
      const low = Math.min(list.length - 2, Math.floor(at));
      const mix = (1 - Math.cos((at - low) * Math.PI)) / 2;
      return list[low] * (1 - mix) + list[low + 1] * mix;
    };
    const wide = (x1 - x0) / slices;
    const edge = midY - 0.4;
    for (let slice = 0; slice < slices; slice++) {
      const share = slice / (slices - 1);
      const [top, reach] = [along(tops, share), along(feet, share)];
      const outline = profile.map(([out, up], step) => [edge - reach * out, top * up * (1 + (step ? lump * Math.sin(slice * 0.5 + step * 2.1) : 0))]);
      kit.add('snow', prismX([[edge - reach, 0], [edge, 0], ...outline], x0 + slice * wide - (slice ? 0.15 : 0), x0 + (slice + 1) * wide));
    }
    // Loose snow blown through to the far side
    for (const [dx, dy, radius] of [[4.6, 3.8, 2.3], [13.4, 4.4, 3], [17, 3.6, 1.9]]) {
      kit.add('snow', cyl(x0 + dx, midY + dy, 0, radius * 0.24, radius, radius * 0.8, 11));
      kit.add('snow', cyl(x0 + dx, midY + dy, radius * 0.22, radius * 0.42, radius * 0.8, radius * 0.35, 11));
    }
  },

  // Hot cocoa stand: a concrete kiosk with a serving hatch, a striped awning and a mug on the roof
  cocoastand(kit) {
    const [x0, edge, x1, y1] = inner(kit);
    const y0 = edge + AWNING_MM;
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, kit.H * 0.7));
    kit.cut(box(x0 + 2.5, y0 - 1, kit.H * 0.3, x1 - 2.5, y0 + 4, kit.H * 0.55));
    kit.add('concrete', box(x0 + 1.5, y0 - 0.5, kit.H * 0.28, x1 - 1.5, y0 + 4, kit.H * 0.3));
    for (let stripe = 0; stripe < 6; stripe++) {
      const sx = x0 + ((x1 - x0) / 6) * stripe;
      kit.add(stripe % 2 ? 'festiveRed' : 'trim', prismX([[edge, kit.H * 0.6], [y0 + 2, kit.H * 0.68], [y0 + 2, kit.H * 0.7], [edge, kit.H * 0.62]], sx, sx + (x1 - x0) / 6));
    }
    deco(kit, [['glow', box(x0 + 2.6, y0 + 3.7, kit.H * 0.31, x1 - 2.6, y0 + 4.1, kit.H * 0.54)]]);
    for (const dx of [-4.5, -1.5, 1.8]) deco(kit, [['festiveRed', cyl(midX + dx, y0 + 0.8, kit.H * 0.3 - SINK_MM, kit.H * 0.3 + 1.6, 0.7, 0.8, 10)], ['cookieStub', cyl(midX + dx, y0 + 0.8, kit.H * 0.3 + 1.5, kit.H * 0.3 + 1.7, 0.6, 0.6, 10)]]);
    // The mug
    kit.add('cookie', cyl(midX, midY, kit.H * 0.7 - SINK_MM, kit.H * 0.92, 3.4, 3.2, ROUND));
    kit.add('milk', cyl(midX, midY, kit.H * 0.9, kit.H * 0.93, 2.8, 2.8, ROUND));
    kit.add('cookie', box(midX + 3, midY - 0.6, kit.H * 0.76, midX + 5, midY + 0.6, kit.H * 0.86));
    for (const [dx, dy] of [[-1, 0.8], [0.9, 0.6], [0, -1.1]]) deco(kit, [['snowStub', box(midX + dx - 0.6, midY + dy - 0.6, kit.H * 0.92, midX + dx + 0.6, midY + dy + 0.6, kit.H * 0.95)]]);
    // Snow on the roof, a menu board, a wreath and bulbs under the awning
    snowCap(kit, x0, y0 + 1.4, x1, y1, kit.H * 0.7, 0.6);
    const shop = face('S', y0);
    deco(kit, [['woodStub', shop.box(midX - 5.6, midX + 0.4, 1, 6.6, 0.35)], ['darkStub', shop.box(midX - 5.1, midX - 0.1, 1.5, 6.1, 0.5)], ...[[5, 2.6], [3.9, 3.4], [2.8, 2]].map(([z, wide]) => ['trim', shop.box(midX - 4.5, midX - 4.5 + wide, z, z + 0.4, 0.65)])]);
    wreath(kit, shop, midX + 4.6, 4, 1.7);
    for (let step = 0; step < 7; step++) deco(kit, [[BULBS[step % BULBS.length], cyl(x0 + 1.6 + step * ((x1 - x0 - 3.2) / 6), edge + 0.4, kit.H * 0.6 - 1.2, kit.H * 0.6 + 0.1, 0.6, 0.4, 8)]]);
    wallLights(kit, face('E', x1), y0 + 1, y1 - 1, kit.H * 0.66);
    wallLights(kit, face('W', x0), y0 + 1, y1 - 1, kit.H * 0.66);
  },

  // Chimney stack: the brick chimney with a snow cap and a wreath; its smoke counts as smoke
  chimneystack(kit, base) {
    base(kit);
    const midX = kit.W / 2;
    const midY = kit.D / 2;
    // The shaft leans in, so the wreath hangs where its wall is at this height
    wreath(kit, face('S', midY - 6.6), midX, kit.H * 0.42, 2.6);
    // A small fire door glowing at its foot, logs and presents by it, bulbs round the shaft
    const hearth = face('S', midY - 7);
    deco(kit, [['trim', hearth.poly([[midX - 2.6, 3.4], [midX + 2.6, 3.4], [midX + 2.6, 7.4], [midX + 1.3, 9], [midX - 1.3, 9], [midX - 2.6, 7.4]], 0.5, 1.4)], ['ember', hearth.poly([[midX - 1.9, 3.8], [midX + 1.9, 3.8], [midX + 1.9, 7.2], [midX + 0.9, 8.3], [midX - 0.9, 8.3], [midX - 1.9, 7.2]], 0.75, 1.4)], ['flame', hearth.poly([[midX - 1.2, 3.9], [midX + 1.2, 3.9], [midX + 0.5, 5.8], [midX, 7.2], [midX - 0.6, 5.6]], 0.95, 1.4)]]);
    for (const share of STACK_LIGHTS) for (const dir of ['S', 'N', 'E', 'W']) {
      const reach = 6.3 - share * 1.4;
      wallLights(kit, face(dir, dir === 'S' ? midY - reach : dir === 'N' ? midY + reach : dir === 'E' ? midX + reach : midX - reach), midX - reach + 0.6, midX + reach - 0.6, kit.H * share, 2.2);
    }
    kit.add('snow', prismY([[kit.clear, 3.8], [midX - 2, 3.8], [midX - 4.5, 7.5], [kit.clear + 1, 5]], midY - 7, midY + 6));
    kit.add('snow', prismY([[midX + 2, 3.8], [kit.W - kit.clear, 3.8], [kit.W - kit.clear - 1, 4.6], [midX + 5, 6]], midY - 7, midY + 6));
  },

  // Igloo: a dome of snow blocks over the whole cell with an arched entrance tunnel
  igloo(kit) {
    const midX = kit.W / 2;
    const { radius, wall, y } = DOME_MM;
    const top = kit.H - 0.3;
    const rings = Math.round(top / COURSE_MM);
    const height = top / rings;
    const wide = (z) => (z <= wall ? radius : Math.max(1.6, radius * Math.max(0, 1 - ((z - wall) / (top + 0.4 - wall)) ** DOME_POWER) ** (1 / DOME_POWER)));
    for (let ring = 0; ring < rings; ring++) kit.add('snow', cyl(midX, y, height * ring, height * (ring + 1) + 0.02, wide(height * ring), wide(height * (ring + 1)), 24));
    // Joints between the blocks
    if (kit.forms) for (let ring = 0; ring < rings - 1; ring++) {
      const low = height * ring;
      const reach = wide(low + height * 0.5);
      if (ring > 0) {
        for (let block = 0; block < 24; block++) {
          const [a, b] = [((block - 0.52) / 24) * Math.PI * 2, ((block + 0.52) / 24) * Math.PI * 2];
          const spot = (angle, out) => [midX + Math.cos(angle) * out, y + Math.sin(angle) * out];
          kit.cut(prism([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [spot(a, wide(low) - GROOVE_MM - 0.1), spot(a, wide(low) + 1), spot(b, wide(low) + 1), spot(b, wide(low) - GROOVE_MM - 0.1)], low - GROOVE_MM / 2, low + GROOVE_MM / 2), 'snow');
        }
      }
      const blocks = Math.max(5, Math.round((BLOCKS * reach) / radius));
      for (let block = 0; block < blocks; block++) {
        const angle = ((block + (ring % 2) * 0.5) / blocks) * Math.PI * 2;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const inside = Math.min(wide(low), wide(low + height)) * Math.cos(Math.PI / 24) - GROOVE_MM;
        kit.cut(prism([midX, y, 0], [cos, sin, 0], [-sin, cos, 0], [0, 0, 1], [[inside, -GROOVE_MM / 2], [radius + 2, -GROOVE_MM / 2], [radius + 2, GROOVE_MM / 2], [inside, GROOVE_MM / 2]], low, low + height), 'snow');
      }
    }
    // Entrance tunnel
    const { half, tall, open, depth } = TUNNEL_MM;
    const arch = (wideHalf, high) => [[midX - wideHalf, 0], [midX + wideHalf, 0], [midX + wideHalf, high * 0.55], [midX + wideHalf * 0.7, high * 0.87], [midX, high], [midX - wideHalf * 0.7, high * 0.87], [midX - wideHalf, high * 0.55]];
    kit.add('snow', prismY(arch(half, tall), kit.inset, depth));
    kit.cut(prismY(arch(open, tall - 2.6), kit.inset - 1, depth - 1), 'snow');
    deco(kit, [['darkStub', prismY(arch(open + 0.2, tall - 2.5), depth - 1.3, depth - 0.9)]]);
    deco(kit, [['flame', cyl(midX, depth - 2.2, 0, 1.6, 0.8, 0.7, 8)], ['trim', cyl(midX, depth - 2.2, 1.5, 2, 1, 0.5, 8)]]);
    const mouth = face('S', kit.inset);
    for (const [a, z] of [[-4, 2.2], [-4, 4.6], [-3.3, 7.2], [0, 9.1], [3.3, 7.2], [4, 4.6], [4, 2.2]]) deco(kit, [['iceStub', mouth.box(midX + a - 0.8, midX + a + 0.8, z - 0.8, z + 0.8, 0.3)]]);
    wreath(kit, mouth, midX, 9.4, 1);
  },

  // Gingerbread house: cookie walls to the footprint edge, a dark gingerbread roof dripping with icing, candy all over
  gingerbreadhouse(kit) {
    const inset = kit.inset;
    const [x0, y0, x1, y1] = [inset, inset, kit.W - inset, kit.D - inset];
    const wall = 16;
    const midX = (x0 + x1) / 2;
    const front = face('S', y0);
    const back = face('N', y1);
    kit.slab('cookie', inset, 0, wall);
    gable(kit, [x0, y0, x1, y1], wall - SINK_MM, kit.H - 0.2, 'cookieDark');
    // Porch gable over the door
    kit.add('cookie', prismY([[midX - 7.5, wall - SINK_MM], [midX + 7.5, wall - SINK_MM], [midX, kit.H - 1.4]], y0, y0 + 9));
    for (const dir of [-1, 1]) kit.add('snow', prismY([[midX + dir * 8.2, wall - 0.9], [midX + dir * 8.2, wall + 0.7], [midX, kit.H - 0.4], [midX, kit.H - 2.2]], y0 - 0.4, y0 + 8));
    kit.add('brick', box(x1 - 9, y1 - 9, wall, x1 - 5.5, y1 - 5.5, kit.H - 1.2));
    kit.add('snow', box(x1 - 9.4, y1 - 9.4, kit.H - 1.5, x1 - 5.1, y1 - 5.1, kit.H - 0.3));
    door(kit, front, midX, 0, 5.4, 9.6, 'candyBlue', 'snowStub');
    peppermint(kit, front, midX, 18.6, 1.9);
    for (const share of [0.14, 0.32, 0.68, 0.86]) {
      const a = x0 + (x1 - x0) * share;
      pane(kit, front, a, 5.4, 3.6, 5, { frame: 'snowStub', arch: true });
      pane(kit, back, a, 5.4, 3.6, 5, { frame: 'snowStub', arch: true });
    }
    for (const [side, plane] of [['W', x0], ['E', x1]]) {
      const end = face(side, plane);
      pane(kit, end, kit.D / 2, 5.4, 4.4, 5.6, { frame: 'snowStub', arch: true });
      peppermint(kit, end, kit.D / 2, 18.4, 2.1);
    }
    // Icing under the eaves and gumdrops along the foot
    for (const wallFace of [front, back]) for (let step = 0; step < 17; step++) {
      const a = x0 + ((x1 - x0) / 17) * step;
      if (wallFace === front && Math.abs(a + 1.4 - midX) < 7) continue;
      deco(kit, [['snowStub', wallFace.box(a, a + (x1 - x0) / 17, wall - 1.1 - [0, 1.1, 0.4, 0.8][step % 4], wall + 0.3, 0.6)]]);
    }
    for (let step = 0; step < 12; step++) {
      const a = x0 + 2.4 + step * 4.1;
      if (Math.abs(a - midX) < 4) continue;
      for (const wallFace of [front, back]) deco(kit, [[BULBS[step % BULBS.length], wallFace.poly([[a - 1, 0.6], [a + 1, 0.6], [a + 0.7, 2.2], [a - 0.7, 2.2]], 0.8)]]);
    }
    for (const [x, y] of [[x0 + 0.9, y0 + 0.5], [x1 - 0.9, y0 + 0.5]]) for (let z = 0, band = 0; z < wall - 0.5; z += 1.7, band++) deco(kit, [[band % 2 ? 'snowStub' : 'festiveRed', cyl(x, y, z, Math.min(wall - 0.5, z + 1.7), 1.1, 1.1, 10)]]);
  },

  // Elf bunkhouse: two little cabins with closed gable roofs, one red and one green, round windows over bright doors
  elfbunkhouse(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const wall = 13.5;
    const mid = (x0 + x1) / 2;
    const front = face('S', y0);
    const back = face('N', y1);
    kit.add('concrete', box(x0, y0, 0, x1, y1, wall));
    // Snow fills the valley between the roofs
    kit.add('snow', prismY([[mid - 1.6, wall - SINK_MM], [mid + 1.6, wall - SINK_MM], [mid + 1.6, wall + 1.5], [mid - 1.6, wall + 1.5]], y0 - 0.9, y1 + 0.9));
    [[x0, mid, 'candyRed', 'leafGreen'], [mid, x1, 'pine', 'festiveRed']].forEach(([from, to, roof, paint], cabin) => {
      const a = (from + to) / 2;
      gable(kit, [from, y0 - 0.8, to, y1 + 0.8], wall - SINK_MM, kit.H - 0.3, roof, { axis: 'y', cover: 0.5 });
      // Timber gable ends stand just proud of the roof
      const inset = 1.7;
      const rise = (kit.H - 1.4 - wall) / ((to - from) / 2);
      kit.add('wood', prismY([[from + inset, wall - SINK_MM], [to - inset, wall - SINK_MM], [a, wall + ((to - from) / 2 - inset) * rise - 0.6]], y0 - 1, y1 + 1));
      for (const wallFace of [face('S', y0 - 1), face('N', y1 + 1)]) deco(kit, [['trim', wallFace.poly(ngon(a, 17.4, 2.2, 12), 0.3)], ['glow', wallFace.poly(ngon(a, 17.4, 1.75, 12), 0.45)], ['trim', wallFace.box(a - 0.18, a + 0.18, 15.7, 19.1, 0.6)], ['trim', wallFace.box(a - 1.7, a + 1.7, 17.22, 17.58, 0.6)]]);
      door(kit, front, a - 3.6, 0, 4, 8.4, paint);
      pane(kit, front, a + 3.8, 4.2, 4.2, 4.2);
      pane(kit, back, a, 4.2, 4.6, 4.2);
      // A curled elf hat tip with a bell
      deco(kit, [['gold', cyl(a, y0 - 0.2, kit.H - 0.7, kit.H - 0.1, 0.9, 0.7, 10)]]);
      deco(kit, [[cabin ? 'festiveRed' : 'candyYellow', box(a - 5.6, y0 - 1.4, 0, a - 1.6, y0, 0.5)]]);
    });
    pane(kit, face('W', x0), kit.D / 2, 4.2, 4.4, 4.4);
    pane(kit, face('E', x1), kit.D / 2, 4.2, 4.4, 4.4);
    wallLights(kit, front, x0 + 1, x1 - 1, 11.6);
    wallLights(kit, back, x0 + 1, x1 - 1, 11.6);
    present(kit, mid, y0 - 0.9, SINK_MM, 1.8, 1.6, 2);
  },

  // Ice rink: a low concrete rim around a sheet of ice, floodlight poles in two corners
  icerink(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const ice = CURB_MM * 1.1;
    kit.add('concrete', box(x0, y0, 0, x1, y1, CURB_MM * 1.5));
    kit.carve(kit.clear + 1.5, CURB_MM * 0.8, CURB_MM * 2);
    kit.add('ice', box(x0 + 1.5, y0 + 1.5, CURB_MM * 0.8 - SINK_MM, x1 - 1.5, y1 - 1.5, ice));
    for (const [x, y] of [[x0 + 1, y0 + 1], [x1 - 1, y1 - 1]]) {
      kit.add('steel', cyl(x, y, CURB_MM, kit.H - 2, 0.6, 0.5, 8));
      kit.add('lamp', box(x - 1.2, y - 1.2, kit.H - 2.5, x + 1.2, y + 1.2, kit.H - 1.5));
    }
    deco(kit, [['festiveRed', box(midX - 0.25, y0 + 1.6, ice - 0.1, midX + 0.25, y1 - 1.6, ice + 0.08)]]);
    for (const dx of [-12, 12]) deco(kit, [['candyBlue', box(midX + dx - 0.25, y0 + 1.6, ice - 0.1, midX + dx + 0.25, y1 - 1.6, ice + 0.08)]]);
    deco(kit, [['candyBlue', cyl(midX, midY, ice - 0.1, ice + 0.06, 3.2, 3.2, 20)], ['iceStub', cyl(midX, midY, ice - 0.1, ice + 0.1, 2.7, 2.7, 20)]]);
    for (const [a, b] of [[[x0 + 6, y0 + 4], [midX - 4, y1 - 4]], [[midX + 4, y0 + 5], [x1 - 6, y1 - 6]], [[x0 + 9, y1 - 5], [midX - 6, midY]]]) deco(kit, [['snowStub', strut([...a, ice], [...b, ice], 0.14, 4)]]);
    sagLights(kit, [x0 + 1, y0 + 1, kit.H - 3], [x1 - 1, y1 - 1, kit.H - 3], 4, 3.4);
    for (const [x, y] of [[x0 + 4, y1 - 0.8], [x1 - 9, y0 + 0.8], [x0 + 20, y0 + 0.8]]) deco(kit, [['snowStub', cyl(x, y, CURB_MM * 1.5 - 0.1, CURB_MM * 1.5 + 1, 1.1, 0.4, 8)]]);
  },

  // Post office: a concrete hall under a snowy roof, an envelope sign, a big red post box and parcels at the counter
  postoffice(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const wall = 17;
    const hall = y0 + 5;
    const midX = (x0 + x1) / 2;
    const front = face('S', hall);
    kit.add('concrete', box(x0, hall, 0, x1, y1, wall));
    kit.add('concrete', box(x0, y0, 0, x1, hall + SINK_MM, CURB_MM));
    gable(kit, [x0, hall - 0.8, x1, y1 + 0.6], wall - SINK_MM, 23.6, 'candyRed', { cover: 0.55 });
    // The envelope over the door
    kit.add('concrete', prismY([[midX - 7, wall - 1], [midX + 7, wall - 1], [midX + 7, 21.4], [midX, 23.7], [midX - 7, 21.4]], hall - 0.6, hall + 5));
    const sign = face('S', hall - 0.6);
    deco(kit, [['trim', sign.box(midX - 4.6, midX + 4.6, 15.4, 21.2, 0.5)], ['festiveRed', sign.poly([[midX - 4.6, 21.2], [midX + 4.6, 21.2], [midX, 17.6]], 0.75)], ['trim', sign.poly([[midX - 3.7, 21.2], [midX + 3.7, 21.2], [midX, 18.3]], 0.9)], ['gold', sign.poly(ngon(midX, 18, 0.9, 10), 1.1)]]);
    door(kit, front, midX, CURB_MM, 5, 9.6, 'festiveRed');
    for (const dx of [-16, -9.5, 9.5, 16]) pane(kit, front, midX + dx, 6, 4, 5.4);
    // Letter slots
    for (const dx of [-16, -9.5, 9.5, 16]) deco(kit, [['darkStub', front.box(midX + dx - 1.6, midX + dx + 1.6, 3, 3.7, 0.3)], ['gold', front.box(midX + dx - 1.9, midX + dx + 1.9, 2.7, 3, 0.45)]]);
    for (const [side, plane] of [['W', x0], ['E', x1]]) pane(kit, face(side, plane), (hall + y1) / 2, 6, 4.6, 5.4);
    for (const dx of [-15, -5, 5, 15]) pane(kit, face('N', y1), midX + dx, 6, 4, 5.4);
    wallLights(kit, front, x0 + 1, x1 - 1, 14);
    // Post box
    const [bx, by] = [x0 + 4, y0 + 2.4];
    kit.add('candyRed', cyl(bx, by, 0, 8.4, 1.9, 1.9, ROUND));
    kit.add('candyRed', cyl(bx, by, 8.2, 9.6, 2.3, 1.2, ROUND));
    deco(kit, [['darkStub', box(bx - 1, by - 2.1, 6.4, bx + 1, by - 1.5, 7)], ['trim', box(bx - 0.8, by - 2, 4, bx + 0.8, by - 1.6, 5.6)], ['snowStub', cyl(bx, by, 9.2, 10.3, 1.8, 0.8, ROUND)]]);
    present(kit, x0 + 9.6, y0 + 2.4, CURB_MM, 3, 2.6, 0);
    present(kit, x1 - 4, y0 + 2.4, CURB_MM, 3.4, 3, 2);
    present(kit, x1 - 8.4, y0 + 2, CURB_MM, 2.6, 2, 4);
    present(kit, x1 - 4.2, y0 + 2.4, CURB_MM + 3, 2, 1.7, 1);
    // A sack of letters
    deco(kit, [['cookieStub', cyl(x1 - 12.6, y0 + 2.4, CURB_MM - 0.1, CURB_MM + 3.6, 1.9, 1.3, 10)], ['trim', box(x1 - 13.6, y0 + 2, CURB_MM + 3, x1 - 12.4, y0 + 2.3, CURB_MM + 5)], ['trim', box(x1 - 12.8, y0 + 2.6, CURB_MM + 3, x1 - 11.8, y0 + 2.9, CURB_MM + 4.6)]]);
  },

  // Boiler room: one factory hall with the boiler half built into its front wall, a sawtooth roof and a stack
  boilerroom(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const { ledge, back, wall, drum, roof } = BOILER_MM;
    const z = ledge + drum - 1.4;
    // One room: a tall brick and steel hall on a full concrete foot, its front wall set back
    kit.add('concrete', box(x0, y0, 0, x1, y1, ledge));
    kit.add('concrete', box(x0, y0 + back, ledge - SINK_MM, x1, y1, wall));
    kit.add('steel', box(x0 - 0.3, y0 + back - 0.3, wall - 1.6, x1 + 0.3, y1 + 0.3, wall));
    // The boiler, half in the wall
    kit.add('steel', prismY(ngon(midX, z, drum), y0 + 0.9, y0 + back + 4));
    for (const y of [y0 + 1.6, y0 + back - 1.8]) kit.add('rust', prismY(ngon(midX, z, drum + 0.5), y, y + 1.3));
    const wallFace = face('S', y0 + back);
    deco(kit, [['rust', wallFace.poly(ngon(midX, z, drum + 1.3, 20), 0.5)]]);
    const front = face('S', y0 + 0.9);
    kit.add('rust', front.poly(ngon(midX, z - 0.8, 4.7), 0.8));
    const fire = z - 0.8;
    deco(kit, [['darkStub', front.poly(ngon(midX, fire, 3.9), 1.05)], ['ember', front.poly(ngon(midX, fire, 3.3), 1.2)], ['flame', front.poly([[midX - 2.2, fire - 2.4], [midX + 2.2, fire - 2.4], [midX + 1.1, fire + 0.3], [midX + 0.6, fire - 0.7], [midX, fire + 2.2], [midX - 0.6, fire - 0.5], [midX - 1.3, fire + 0.6]], 1.35)]]);
    for (const dx of [-1.9, -0.65, 0.65, 1.9]) deco(kit, [['darkStub', front.box(midX + dx - 0.18, midX + dx + 0.18, fire - 3, fire + 3, 1.55)]]);
    for (let step = 0; step < 12; step++) deco(kit, [['steelStub', front.poly(ngon(midX + Math.cos((step / 6) * Math.PI) * 6.6, z + Math.sin((step / 6) * Math.PI) * 6.6, 0.42, 6), 0.35)]]);
    deco(kit, [['gold', front.poly(ngon(midX, z + 5.4, 1.5, 12), 0.6)], ['trim', front.poly(ngon(midX, z + 5.4, 1.1, 12), 0.8)], ['festiveRed', front.poly([[midX - 0.2, z + 5.2], [midX + 0.2, z + 5.2], [midX + 0.6, z + 6.2]], 1)]]);
    // Pipes from the boiler up the wall and through it, a red valve wheel on one
    for (const dir of [-1, 1]) {
      const px = midX + dir * 7.4;
      kit.add('rust', cyl(px, y0 + back - 0.7, z + 2, wall - 3.4, 1, 1, 10));
      kit.add('rust', strut([px, y0 + back - 0.7, wall - 3.8], [px, y0 + back + 1, wall - 3.8], 1, 10));
      deco(kit, [['steelStub', cyl(px, y0 + back - 0.7, wall - 7.4, wall - 6.6, 1.35, 1.35, 10)]]);
    }
    deco(kit, [['festiveRed', wallFace.poly(ngon(midX + 7.4, wall - 9.6, 1.6, 10), 2.2, -1.8)], ['darkStub', wallFace.poly(ngon(midX + 7.4, wall - 9.6, 0.5, 8), 2.4, -1.8)]]);
    // Tall factory windows all round, bulbs under the steel band
    const window = (side, plane, a, low, wide, tall) => {
      const pane = face(side, plane);
      const parts = [['steelStub', pane.box(a - wide / 2 - 0.4, a + wide / 2 + 0.4, low - 0.4, low + tall + 0.4, 0.25)], ['glow', pane.box(a - wide / 2, a + wide / 2, low, low + tall, 0.4)]];
      for (let bar = 1; bar < 3; bar++) parts.push(['steelStub', pane.box(a - wide / 2 + (wide / 3) * bar - 0.13, a - wide / 2 + (wide / 3) * bar + 0.13, low, low + tall, 0.55)]);
      for (let bar = 1; bar < 4; bar++) parts.push(['steelStub', pane.box(a - wide / 2, a + wide / 2, low + (tall / 4) * bar - 0.13, low + (tall / 4) * bar + 0.13, 0.55)]);
      deco(kit, parts);
    };
    for (const [side, plane] of [['W', x0], ['E', x1]]) for (const a of [y0 + back + 3.6, y1 - 3.6]) window(side, plane, a, ledge + 3, 4.6, 13);
    for (const dx of [-5, 5]) window('N', y1, midX + dx, ledge + 3, 5.4, 13);
    for (const [side, plane] of [['W', x0], ['E', x1]]) wallLights(kit, face(side, plane), y0 + back + 0.6, y1 - 0.6, wall - 2.6);
    wallLights(kit, wallFace, x0 + 3.6, x1 - 3.6, wall - 2.6);
    // A sawtooth factory roof, its steep sides glazed, snow on the slopes
    const teeth = 2;
    const tooth = (x1 - x0) / teeth;
    for (let step = 0; step < teeth; step++) {
      const from = x0 + step * tooth;
      kit.add('steel', prismY([[from, wall - SINK_MM], [from + tooth, wall - SINK_MM], [from + 0.6, wall + roof], [from, wall + roof]], y0 + back, y1));
      kit.add('snow', prismY([[from + 0.4, wall + roof - 0.4], [from + tooth - 1.6, wall + 0.5], [from + tooth - 1.2, wall + 1.2], [from + 0.8, wall + roof + 0.6]], y0 + back + 0.3, y1 - 0.3));
      deco(kit, [['glow', face('W', from).box(y0 + back + 1, y1 - 1, wall + 1.2, wall + roof - 0.8, 0.2)]]);
    }
    // One stack out of the roof, banded, with a collar at its foot
    const [sx, sy] = [midX + 3, midY + 3.4];
    kit.add('steel', cyl(sx, sy, wall, wall + roof + 1.6, 3.8, 3.4, ROUND));
    kit.add('rust', cyl(sx, sy, wall, kit.H - 1, 2.8, 2.3, ROUND));
    for (const share of [0.35, 0.7]) kit.add('steel', cyl(sx, sy, wall + roof + (kit.H - wall - roof) * share, wall + roof + (kit.H - wall - roof) * share + 1, 2.95, 2.95, ROUND));
    kit.add('steel', cyl(sx, sy, kit.H - 3, kit.H - 1.2, 2.8, 2.8, ROUND));
    kit.add('rust', cyl(sx, sy, kit.H - 1.4, kit.H, 2.4, 2.6, ROUND));
    // Coal by the fire, a ladder up one side, snow on the ledge
    for (const [dx, radius] of [[-8, 1.5], [-6.4, 1.1], [7.6, 1.3]]) deco(kit, [['darkStub', cyl(midX + dx, y0 + 1.9, ledge - 0.1, ledge + radius * 0.9, radius, radius * 0.4, 7)]]);
    for (const x of [x0 + 0.5, x1 - 2.1]) deco(kit, [['snowStub', box(x, y0 + 0.2, ledge - 0.1, x + 1.6, y0 + back - 0.4, ledge + 0.5)]]);
    kit.anchors.smoke.push([sx, sy, kit.H]);
  },

  // Reindeer stable: a timber barn with four stalls, reindeer looking out, a fenced yard with hay and a trough
  reindeerstable(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const wall = 13.6;
    const base = CURB_MM * 1.5;
    const barn = y0 + 15;
    const midX = (x0 + x1) / 2;
    const front = face('S', barn);
    kit.add('concrete', box(x0, y0, 0, x1, y1, base));
    kit.add('wood', box(x0 + 0.5, barn, base - SINK_MM, x1 - 0.5, y1 - 0.5, wall));
    gable(kit, [x0, barn - 1.4, x1, y1], wall - SINK_MM, 23.8, 'candyRed', { cover: 0.55 });
    // Hayloft gable in the middle
    kit.add('wood', prismY([[midX - 7, wall - 1], [midX + 7, wall - 1], [midX + 7, 17.4], [midX, 23], [midX - 7, 17.4]], barn - 1.6, barn + 10));
    for (const dir of [-1, 1]) kit.add('snow', prismY([[midX + dir * 8, 16.2], [midX + dir * 8, 17.6], [midX, 23.9], [midX, 22.4]], barn - 2.2, barn + 9));
    const loft = face('S', barn - 1.6);
    deco(kit, [['darkStub', loft.poly([[midX - 3, 14.4], [midX + 3, 14.4], [midX + 3, 17.8], [midX, 19.8], [midX - 3, 17.8]], 0.2)], ['clothOchre', loft.poly([[midX - 2.7, 14.4], [midX + 2.7, 14.4], [midX + 1.8, 16.4], [midX - 1.6, 16.8]], 0.7)]]);
    deco(kit, [['gold', loft.poly(ngon(midX, 21, 0.8, 8), 0.4)]]);
    const stalls = [-16.5, -8.2, 8.2, 16.5];
    for (const dx of stalls) kit.cut(box(midX + dx - 3, barn - 1, base, midX + dx + 3, barn + 5, wall - 2), 'wood');
    stalls.forEach((dx, index) => {
      const a = midX + dx;
      deco(kit, [['darkStub', box(a - 3, barn + 4.7, base, a + 3, barn + 5.1, wall - 2)]]);
      deco(kit, [[index % 2 ? 'festiveGreen' : 'festiveRed', box(a - 3, barn - 0.2, base - 0.1, a + 3, barn + 0.5, base + 4.4)], ['trim', strut([a - 2.7, barn - 0.3, base + 0.6], [a + 2.7, barn - 0.3, base + 3.9], 0.28, 4)], ['trim', box(a - 3.1, barn - 0.4, base + 4, a + 3.1, barn + 0.6, base + 4.6)]]);
      deerHead(kit, a, barn + 1.8, base + 3, 1.55, index === 2);
    });
    // The wide middle door
    deco(kit, [['trim', front.box(midX - 3.7, midX + 3.7, base, 11.6, 0.3)], ['festiveRed', front.box(midX - 3.2, midX + 3.2, base, 11.1, 0.5)], ['trim', front.box(midX - 0.15, midX + 0.15, base, 11.1, 0.7)]]);
    wreath(kit, face('S', barn - 0.5), midX, 8, 1.5);
    for (const [side, plane, middle] of [['W', x0 + 0.5, 32], ['E', x1 - 0.5, 32]]) for (const dy of [-6, 6]) pane(kit, face(side, plane), middle + dy, 6, 4, 4.6);
    for (const dx of [-15, -5, 5, 15]) pane(kit, face('N', y1 - 0.5), midX + dx, 6, 4, 4.6);
    wallLights(kit, front, x0 + 1.5, x1 - 1.5, 12.6);
    // Yard fence with a gate gap, hay and a trough
    for (const x of [x0 + 1, x0 + 7.5, x0 + 14, x1 - 14, x1 - 7.5, x1 - 1]) kit.add('woodDark', box(x - 0.6, y0 + 0.4, base - SINK_MM, x + 0.6, y0 + 1.6, base + 5));
    for (const y of [y0 + 7.6]) for (const x of [x0 + 1, x1 - 1]) kit.add('woodDark', box(x - 0.6, y - 0.6, base - SINK_MM, x + 0.6, y + 0.6, base + 5));
    for (const z of [base + 1.6, base + 3.6]) {
      for (const [from, to] of [[x0 + 1, x0 + 14], [x1 - 14, x1 - 1]]) kit.add('woodDark', box(from, y0 + 0.7, z, to, y0 + 1.3, z + 0.8));
      for (const x of [x0 + 1, x1 - 1]) kit.add('woodDark', box(x - 0.3, y0 + 1, z, x + 0.3, barn + 0.5, z + 0.8));
    }
    kit.add('wood', box(x0 + 4, y0 + 4.6, base - SINK_MM, x0 + 12, y0 + 7.6, base + 2.2));
    deco(kit, [['leafGreen', box(x0 + 4.5, y0 + 5.1, base + 2, x0 + 11.5, y0 + 7.1, base + 2.7)]]);
    for (const [x, y, z] of [[x1 - 5, y0 + 5, 0], [x1 - 9.4, y0 + 5.4, 0], [x1 - 7.2, y0 + 5.2, 2.8]]) deco(kit, [['clothOchre', box(x - 2, y - 1.4, base + z - 0.1, x + 2, y + 1.4, base + z + 2.8)], ['woodStub', box(x - 1.1, y - 1.5, base + z - 0.1, x - 0.7, y + 1.5, base + z + 2.9)], ['woodStub', box(x + 0.7, y - 1.5, base + z - 0.1, x + 1.1, y + 1.5, base + z + 2.9)]]);
    // One reindeer out in the yard
    const [dx, dy] = [midX + 3, y0 + 8.5];
    deco(kit, [['cookieStub', prismX(ngon(dy, base + 5.2, 1.7, 10), dx - 3, dx + 2.4)], ...[[-2.4, -0.9], [-2.4, 0.9], [1.8, -0.9], [1.8, 0.9]].map(([lx, ly]) => ['cookieStub', cyl(dx + lx, dy + ly, base - 0.1, base + 4.6, 0.42, 0.5, 6)]), ['festiveRed', prismX(ngon(dy, base + 5.2, 1.85, 10), dx - 1.2, dx + 0.8)], ['snowStub', cyl(dx - 3.1, dy, base + 5.6, base + 6.8, 0.6, 0.4, 8)]]);
    deerHead(kit, dx + 1.9, dy - 0.2, base + 5.6, 1.5, true);
  },

  // Toy assembly line: a sawtooth shed behind a long conveyor, toys passing under a striped press
  toyassembly(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const wall = 14.5;
    const shed = y0 + 8;
    const belt = 5.2;
    const front = face('S', shed);
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, shed, 0, x1, y1, wall));
    const teeth = 4;
    const pitch = (x1 - x0) / teeth;
    for (let tooth = 0; tooth < teeth; tooth++) {
      const a = x0 + pitch * tooth;
      kit.add('concrete', prismY([[a, wall - SINK_MM], [a + pitch, wall - SINK_MM], [a + pitch, 21]], shed, y1));
      deco(kit, [['snowStub', prismY([[a + 1, wall + 0.55], [a + pitch - 0.2, 20.9], [a + pitch - 0.2, 21.6], [a + 1, wall + 1.2]], shed + 0.6, y1 - 0.6)]]);
      deco(kit, [['glow', box(a + pitch - 0.1, shed + 1, wall + 0.8, a + pitch + 0.25, y1 - 1, 20)]]);
      deco(kit, [['festiveRed', front.poly([[a + pitch - 0.4, wall - 0.4], [a + pitch - 0.4, 20.6], [a + pitch - 1.6, 19.6], [a + pitch - 1.6, wall - 0.4]], 0.25)]]);
    }
    // The conveyor's bed, its belt and rails
    kit.add('concrete', box(x0, y0 + 0.6, 0, x1, shed + SINK_MM, belt - 1));
    kit.add('steel', box(x0, y0, belt - 1.6, x1, shed + SINK_MM, belt - 0.4));
    kit.add('soot', box(x0, y0 + 1, belt - 0.6, x1, shed - 1, belt));
    for (let x = x0 + 1.4; x < x1; x += 2.75) deco(kit, [['steelStub', box(x, y0 + 1, belt - 0.05, x + 0.3, shed - 1, belt + 0.06)]]);
    const side = face('S', y0 + 0.6);
    for (let x = x0 + 2.6; x < x1 - 1; x += 5.55) deco(kit, [['gold', side.poly(ngon(x, 2, 1.1, 10), 0.3)], ['darkStub', side.poly(ngon(x, 2, 0.45, 8), 0.5)]]);
    // The press straddles the belt
    for (const y of [y0 + 0.2, shed - 1]) kit.add('candyRed', box(midX - 3, y, belt - 1.2, midX + 3, y + 1, 12.6));
    kit.add('candyRed', box(midX - 3.6, y0, 12, midX + 3.6, shed + SINK_MM, 15.4));
    const press = face('S', y0);
    for (const dx of [-2.6, -0.9, 0.8]) deco(kit, [['trim', press.poly([[midX + dx, 12.1], [midX + dx + 0.9, 12.1], [midX + dx + 1.8, 15.3], [midX + dx + 0.9, 15.3]], 0.2)]]);
    deco(kit, [['steelStub', cyl(midX, y0 + 4, 10.2, 12.2, 1.3, 1.3, 10)], ['gold', cyl(midX, y0 + 4, 9.5, 10.4, 1.9, 1.9, 12)]]);
    deco(kit, [['lamp', cyl(midX - 2, y0 + 1.6, 15.2, 16.6, 0.7, 0.4, 8)], ['festiveRed', cyl(midX + 2, y0 + 1.6, 15.2, 16.6, 0.7, 0.4, 8)]]);
    const first = kit.variant.seed % TOY_KINDS.length;
    [-19, -14.4, -9.8, -5.4, 0, 5.6, 10.2, 14.8].forEach((dx, index) => {
      // Past the press the toys come out wrapped
      if (index >= 5) present(kit, midX + dx, y0 + 4, belt, 3.4, 2.8, index + first);
      else toy(kit, TOY_KINDS[(index + first) % TOY_KINDS.length], midX + dx, y0 + 4, belt, 1.45);
    });
    for (const dx of [-17, -9.5, 9.5, 17]) pane(kit, front, midX + dx, 8.4, 4.4, 3.6);
    for (const [wallSide, plane] of [['W', x0], ['E', x1]]) pane(kit, face(wallSide, plane), (shed + y1) / 2, 6, 4.6, 5);
    for (const dx of [-15, -5, 5, 15]) pane(kit, face('N', y1), midX + dx, 6, 4.6, 5);
  },

  // Christmas tree plaza: a great fir in a stone ring, gold star, presents, and light strings to four candy posts
  treeplaza(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const deck = CURB_MM * 1.5;
    const ring = 5.4;
    kit.add('concrete', box(x0, y0, 0, x1, y1, deck));
    kit.add('concrete', cyl(midX, midY, deck - SINK_MM, 3.6, 14.4, 14.4, 28));
    kit.add('concrete', cyl(midX, midY, 3.4, ring, 12.6, 12.6, 28));
    kit.add('snow', cyl(midX, midY, ring - SINK_MM, ring + 0.8, 11.8, 10, 28));
    kit.add('wood', cyl(midX, midY, ring - SINK_MM, FIR_MM.from + 3, 1.9, 1.6, 12));
    const surface = grandFir(kit, midX, midY, kit.H - FIR_MM.star * 1.9);
    // The star stands on the tip
    kit.add('gold', cyl(midX, midY, kit.H - FIR_MM.star * 2.4, kit.H - FIR_MM.star * 1.4, 0.4, 0.3, 8));
    for (const shape of [prismY(starPoints(midX, kit.H - FIR_MM.star - 0.1, FIR_MM.star), midY - 0.5, midY + 0.5), prismX(starPoints(midY, kit.H - FIR_MM.star - 0.1, FIR_MM.star), midX - 0.5, midX + 0.5)]) kit.add('starLit', shape);
    // Corner posts with light strings up to the tree
    for (const [px, py] of [[x0 + 2.4, y0 + 2.4], [x1 - 2.4, y0 + 2.4], [x0 + 2.4, y1 - 2.4], [x1 - 2.4, y1 - 2.4]]) {
      cane(kit, px, py, deck - SINK_MM, 17, 0.9, 1.8, 'x', px < midX ? 1 : -1);
      const reach = surface(FIR_MM.string) / Math.SQRT2;
      sagLights(kit, [px, py, 15], [midX + Math.sign(px - midX) * reach, midY + Math.sign(py - midY) * reach, FIR_MM.string], 1.4, 2.4, LIT_BULBS);
    }
    for (const [bx, by] of [[x0 + 1.5, midY], [x1 - 3, midY]]) kit.add('wood', box(bx, by - 3, deck - SINK_MM, bx + 1.5, by + 3, deck + 1.5));
    [[-15.5, -14, 3.8, 3.2, 0], [-11.2, -17.2, 3, 2.4, 2], [15.6, -13.6, 3.4, 3.4, 1], [12, -17, 2.8, 2, 4], [15.2, 13.8, 3.8, 2.8, 3], [-15.4, 13.6, 3.2, 3, 5]].forEach(([dx, dy, wide, tall, pick]) => present(kit, midX + dx, midY + dy, deck, wide, tall, pick));
  },

  // Snow machine: a snow cannon on a turning stand over a concrete pad, a drift building up in front of it
  snowmachine(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const pad = 7;
    const back = midY + 2.4;
    const hub = 15.6;
    kit.add('concrete', box(x0, back - 4.8, 0, x1, y1, pad));
    kit.add('concrete', box(x0, y0, 0, x1, back - 4.6, CURB_MM));
    // Turntable, pedestal and yoke
    kit.add('dark', cyl(midX, back, pad - SINK_MM, pad + 0.9, 4.4, 4.4, 20));
    kit.add('steel', cyl(midX, back, pad + 0.8, 10.4, 2.6, 2, ROUND));
    kit.add('steel', box(midX - 6, back - 1.3, 9.4, midX + 6, back + 1.3, 11));
    for (const dir of [-1, 1]) {
      kit.add('steel', box(midX + dir * 5, back - 1.3, 9.4, midX + dir * 6, back + 1.3, hub + 1.2));
      kit.add('dark', prismX(ngon(back, hub, 1.7), midX + dir * 4.4, midX + dir * 6.5));
    }
    // The barrel, tilted up toward the front
    const tilt = [0, -Math.cos(0.42), Math.sin(0.42)];
    const along = (distance) => [midX, back + tilt[1] * distance, hub + tilt[2] * distance];
    kit.add('candyRed', strut(along(-5.6), along(7.4), 4.9, 24));
    kit.add('snow', strut(along(-3.6), along(-1.9), 5.1, 24));
    kit.add('snow', strut(along(3), along(4.7), 5.1, 24));
    kit.add('steel', strut(along(7), along(8.6), 5.4, 24));
    kit.add('steel', strut(along(-6.6), along(-5.3), 5.2, 24));
    for (const group of ['candyRed', 'steel', 'snow']) kit.cut(strut(along(2.8), along(9.6), 4, 24), group);
    kit.add('dark', strut(along(2), along(3.6), 4.2, 24));
    kit.add('steel', strut(along(2), along(6.2), 1.2, 12));
    // Fan blades and the ring of nozzles
    const across = [1, 0, 0];
    const up = [0, Math.sin(0.42), Math.cos(0.42)];
    const spot = (angle, reach, distance) => along(distance).map((value, axis) => value + (across[axis] * Math.cos(angle) + up[axis] * Math.sin(angle)) * reach);
    for (let blade = 0; blade < 6; blade++) deco(kit, [['steelStub', strut(spot((blade / 6) * Math.PI * 2, 0.8, 5), spot((blade / 6) * Math.PI * 2 + 0.3, 3.9, 4.4), 0.5, 4)]]);
    for (let nozzle = 0; nozzle < 10; nozzle++) deco(kit, [[nozzle % 2 ? 'candyBlue' : 'iceStub', strut(spot((nozzle / 10) * Math.PI * 2, 4.7, 8.4), spot((nozzle / 10) * Math.PI * 2, 4.5, 9.2), 0.5, 7)]]);
    // Water hose down to the pad
    kit.add('ice', strut([midX - 4.6, back + 2.6, 12.4], [midX - 7.4, back + 3.6, pad - 1], 0.75, 9));
    kit.add('ice', strut([midX - 4.6, back + 2.6, 12.3], [midX - 2.6, back + 3, 13.6], 0.75, 9));
    // The drift in front, and control panels
    for (const [dx, dy, radius, tall] of [[0, 3.9, 3.8, 4.2], [-5.2, 3.3, 3, 2.7], [5.2, 3.5, 3.1, 3], [-9, 2.9, 2.2, 1.7], [9, 2.9, 2.1, 1.9]]) for (let layer = 0; layer < 3; layer++) kit.add('snow', cyl(midX + dx, y0 + dy, CURB_MM - SINK_MM, CURB_MM + tall * (0.55 + layer * 0.225), radius * (1 - layer * 0.24), radius * (0.72 - layer * 0.26), 14));
    const north = face('N', y1);
    deco(kit, [['darkStub', north.box(x0 + 2, x0 + 8, 1.8, 5.2, 0.3)], ['lamp', north.box(x0 + 2.6, x0 + 3.8, 3.4, 4.6, 0.5)], ['leafGreen', north.box(x0 + 4.4, x0 + 5.6, 3.4, 4.6, 0.5)], ['festiveRed', north.box(x0 + 6.2, x0 + 7.4, 3.4, 4.6, 0.5)]]);
    for (const [side, plane] of [['W', x0], ['E', x1]]) for (let slat = 0; slat < 3; slat++) deco(kit, [['steelStub', face(side, plane).box(midY + 2, midY + 8, 2 + slat * 1.4, 2.6 + slat * 1.4, 0.3)]]);
    kit.add('steel', box(x1 - 5, back + 3.4, pad - SINK_MM, x1 - 1.4, y1 - 1.6, pad + 3.6));
    deco(kit, [['candyBlue', box(x1 - 4.5, back + 3.2, pad + 0.9, x1 - 2, back + 3.5, pad + 2.7)], ['snowStub', box(x1 - 5, back + 3.4, pad + 3.5, x1 - 1.4, y1 - 1.6, pad + 4.1)]]);
  },

  // Mountain of Cookies: a small oven burst open in one corner, a mountain of cookies pouring out of its mouth
  cookies(kit) {
    const [x0, , , y1] = inner(kit);
    const [ox1, oy0] = [x0 + 9.4, y1 - 9];
    const oven = 10.6;
    kit.add('steel', box(x0, oy0, 0, ox1, y1, oven));
    kit.add('soot', box(x0 - 0.3, oy0 - 0.3, oven - 0.8, ox1 + 0.3, y1 + 0.3, oven + 0.4));
    kit.cut(box(x0 + 1.4, oy0 - 1, 2, ox1 - 1.4, oy0 + 6, 8.4), 'steel');
    deco(kit, [['ember', box(x0 + 1.4, oy0 + 5.6, 2, ox1 - 1.4, oy0 + 6.1, 8.4)], ['flame', box(x0 + 2.6, oy0 + 5.2, 2, ox1 - 2.6, oy0 + 5.7, 6)]]);
    // The door hangs off one hinge, the bent flue still stands
    deco(kit, [['steelStub', prism([x0 + 0.6, oy0 - 0.2, 5.2], [-0.5, -0.87, 0], [0.17, -0.1, 0.98], [-0.87, 0.5, 0], [[0, -3.4], [4.4, -3.4], [4.4, 3], [0, 3]], 0, 0.6)]]);
    kit.add('soot', cyl(x0 + 3.2, y1 - 3, oven - SINK_MM, 16.2, 1.3, 1.3, 12));
    kit.add('soot', strut([x0 + 3.2, y1 - 3, 15.7], [x0 + 4.6, y1 - 3.4, 20], 1.3, 12));
    kit.add('steel', strut([x0 + 4.5, y1 - 3.4, 19.6], [x0 + 4.9, y1 - 3.5, 20.9], 1.8, 12));
    deco(kit, [['festiveRed', box(x0 + 1.6, oy0 - 0.35, 8.8, x0 + 2.8, oy0 + 0.1, 9.6)], ['gold', box(x0 + 3.8, oy0 - 0.35, 8.8, x0 + 5, oy0 + 0.1, 9.6)], ['leafGreen', box(x0 + 6, oy0 - 0.35, 8.8, x0 + 7.2, oy0 + 0.1, 9.6)]]);
    // The mountain: a solid heart with cookies lying every way on it
    const { x: hx, y: hy, radius, tall } = HEAP_MM;
    const layers = 5;
    const slope = (share) => radius * (1 - share) ** 0.85;
    for (let layer = 0; layer < layers; layer++) kit.add('biscuitDark', cyl(hx, hy, (tall / layers) * layer, (tall / layers) * (layer + 1) + 0.02, slope(layer / layers) - 0.3, Math.max(0.5, slope((layer + 1) / layers) - 0.3), 12));
    // The slide of cookies inside the oven's mouth
    kit.add('biscuitDark', prismY([[x0 + 1.5, 0], [ox1 - 1.5, 0], [ox1 - 2, 5.6], [x0 + 2.4, 5]], hy, oy0 + 5));
    const rng = kit.styleRng;
    for (let index = 0; index < COOKIE_MM.count; index++) {
      const share = (index + 0.4) / COOKIE_MM.count;
      const height = share ** 1.15;
      const angle = index * 2.39996 + rng.range(-0.35, 0.35);
      const reach = slope(height);
      const size = rng.range(...COOKIE_MM.radius);
      const lean = rng.range(0.25, 1.15);
      const at = [hx + Math.cos(angle) * (reach - 0.9), hy + Math.sin(angle) * (reach - 0.9), Math.max(0.9 + size * Math.sin(lean) * 0.7, tall * height)];
      for (const [axis, high] of [[0, kit.W], [1, kit.D]]) at[axis] = Math.min(high - kit.clear - size + 1, Math.max(kit.clear + size - 1, at[axis]));
      if (at[0] < ox1 + 1.4 && at[1] > oy0 - 1.2) continue;
      cookie(kit, at, [Math.cos(angle) * Math.sin(lean), Math.sin(angle) * Math.sin(lean), Math.cos(lean)], size, rng.chance(0.3), [hx, hy, Math.min(at[2] + 0.5, tall * 0.7)]);
    }
    for (const [dx, dy, z] of [[3, -0.6, 4.6], [6.2, 0.6, 5.6], [4.7, -2.4, 6.2]]) cookie(kit, [x0 + dx, oy0 + dy, z], [rng.range(-0.3, 0.3), -0.45, 0.85].map((value, axis, all) => value / Math.hypot(...all)), 2.4, rng.chance(0.4), [x0 + dx, oy0 + 2.4, 3]);
    cookie(kit, [hx, hy, tall + 0.2], [0.2, -0.3, 0.93], 2.8, false, [hx, hy, tall - 3]);
    for (const group of ['biscuit', 'biscuitDark']) kit.cut(box(-1, -1, -5, kit.W + 1, kit.D + 1, 0), group);
  },

  // Pool of Milk: a square concrete pool brimming with milk, a giant milk bottle in the corner, a cookie to dunk
  milk(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const { rim, milk, wall } = POOL_MM;
    const midX = (x0 + x1) / 2;
    kit.add('concrete', box(x0, y0, 0, x1, y1, rim));
    kit.cut(box(x0 + wall, y0 + wall, 2, x1 - wall, y1 - wall, rim + 1));
    kit.add('milk', box(x0 + wall - 0.1, y0 + wall - 0.1, 1.8, x1 - wall + 0.1, y1 - wall + 0.1, milk));
    // Milk running over the front edge
    for (const [dx, wide, low] of [[-5.4, 1.5, 3], [-2.6, 1, 5], [4.6, 1.3, 4]]) deco(kit, [['snowStub', box(midX + dx - wide, y0 - 0.45, low, midX + dx + wide, y0 + wall + 0.2, rim + 0.35)], ['snowStub', prismY(ngon(midX + dx, low, wide, 10), y0 - 0.45, y0 + SINK_MM)]]);
    // The bottle
    const [bx, by] = [x1 - 6.2, y1 - 6.2];
    kit.add('milk', cyl(bx, by, 1.8, 14.4, 4.7, 4.7, ROUND));
    kit.add('milk', cyl(bx, by, 14.2, 18.4, 4.7, 2.2, ROUND));
    kit.add('milk', cyl(bx, by, 18.2, 21, 2.2, 2.2, ROUND));
    kit.add('candyRed', cyl(bx, by, 20.6, 22.8, 2.7, 2.5, ROUND));
    deco(kit, [['candyBlue', cyl(bx, by, 9, 13.4, 4.85, 4.85, ROUND)], ['trim', cyl(bx, by, 10, 12.4, 5, 5, ROUND)]]);
    // A drop on the label
    for (const [px, py, side] of [[bx, by - 4.8, 'S'], [bx + 4.8, by, 'E'], [bx - 4.8, by, 'W'], [bx, by + 4.8, 'N']]) {
      const along = side === 'S' || side === 'N' ? px : py;
      deco(kit, [['candyBlue', face(side, side === 'S' || side === 'N' ? py : px).poly([[along - 0.8, 10.9], [along, 10.2], [along + 0.8, 10.9], [along, 12.3]], 0.35, 0.6)]]);
    }
    // A round cookie floating with its chips up
    const [cx, cy] = [x0 + 6.4, y0 + 7];
    kit.add('biscuitDark', cyl(cx, cy, 1.9, milk + 0.5, 4, 4, 24));
    kit.add('biscuit', cyl(cx, cy, milk + 0.4, milk + 1.4, 4.2, 3.8, 24));
    for (const [dx, dy, size] of [[-2, 1.2, 0.62], [0.3, 2.3, 0.55], [2.1, 0.6, 0.65], [-0.4, -0.2, 0.7], [1.2, -2.1, 0.6], [-1.9, -1.7, 0.55]]) deco(kit, [['darkStub', cyl(cx + dx, cy + dy, milk + 1.2, milk + 1.85, size, size * 0.6, 8)]]);
    // A bendy straw: a striped shaft, a ribbed bend and a short striped mouthpiece
    const straw = (from, to, bands, first) => { for (let band = 0; band < bands; band++) deco(kit, [[(band + first) % 2 ? 'snowStub' : 'festiveRed', strut(from.map((value, axis) => value + (to[axis] - value) * (band / bands)), from.map((value, axis) => value + (to[axis] - value) * ((band + 1) / bands)), 0.85, 10)]]); };
    const [sx, sy] = [x0 + 4.4, y1 - 5];
    straw([sx, sy, milk - 0.6], [sx + 0.5, sy, 18.4], 7, 0);
    for (let rib = 0; rib < 4; rib++) deco(kit, [['festiveRed', strut([sx + 0.5, sy - 0.05 - rib * 0.5, 18.2 + rib * 0.42], [sx + 0.5, sy - 0.35 - rib * 0.5, 18.5 + rib * 0.42], 1.1, 10)]]);
    straw([sx + 0.5, sy - 1.8, 19.7], [sx + 0.5, sy - 5.8, 21.4], 3, 1);
    deco(kit, [['trim', cyl(midX + 4, y0 + 5.4, milk - 0.1, milk + 0.1, 1.6, 1.6, 14)], ['snowStub', cyl(midX + 4, y0 + 5.4, milk - 0.1, milk + 0.18, 1.2, 1.2, 14)]]);
  },

  ...SPECIAL_RECIPES,
};
