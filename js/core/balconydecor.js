import { CELL_MM, HUMAN_MM, HUMAN_SHARES, SIDE_CLEAR_MM } from '../config.js';
import { FOOTPRINTS } from './grid.js';
import { BALCONY_TOP_MM, DECK_MM, RAIL_MM, balconyPlan, bestPost } from './balconyplan.js';
import { makeRng, mixSeed } from './rng.js';
import { box, cyl, prismZ, prismY } from './kit.js';

// Decor of an owned balcony, drawn only: fixed sizes and fixed spots, whatever the balcony joins
const LOOK_SALT = 0x1ba6; // keeps the look roll apart from the body's
const SEAT_SALT = 0x1ba8; // furniture picks
const MESS_SALT = 0x1ba9; // spots, turns and loose things
const LOOKS = [{ planter: true }, { planter: true, frame: true }, { planter: true, frame: true }]; // planter box and vine frame by look
const SEATS = [['bistro', 4], ['wooden', 4], ['bench', 2]]; // what people sit on, by weight
const SINK_MM = 0.1; // parts sunk into what holds them
const KEEP_MM = 0.35; // gap kept between things
const GRID_MM = 0.7; // spots tried this far apart
const PLANTER_MM = [11, 3, 2.4]; // planter box length, depth, height
const FRAME_MM = [15.4, 0.7, 0.45, 3.4, 24]; // vine frame side, post half width, slat half width, slat spacing, top
const VINE_CLUMPS = 9; // leaf clumps on the frame, to a cell
const VINE_SALT = 0x1baa; // leaves of a second cell
const LEAF_GAP_MM = 0.02; // leaves kept off the timber and each other
const FRAME_START_MM = SIDE_CLEAR_MM + RAIL_MM + 0.2; // frame in from the cell edge
const NUDGE_MM = 0.35; // step a thing is moved clear of a post
const NUDGE_MOST = 30; // most steps it is moved
const CARD_LAMP_MM = { drop: 7, post: 5, bulb: 0.8, rod: 0.35, cord: 0.15, shade: [1.4, 0.4, 1.1] }; // lamp on a card, as the night lights draw it
const CHAIR_MM = 2.7; // chair seat side
const TABLE_MM = { bistro: 2.1, wooden: 2.2 }; // round table radius, square table half side
const TUCK_MM = [0.2, 1.1]; // how far a chair is pushed back from its table
const CHAIR_TURN = 0.45; // most a chair is turned, radians
const MATCH_CHANCE = 0.4; // chance both chairs match
const CHAIR_STYLES = ['timber', 'metal', 'painted', 'stool']; // chair kinds
const PAINTS = ['clothTeal', 'accentRed', 'clothOchre', 'signGreen']; // painted chairs and cloths
const LEAVES = ['leafGreen', 'mossDeep', 'mossYellow']; // plant tones
const LOOSE = ['pot', 'crate', 'can', 'sandals', 'basket', 'pot']; // loose things on the floor
const LOOSE_COUNT = { 1: [1, 2], 2: [3, 5] }; // how many, by cells
const human = (share) => HUMAN_MM * HUMAN_SHARES[share];
const SEAT_MM = human('chairSeat'); // seat height
const TABLE_TOP_MM = human('tableTop'); // table height
const GRILL_MM = [1.9, 5]; // barbecue bowl radius, rim height

const lookOf = (seed) => LOOKS[balconyLook(seed)];
export const balconyLook = (seed) => makeRng(mixSeed(seed >>> 0, LOOK_SALT)).int(0, LOOKS.length - 1);
export const balconySeat = (seed) => makeRng(mixSeed(seed >>> 0, SEAT_SALT)).weighted(SEATS);

// Corner of the frame's own cell, at the end its seed picks: the lamp and the furniture are set out from it
function frameSpot(variant) {
  const cells = FOOTPRINTS[variant.fp].length;
  const cell = makeRng(mixSeed(variant.seed >>> 0, SEAT_SALT + 1)).int(0, cells - 1);
  return [cell * CELL_MM + FRAME_START_MM, FRAME_START_MM];
}
const slatsOf = ([x]) => Array.from({ length: 5 }, (unused, step) => x + FRAME_MM[0] / 2 + (step - 2) * FRAME_MM[3]);

// Middle beam a lamp hangs from, or null without a frame
export function frameBeam(variant) {
  if (!variant.df || !lookOf(variant.seed).frame) return null;
  const spot = frameSpot(variant);
  return [slatsOf(spot)[2], spot[1] + FRAME_MM[0] / 2, FRAME_MM[4] - FRAME_MM[2]];
}

// A box turned round its own middle, as [across, along] sizes
const turnedBox = ([x, y], angle, [fromU, toU], [fromV, toV], low, high) => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return prismZ([[fromU, fromV], [toU, fromV], [toU, toV], [fromU, toV]].map(([u, v]) => [x + u * cos - v * sin, y + u * sin + v * cos]), low, high);
};

function plantTuft(kit, rng, x, y, low, radius) {
  const tone = rng.pick(LEAVES);
  kit.add(tone, cyl(x, y, low - SINK_MM, low + radius * 0.8, radius * 0.4, radius, 7));
  kit.add(tone, cyl(x, y, low + radius * 0.8 - SINK_MM, low + radius * 1.8, radius, radius * 0.3, 7));
}

// Chair facing local +v; the back is at -v
function chair(kit, at, angle, style, paint) {
  const half = CHAIR_MM / 2;
  const [seat, legs] = { timber: ['woodStub', 'timberStub'], metal: ['steelStub', 'darkStub'], painted: [paint, paint], stool: ['woodStub', 'darkStub'] }[style];
  const top = DECK_MM + SEAT_MM;
  if (style === 'stool') {
    kit.add(seat, cyl(at[0], at[1], top - 0.35, top, half * 0.85, half * 0.9, 12));
    for (const turn of [0, 1, 2]) kit.add(legs, cyl(at[0] + Math.cos(angle + turn * 2.094) * half * 0.55, at[1] + Math.sin(angle + turn * 2.094) * half * 0.55, DECK_MM - SINK_MM, top - 0.3, 0.17, 0.14, 6));
    return;
  }
  kit.add(seat, turnedBox(at, angle, [-half, half], [-half, half], top - 0.3, top));
  for (const u of [-half + 0.2, half - 0.2]) for (const v of [-half + 0.2, half - 0.2]) kit.add(legs, turnedBox(at, angle, [u - 0.15, u + 0.15], [v - 0.15, v + 0.15], DECK_MM - SINK_MM, v < 0 ? top + SEAT_MM * 0.85 : top - 0.2));
  // Metal chairs have two thin rails, the others a board
  const boards = style === 'metal' ? [[0.35, 0.5], [0.7, 0.85]] : [[0.4, 0.88]];
  for (const [low, high] of boards) kit.add(seat, turnedBox(at, angle, [-half, half], [-half + 0.05, -half + 0.35], top + SEAT_MM * low, top + SEAT_MM * high));
}

// Things left on a table top
function tableMess(kit, rng, [x, y], reach) {
  const top = DECK_MM + TABLE_TOP_MM;
  const turn = rng.range(0, Math.PI * 2);
  const at = (step, far) => [x + Math.cos(turn + step * 2.094) * reach * far, y + Math.sin(turn + step * 2.094) * reach * far];
  const [mugX, mugY] = at(0, 0.55);
  kit.add(rng.pick(['trim', ...PAINTS]), cyl(mugX, mugY, top - SINK_MM, top + 0.75, 0.32, 0.36, 9));
  const [plateX, plateY] = at(1, 0.5);
  kit.add('trim', cyl(plateX, plateY, top - SINK_MM, top + 0.14, 0.7, 0.8, 12));
  if (rng.chance(0.6)) kit.add('cookieStub', cyl(plateX, plateY, top, top + 0.4, 0.4, 0.3, 7));
  const last = at(2, 0.5);
  if (rng.chance(0.5)) {
    kit.add('signGreen', cyl(last[0], last[1], top - SINK_MM, top + 1.1, 0.3, 0.3, 8));
    kit.add('signGreen', cyl(last[0], last[1], top + 1, top + 1.8, 0.13, 0.12, 8));
  } else {
    kit.add(rng.pick(PAINTS), turnedBox(last, rng.range(0, 3), [-0.55, 0.55], [-0.75, 0.75], top - SINK_MM, top + 0.22));
  }
}

// Table with two chairs pulled about; alongX: the chairs sit at its x ends
function tableSet(kit, rng, seat, [x0, y0, x1, y1], alongX) {
  const middle = [(x0 + x1) / 2, (y0 + y1) / 2];
  const top = DECK_MM + TABLE_TOP_MM;
  const half = TABLE_MM[seat];
  if (seat === 'bistro') {
    const metal = rng.chance(0.5) ? 'steelStub' : rng.pick(PAINTS);
    kit.add(metal, cyl(middle[0], middle[1], top - 0.3, top, half, half, 18));
    kit.add('darkStub', cyl(middle[0], middle[1], DECK_MM, top - 0.2, 0.25, 0.25, 8));
    kit.add('darkStub', cyl(middle[0], middle[1], DECK_MM - SINK_MM, DECK_MM + 0.25, half * 0.6, half * 0.45, 12));
  } else {
    const turn = rng.range(-0.12, 0.12);
    // Loose planks on four legs
    for (const plank of [-1, 0, 1]) kit.add(plank === 0 ? 'timberStub' : 'woodStub', turnedBox(middle, turn, [-half, half], [plank * half * 0.68 - half * 0.32, plank * half * 0.68 + half * 0.32], top - 0.35, top));
    kit.add('timberStub', turnedBox(middle, turn, [-half * 0.85, half * 0.85], [-half * 0.85, half * 0.85], top - 0.7, top - 0.3));
    for (const u of [-1, 1]) for (const v of [-1, 1]) kit.add('timberStub', turnedBox(middle, turn, [u * half * 0.8 - 0.2, u * half * 0.8 + 0.2], [v * half * 0.8 - 0.2, v * half * 0.8 + 0.2], DECK_MM - SINK_MM, top - 0.4));
  }
  tableMess(kit, rng, middle, half);
  const first = rng.pick(CHAIR_STYLES);
  const paint = rng.pick(PAINTS);
  const second = rng.chance(MATCH_CHANCE) ? first : rng.pick(CHAIR_STYLES.filter((style) => style !== first));
  [[-1, first], [1, second]].forEach(([end, style]) => {
    const reach = half + CHAIR_MM / 2 + rng.range(...TUCK_MM);
    const slip = rng.range(-0.4, 0.4);
    const at = alongX ? [middle[0] + end * reach, middle[1] + slip] : [middle[0] + slip, middle[1] + end * reach];
    // Turned to face the table, a little off
    const facing = alongX ? (end < 0 ? -Math.PI / 2 : Math.PI / 2) : end < 0 ? 0 : Math.PI;
    chair(kit, at, facing + rng.range(-CHAIR_TURN, CHAIR_TURN), style, paint);
  });
}

function bench(kit, rng, [x0, y0, x1, y1]) {
  const top = DECK_MM + SEAT_MM;
  kit.add('woodStub', box(x0, y0, top - 0.35, x1, y1, top));
  for (const x of [x0 + 0.6, x1 - 1.1]) kit.add('timberStub', box(x, y0 + 0.2, DECK_MM - SINK_MM, x + 0.5, y1 - 0.2, top - 0.3));
  kit.add('woodStub', box(x0, y0, top - SINK_MM, x1, y0 + 0.35, top + SEAT_MM * 0.8));
  // A cushion and a blanket over the back
  const from = rng.range(x0 + 0.3, x1 - 3);
  kit.add(rng.pick(PAINTS), box(from, y0 + 0.45, top - SINK_MM, from + 2, y1 - 0.2, top + 0.55));
  const cloth = rng.range(x0 + 0.3, x1 - 2.6);
  kit.add(rng.pick(['trim', ...PAINTS]), box(cloth, y0 - 0.12, top + 0.6, cloth + 2.2, y0 + 0.47, top + SEAT_MM * 0.8 + 0.12));
}

// Portable barbecue: kettle on three legs, food on the grate, its lid propped open behind
function barbecue(kit, rng, [x0, y0, x1, y1]) {
  const [radius, rim] = GRILL_MM;
  const [x, y] = [x0 + radius + 0.2, (y0 + y1) / 2];
  const top = DECK_MM + rim;
  const shell = rng.pick(['accentRed', 'darkStub', 'clothTeal']);
  for (const turn of [0.5, 2.6, 4.7]) {
    const foot = [x + Math.cos(turn) * radius * 0.85, y + Math.sin(turn) * radius * 0.85];
    kit.add('steelStub', cyl(foot[0], foot[1], DECK_MM - SINK_MM, top - 0.9, 0.17, 0.17, 6));
    if (turn < 3) kit.add('darkStub', prismY(Array.from({ length: 10 }, (unused, step) => [foot[0] + Math.cos(step * 0.6283) * 0.55, DECK_MM + 0.55 + Math.sin(step * 0.6283) * 0.55]), foot[1] - 0.15, foot[1] + 0.15));
  }
  kit.add(shell, cyl(x, y, top - 1.6, top - 0.7, radius * 0.45, radius * 0.9, 16));
  kit.add(shell, cyl(x, y, top - 0.75, top - 0.1, radius * 0.9, radius, 16));
  // Coals show through the grate
  kit.add('ember', cyl(x, y, top - 0.2, top - 0.02, radius * 0.85, radius * 0.85, 16));
  for (let bar = -3; bar <= 3; bar++) {
    const half = Math.sqrt(Math.max(0, radius * radius - (bar * 0.5) ** 2));
    kit.add('darkStub', box(x - half, y + bar * 0.5 - 0.09, top - 0.05, x + half, y + bar * 0.5 + 0.09, top + 0.1));
  }
  for (const [dx, dy, food] of [[-0.7, -0.5, 'cookieStub'], [0.5, -0.7, 'cookieStub'], [-0.2, 0.8, 'accentRed'], [0.8, 0.5, 'accentRed']]) {
    const spot = [x + dx + rng.range(-0.12, 0.12), y + dy + rng.range(-0.12, 0.12)];
    if (food === 'cookieStub') kit.add(food, cyl(spot[0], spot[1], top, top + 0.4, 0.42, 0.38, 9));
    else kit.add(food, turnedBox(spot, rng.range(0, 3), [-0.6, 0.6], [-0.17, 0.17], top, top + 0.38));
  }
  // Open lid standing on the rim, its handle at the back
  const lidY = y + radius - 0.35;
  const lid = (size) => Array.from({ length: 18 }, (unused, step) => [x + Math.cos(step * 0.349) * size, top + radius * 0.95 + Math.sin(step * 0.349) * size]);
  kit.add(shell, prismY(lid(radius), lidY, lidY + 0.3));
  kit.add(shell, prismY(lid(radius * 0.72), lidY + 0.25, lidY + 0.55));
  kit.add('woodStub', box(x - 0.5, lidY + 0.5, top + radius * 0.95 - 0.13, x + 0.5, lidY + 0.75, top + radius * 0.95 + 0.13));
  // Side shelf with a sauce bottle, then a cool box on the floor
  const shelf = x + radius - 0.1;
  kit.add('woodStub', box(shelf, y - 1.1, top - 0.5, shelf + 1.8, y + 1.1, top - 0.25));
  kit.add('accentRed', cyl(shelf + 1, y + 0.4, top - 0.3, top + 0.6, 0.26, 0.16, 8));
  kit.add('trim', cyl(shelf + 0.9, y - 0.5, top - 0.3, top - 0.1, 0.5, 0.55, 10));
  const cool = shelf + 2.1;
  kit.add('candyBlue', box(cool, y - 1.2, DECK_MM - SINK_MM, x1, y + 1.2, DECK_MM + 1.7));
  kit.add('trim', box(cool - 0.08, y - 1.28, DECK_MM + 1.6, x1 + 0.08, y + 1.28, DECK_MM + 2.1));
}

function planterBox(kit, rng, [x0, y0, x1, y1]) {
  const top = DECK_MM + PLANTER_MM[2];
  kit.add('concreteStub', box(x0, y0, DECK_MM - SINK_MM, x1, y1, top));
  kit.add('darkStub', box(x0 + 0.35, y0 + 0.35, top - 0.2, x1 - 0.35, y1 - 0.35, top + 0.06));
  for (let spot = 0; spot < 4; spot++) plantTuft(kit, rng, x0 + ((spot + 0.5 + rng.range(-0.12, 0.12)) / 4) * (x1 - x0), (y0 + y1) / 2, top, rng.range(1.1, 1.5));
}

// Corner posts of the full frame, one to a corner of the balcony
function framePosts(cells) {
  const [side, post] = FRAME_MM;
  const [near, far] = [FRAME_START_MM, cells * CELL_MM - FRAME_START_MM - post * 2];
  return [near, far].flatMap((x) => [FRAME_START_MM, FRAME_START_MM + side - post * 2].map((y) => [x, y, x + post * 2, y + post * 2]));
}

// Vine frame over the whole balcony; its plants hang on the outside of the far beam, clear of the timber
function vineFrame(kit, rng, spot, cells) {
  const [side, post, slat, gap, top] = FRAME_MM;
  const [low, high, y] = [FRAME_START_MM, cells * CELL_MM - FRAME_START_MM, spot[1]];
  for (const [x0, y0, x1, y1] of framePosts(cells)) kit.add('timberStub', box(x0, y0, DECK_MM - SINK_MM, x1, y1, top - 0.3));
  for (const dy of [post, side - post]) kit.add('timberStub', box(low, y + dy - post, top - post * 2 - 0.3, high, y + dy + post, top - 0.3));
  // Slats keep one spacing from the one the lamp hangs on
  const middle = slatsOf(spot)[2];
  for (let at = middle - Math.floor((middle - low - slat) / gap) * gap; at <= high - slat; at += gap) kit.add('woodStub', box(at - slat, y, top - slat * 2, at + slat, y + side, top));
  const back = y + side;
  // Each clump sits a hair off the last, so no two faces share a plane
  const clump = (at, half, tone, step) => {
    const off = LEAF_GAP_MM * (step + 1);
    kit.add(tone, box(at - half, back + off, top - half * 1.6 - off, at + half, back + off + half * 1.2, top + 0.3 + off));
    kit.add(tone, box(at - half * 0.8, back - half * 0.7, top + off, at + half * 0.8, back + off + half * 0.6, top + 0.5 + off));
  };
  for (let step = 0; step < VINE_CLUMPS; step++) {
    const half = rng.range(0.8, 1.5);
    const at = rng.range(spot[0] + half, spot[0] + side - half);
    clump(at, half, rng.pick(LEAVES), step);
  }
  // The rest of a longer frame, on a stream of its own so nothing else moves
  const more = makeRng(mixSeed(kit.baseSeed >>> 0, VINE_SALT));
  for (let step = 0; step < VINE_CLUMPS * (cells - 1); step++) {
    const half = more.range(0.8, 1.5);
    const from = spot[0] > CELL_MM ? low : spot[0] + side;
    const to = spot[0] > CELL_MM ? spot[0] : high;
    clump(more.range(from + half, to - half), half, more.pick(LEAVES), VINE_CLUMPS + step);
  }
  for (let leaf = 0; leaf < 5; leaf++) {
    const tone = rng.pick(LEAVES);
    const slip = rng.range(-0.2, 0.2);
    const radius = rng.range(0.7, 1.1);
    kit.add(tone, cyl(spot[0] + post + slip, back + radius + LEAF_GAP_MM, top - 4 - leaf * 2.6, top - 2.2 - leaf * 2.6, radius, 0.6, 7));
  }
}

// One loose thing in its footprint
const LOOSE_SIZES = { pot: [2.4, 2.4], crate: [3.3, 2.8], can: [2.6, 1.5], sandals: [1.9, 2], basket: [2.7, 2.7] };
function loose(kit, rng, kind, [x0, y0, x1, y1]) {
  const middle = [(x0 + x1) / 2, (y0 + y1) / 2];
  const low = DECK_MM - SINK_MM;
  if (kind === 'pot') {
    kit.add('rustStub', cyl(middle[0], middle[1], low, DECK_MM + 1.5, 0.7, 1, 11));
    plantTuft(kit, rng, middle[0], middle[1], DECK_MM + 1.5, rng.range(0.95, 1.2));
  } else if (kind === 'crate') {
    const turn = rng.range(-0.12, 0.12);
    kit.add('woodStub', turnedBox(middle, turn, [-1.4, 1.4], [-1.1, 1.1], low, DECK_MM + 1.7));
    kit.add('darkStub', turnedBox(middle, turn, [-1.15, 1.15], [-0.85, 0.85], DECK_MM + 1.6, DECK_MM + 1.75));
    for (const spot of [-0.6, 0.1, 0.7]) kit.add('signGreen', cyl(middle[0] + spot, middle[1] + rng.range(-0.4, 0.4), DECK_MM + 1.5, DECK_MM + 2.5, 0.24, 0.13, 7));
  } else if (kind === 'can') {
    kit.add('steelStub', cyl(middle[0] - 0.3, middle[1], low, DECK_MM + 1.4, 0.7, 0.65, 11));
    kit.add('steelStub', box(middle[0] + 0.2, middle[1] - 0.14, DECK_MM + 0.8, middle[0] + 1.2, middle[1] + 0.14, DECK_MM + 1.15));
  } else if (kind === 'sandals') {
    const tone = rng.pick(PAINTS);
    kit.add(tone, turnedBox([middle[0] - 0.45, middle[1]], rng.range(-0.3, 0.1), [-0.32, 0.32], [-0.75, 0.75], low, DECK_MM + 0.3));
    kit.add(tone, turnedBox([middle[0] + 0.5, middle[1] + 0.1], rng.range(0, 0.6), [-0.32, 0.32], [-0.75, 0.75], low, DECK_MM + 0.3));
  } else {
    kit.add('woodStub', cyl(middle[0], middle[1], low, DECK_MM + 1.4, 0.95, 1.2, 12));
    kit.add(rng.pick(['trim', ...PAINTS]), cyl(middle[0] + 0.1, middle[1], DECK_MM + 1.3, DECK_MM + 1.9, 1, 0.5, 8));
  }
}

// Furniture and loose things of an owned balcony; returns what went where, for tests
export function dressBalcony(kit) {
  const { variant } = kit;
  const seed = kit.baseSeed >>> 0;
  const look = lookOf(seed);
  const cells = FOOTPRINTS[variant.fp].length;
  const rng = makeRng(mixSeed(seed, MESS_SALT));
  const edge = SIDE_CLEAR_MM + RAIL_MM + 0.15;
  const [minX, minY, maxX, maxY] = [edge, edge, cells * CELL_MM - edge, CELL_MM - edge];
  const taken = [];
  if (look.frame) {
    const spot = frameSpot({ fp: variant.fp, seed });
    const [side, post] = FRAME_MM;
    for (const dx of [0, side - post * 2]) for (const dy of [0, side - post * 2]) taken.push({ kind: 'post', rect: [spot[0] + dx, spot[1] + dy, spot[0] + dx + post * 2, spot[1] + dy + post * 2] });
    vineFrame(kit, rng, spot, cells);
  }
  const free = ([x0, y0, x1, y1]) => taken.every(({ rect }) => x1 + KEEP_MM <= rect[0] || x0 >= rect[2] + KEEP_MM || y1 + KEEP_MM <= rect[1] || y0 >= rect[3] + KEEP_MM);
  // Where things really stand: moved the least it takes to clear the frame's other posts
  const placed = look.frame ? framePosts(cells).map((rect) => ({ kind: 'post', rect })) : [];
  const apart = (one, two, gap) => one[2] + gap <= two[0] || one[0] >= two[2] + gap || one[3] + gap <= two[1] || one[1] >= two[3] + gap;
  const clearOf = (rect) => {
    const fits = ([x0, y0, x1, y1]) => x0 >= minX - 1e-6 && y0 >= minY - 1e-6 && x1 <= maxX + 1e-6 && y1 <= maxY + 1e-6 && placed.every((other) => apart([x0, y0, x1, y1], other.rect, 0));
    for (let ring = 0; ring <= NUDGE_MOST; ring++) {
      const steps = Array.from({ length: ring * 2 + 1 }, (unused, index) => index - ring);
      const tries = steps.flatMap((along) => steps.filter((across) => Math.max(Math.abs(along), Math.abs(across)) === ring).map((across) => [along * NUDGE_MM, across * NUDGE_MM]));
      const moved = tries.sort((one, two) => Math.hypot(...one) - Math.hypot(...two)).map(([dx, dy]) => [rect[0] + dx, rect[1] + dy, rect[2] + dx, rect[3] + dy]).find(fits);
      if (moved) return moved;
    }
    return rect;
  };
  // Seeded free spot for a footprint, or null; where: 'back' along the far railing, 'front' along the near one
  const spotFor = (kind, [wide, deep], where = 'any') => {
    const spots = [];
    const lines = where === 'back' ? [maxY - deep] : where === 'front' ? [minY] : Array.from({ length: Math.max(0, Math.floor((maxY - deep - minY) / GRID_MM) + 1) }, (unused, step) => minY + step * GRID_MM);
    for (const y of lines) for (let x = minX; x <= maxX - wide + 1e-6; x += GRID_MM) if (free([x, y, x + wide, y + deep])) spots.push([x, y, x + wide, y + deep]);
    if (spots.length === 0) return null;
    const rect = rng.pick(spots);
    taken.push({ kind, rect });
    const moved = clearOf(rect);
    placed.push({ kind, rect: moved });
    return moved;
  };
  if (variant.gr) {
    const spot = spotFor('barbecue', [8.2, 4], 'back') || spotFor('barbecue', [8.2, 4]);
    if (spot) barbecue(kit, rng, spot);
  }
  const seat = balconySeat(seed);
  if (seat === 'bench') {
    const spot = spotFor('bench', [8.6, 2.6], 'front') || spotFor('bench', [8.6, 2.6]);
    if (spot) bench(kit, rng, spot);
  } else {
    const [long, deep] = [2 * (TABLE_MM[seat] + CHAIR_MM + TUCK_MM[1]) + 0.5, 2 * TABLE_MM[seat] + 0.4];
    const spot = spotFor(seat, [long, deep]);
    if (spot) tableSet(kit, rng, seat, spot, true);
    else {
      const other = spotFor(seat, [deep, long]);
      if (other) tableSet(kit, rng, seat, other, false);
    }
  }
  if (look.planter) {
    const spot = spotFor('planter', PLANTER_MM, 'back') || spotFor('planter', PLANTER_MM);
    if (spot) planterBox(kit, rng, spot);
  }
  const count = rng.int(...LOOSE_COUNT[cells]);
  for (let index = 0; index < count; index++) {
    const kind = rng.pick(LOOSE);
    const spot = spotFor(kind, LOOSE_SIZES[kind]);
    if (spot) loose(kit, rng, kind, spot);
  }
  kit.anchors.decor = placed.map(({ kind, rect }) => ({ kind, rect }));
}

// The lamp of a balcony on its card, drawn into the piece; a placed one has its own light
export function cardLamp(kit, facing) {
  const { drop, post, bulb, rod, cord, shade } = CARD_LAMP_MM;
  const beam = frameBeam({ ...kit.variant, seed: kit.baseSeed });
  if (beam) {
    const [x, y, z] = [beam[0], beam[1], beam[2] - drop];
    kit.add('glow', cyl(x, y, z - bulb, z + bulb * 0.6, bulb * 0.7, bulb, 10));
    kit.add('darkStub', cyl(x, y, z + bulb / 2, z + bulb / 2 + shade[2], shade[0], shade[1], 12));
    kit.add('darkStub', cyl(x, y, z + shade[2], beam[2] + SINK_MM, cord, cord, 6));
    return;
  }
  const spot = bestPost(balconyPlan(kit.variant), facing);
  if (!spot) return;
  const top = BALCONY_TOP_MM + post;
  kit.add('darkStub', cyl(spot[0], spot[1], BALCONY_TOP_MM - SINK_MM, top, rod, rod, 8));
  kit.add('glow', cyl(spot[0], spot[1], top - bulb, top + bulb, bulb, bulb * 0.7, 10));
}
