import { makeRng, mixSeed } from './rng.js';
import { STROKES } from './strokes.js';
import { starCorners } from './figuremesh.js';
import { DEFAULT_RESIDENT_RARITY } from '../config.js';

// Frost Line resident looks: each festive category's design over the seeded peg figure, in metres
const LOOK_SALT = 0xf1c5; // keeps outfit rolls apart from the resident's own
const WHITE = 0xf4f6f8; // snow and fur trim
const COAL = 0x2a2a2c; // coal buttons, belts, boots
const CARROT = 0xe0782a; // snowman nose
const TWIG = 0x6b4a2e; // stick arms and broom handles
const STRAW = 0xc9a24e; // broom head
const ICING = 0xfbf7ef; // icing lines
const RED = 0xc23a2e; // candy, ribbons, Santa's coat
const GREEN = 0x3f8f5a; // elf green, ribbons
const GOLD = 0xd9a400; // buckles, bells, epaulettes
const TIN = 0x9aa3aa; // pail hat, skate blades' boots
const ICE_BLUE = 0x9cc8e6; // skate blades
const ROSY = 0xe39a8c; // cheeks
const MOUTH = 0x5a2a2a; // open mouths
const SACK = 0x8a6a45; // Santa's sack
const NOG = 0xead9a0; // eggnog in its bottle
const STRAP = 0x35302c; // the fake beard's elastic
const FAKE_BEARD = 0xe6e3da; // cheap beard, a little grey
const PAINTED = 0xecd0ae; // the nutcracker's painted face and hands
const HUMBUG_GREEN = 0x7fae3e; // our own green grump
const HUMBUG_DARK = 0x55802a; // his brows, hands and feet
const HUMBUG_BELLY = 0xa9cc6a; // lighter belly
const HUMBUG_EYE = 0xe8d54a; // yellow eyes

const SCARVES = [[0xc23a2e, 0xf4f6f8], [0x2a7ab0, 0xf0c75e], [0x3f8f5a, 0xf4f6f8], [0x8e5aa8, 0xf0c75e], [0xd97a2b, 0x2f3a4a], [0x2f9e9e, 0xf4f6f8], [0xe0b030, 0xc23a2e], [0xd4688a, 0xf4f6f8]]; // scarf and its stripe
const COATS = [0x2e5a46, 0x8a2f36, 0x2f4a7a, 0x6a3f78, 0xb5772e, 0x2f7f7f, 0x5a4436, 0x9a4a6a]; // caroler coats
const JACKETS = [0x2a7ab0, 0xd4688a, 0xe0b030, 0x3f9f8a, 0x8e5aa8, 0xd9583a, 0xf0efe8]; // skater jackets
const DARKS = [0x2f3a4a, 0x3b3340, 0x4a3a30, 0x2f4238]; // trousers and skirts
const HAIR = [0x3a2a20, 0x7a4a2a, 0xc9a050, 0x9a9a9a, 0x8a3a20]; // hair under a hat
const UNIFORMS = [0xc23a2e, 0xa82c34, 0x2a5aa0, 0x2f7a50, 0x7a3a80, 0x1f6f78, 0xb5662a]; // nutcracker coats
const COOKIES = [0xb8743a, 0xc98a4a, 0x96592c, 0x7a4526]; // baked shades
const DROPS = [[0xc8553d, 0x3f8f5a, 0xe0b030], [0x8e5aa8, 0x2f9e9e, 0xd4688a], [0xd97a2b, 0xc8553d, 0xe0b030], [0x2a7ab0, 0x3f8f5a, 0xd4688a]]; // gumdrop sets
const ELF_SUITS = [[0x3f8f5a, 0xc23a2e], [0xc23a2e, 0x3f8f5a], [0x2f6b46, 0xe0b030], [0xa52f3a, 0xf4f6f8], [0x6fae4a, 0xa52f3a], [0xd0503a, 0x2f6b46]]; // tunic and trim: green or red
const DULL_SUITS = [0xb5605a, 0x7a2c3c, 0xd48f8c]; // Mall Santa's washed-out red, maroon, pinkish
const SNEAKERS = [0x2fb4e0, 0xf2cf2a, 0x63cc4e, 0xf0762a]; // his bright shoes
const PILLOW = 0xefe9da; // the pillow under his jacket
const TICKING = 0x6f8fb5; // its stripes
const BOOKS = [0x7a2a2a, 0x2f4a7a, 0x2f5a3a, 0x5a3a6a]; // songbook covers

const PARTY_SUITS = [[0xc23a2e, WHITE], [0x2f4a7a, GOLD], [0x6a3f78, GOLD], [0x1f6f78, WHITE], [0xd4688a, WHITE], [0x2a5aa0, WHITE], [0x2a2a2c, GOLD], [0xe0b030, COAL], [0x2e5a46, GOLD], [0xf0efe8, RED]]; // a reveller's one colour, and the lettering on it
const ROCKETS = [[0xc23a2e, GOLD], [0x2a5aa0, WHITE], [0x6a3f78, GOLD], [0x2f7a50, WHITE]]; // firework paper and its band
const STAR_FRAMES = [0, 1, 2, 3, 4]; // no longer drawn, still rolled so later rolls hold
const STAR_LENSES = { common: [0x93a9bb, 0x66727c], rare: [0x3f7df0, 0x2c5fcb], landmark: [0xf59a00, 0xb97a0c], exotic: [0xf08a72, 0xc4513a] }; // star lens and rim by rarity, after the rarity colours
const STAR_LENS = { at: [0.46, -0.94, 0.15], axis: [0.28, -0.96, 0.05], r: 0.47, inner: 0.245 }; // a lens in head radii: middle, facing, point and notch reach
const WIRE = 0x8a8d91; // sparkler wire
const ASH = 0x3a3936; // burnt part of a sparkler
const SPARK_HOT = 0xfff3c4; // the burning tip
const SPARK_GOLD = 0xffc23d; // its short rays
// Shirt lettering, two lines
const SHIRT_LINES = ['HNY', '2027'];

// Outfit choices rolled per category; every pick shows in the figure
const OUTFITS = {
  snowman: { scarf: SCARVES, hat: ['tophat', 'beanie', 'pail', 'muffs', 'cap'], hatHex: [0x2a2a2c, 0x3a4a6a, 0x7a2f3a, 0x2f5a46], held: ['broom', 'cane', 'none', 'lantern'], wave: [0, 1, 2], buttons: [2, 3] },
  gingerbread: { cookie: COOKIES, drops: DROPS, mouth: ['smile', 'frown'], wear: ['bow', 'scarf', 'swirl', 'hairbow'], scarf: SCARVES, held: ['none', 'cane', 'lollipop'], waves: [1, 2] },
  caroler: { coat: COATS, scarf: SCARVES, hat: ['tophat', 'cap', 'beanie', 'muffs'], hatHex: [0x2a2a2c, 0x5a4436, 0x7a2f3a, 0x2f4a7a], hair: HAIR, book: BOOKS, notes: [1, 2], bottom: DARKS },
  skater: { hat: ['beanie', 'muffs', 'bobble'], jacket: JACKETS, scarf: SCARVES, beanie: SCARVES, bottom: DARKS, skirt: [true, false], hair: HAIR, mitts: [0xc23a2e, 0x2f3a4a, 0xf4f6f8, 0xe0b030], tail: [true, false], skates: [true, false] },
  elf: { suit: ELF_SUITS, lean: [-1, 1, -0.75, 0.75], held: ['present', 'hammer', 'cane', 'none'], gift: SCARVES, tights: [0xf4f6f8, 0xf0c75e], height: [1.4, 1.45, 1.5] },
  nutcracker: { coat: UNIFORMS, hat: ['shako', 'shako', 'shako', 'shako', 'bearskin', 'bearskin', 'bearskin', 'bearskin', 'crown'], held: ['sabre', 'staff', 'none'], plume: [0xf4f6f8, 0xc23a2e, 0x2a5aa0], trousers: [0xf4f6f8, 0xe6d3a0, 0x2f3a4a, 0x3a3a3c] },
  mallsanta: { prop: ['shades', 'coffee', 'eggnog'], suit: DULL_SUITS, askew: [-1, 1], shoes: SNEAKERS, label: [0x3f6f4a, 0x3f5f8a, 0xb5772e] },
  humbug: {},
  santa: {},
  reveller: { suit: PARTY_SUITS, frame: STAR_FRAMES, other: ['sparkler', 'rocket'], rocket: ROCKETS },
};

// One outfit from the looks seed
export function festiveOutfit(festive, looks) {
  const rng = makeRng(mixSeed(looks >>> 0, LOOK_SALT));
  return Object.fromEntries(Object.entries(OUTFITS[festive]).map(([name, options]) => [name, rng.pick(options)]));
}

const NUT_HEAD = [0.94, 0.94, 1.1]; // the nutcracker's long painted head
const PLAIN = { feature: 'none', accessory: 'none', pattern: null }; // the peg figure's own extras are left out
// Base params each category sets over the seeded look
export const FESTIVE_LOOKS = {
  snowman: () => ({ ...PLAIN, profile: 'base', build: 'medium', width: 0.9, headSize: 0.86, accent: WHITE, bottom: WHITE, skin: WHITE, noHands: true }),
  gingerbread: (own) => ({ ...PLAIN, profile: 'straight', build: 'medium', headSize: 1.05, accent: own.cookie, bottom: own.cookie, skin: own.cookie }),
  caroler: (own) => ({ ...PLAIN, profile: 'base', build: 'medium', headSize: 0.95, accent: own.coat, bottom: own.bottom, hold: 'front' }),
  skater: (own) => ({ ...PLAIN, profile: 'shoulders', build: 'slim', headSize: 0.95, accent: own.jacket, bottom: own.bottom }),
  mallsanta: (own) => ({ ...PLAIN, height: 1.65, profile: 'base', build: 'stout', width: 1.05, headSize: 0.95, accent: own.suit, bottom: own.suit, ...(own.prop === 'shades' ? {} : { hold: 'raised' }) }),
  elf: (own) => ({ ...PLAIN, height: own.height, profile: 'base', build: 'slim', headSize: 1, accent: own.suit[0], bottom: own.suit[0], ...(own.held === 'none' ? {} : { hold: own.held === 'present' ? 'front' : 'raised' }), pattern: { kind: 'stripes', on: 'bottom', color: own.tights } }),
  nutcracker: (own) => ({ ...PLAIN, height: 1.8, profile: 'shoulders', build: 'medium', headSize: 1.02, headShape: NUT_HEAD, accent: own.coat, bottom: own.trousers, skin: PAINTED, side: 1 }),
  humbug: () => ({ ...PLAIN, height: 1.65, profile: 'base', build: 'medium', headSize: 1, headShape: [1.04, 1, 0.98], accent: HUMBUG_GREEN, bottom: HUMBUG_GREEN, skin: HUMBUG_GREEN, side: 1 }),
  santa: () => ({ ...PLAIN, height: 1.9, profile: 'base', build: 'stout', width: 1.2, headSize: 0.96, accent: RED, bottom: RED, hold: 'raised', side: 1 }),
  reveller: (own) => ({ ...PLAIN, accent: own.suit[0], bottom: own.suit[0], hold: 'both' }),
};

// A category's params for one resident: its design in the outfit their seed rolled
export function festiveParams(festive, looks) {
  const own = festiveOutfit(festive, looks);
  return { item: GOLD, ...FESTIVE_LOOKS[festive](own), outfit: own };
}

// What each category wears and holds, in words for the File: main garment and its colour, accessory, held item
const NOTHING = 'none';
const WEARS = {
  snowman: (own) => ({ garment: 'scarf', hex: own.scarf[0], accessory: own.hat === 'pail' ? 'buckethat' : own.hat, held: own.held }),
  gingerbread: (own) => ({ ...(['bow', 'scarf'].includes(own.wear) ? { garment: own.wear, hex: own.scarf[0], accessory: 'gumdrops' } : { garment: 'icing', hex: ICING, accessory: own.wear }), held: own.held }),
  caroler: (own) => ({ garment: 'coat', hex: own.coat, accessory: own.hat, held: 'songbook' }),
  skater: (own) => ({ garment: 'jacket', hex: own.jacket, accessory: own.hat, held: own.skates ? 'skates' : NOTHING }),
  elf: (own) => ({ garment: 'tunic', hex: own.suit[0], accessory: 'elfhat', held: own.held }),
  nutcracker: (own) => ({ garment: 'coat', hex: own.coat, accessory: own.hat, held: own.held }),
  mallsanta: (own) => ({ garment: 'suit', hex: own.suit, accessory: own.prop === 'shades' ? 'sunglasses' : 'santahat', held: own.prop === 'shades' ? NOTHING : own.prop }),
  humbug: () => ({ garment: 'fur', hex: HUMBUG_GREEN, accessory: NOTHING, held: 'bauble' }),
  santa: () => ({ garment: 'suit', hex: RED, accessory: 'santahat', held: 'handbell' }),
  reveller: (own) => ({ garment: 'suit', hex: own.suit[0], accessory: 'starglasses', held: own.other === 'rocket' ? 'sparklerrocket' : 'sparklers' }),
};
export const festiveWear = (festive, looks) => WEARS[festive](festiveOutfit(festive, looks));

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const UP = [0, 0, 1];
const SIDES = [-1, 1];
const FROWN_LIFT = 0.015; // how far a frown sits off the skin, in head radii

// Parts each category adds; body: {topR, waistR, baseR, radiusAt(z)}
export function festiveParts(params, joints, body) {
  const festive = params.festive;
  const parts = [];
  if (!festive) return parts;
  const own = params.outfit;
  const side = params.side;
  const R = joints.headR;
  const { head, neck, waist } = joints;
  const put = (bone, part, extra = {}) => parts.push({ ...part, bone, role: 'festive', ...extra });
  const at = (x, y, z) => add(head, [x * R, y * R, z * R]); // a point in head radii from the head centre
  const front = (z, lift = 0.01, x = 0) => [x, -Math.sqrt(Math.max(0.0001, (body.radiusAt(z) + lift) ** 2 - x * x)), z];
  const ACCENT = { accent: true }; // the part a Rare or Landmark finish goes on
  const holdName = side > 0 ? 'handR' : 'handL';
  const held = joints[holdName];

  const eyes = (hex = COAL, z = 0.2, size = 0.085) => {
    for (const sign of SIDES) put('head', { kind: 'sphere', c: at(sign * 0.33, -0.93, z), r: R * size, squash: [1, 0.6, 1.25] }, { hex, gloss: true });
  };
  const mouth = (kind, hex, z = -0.28, width = 0.3) => {
    if (kind === 'open') return put('head', { kind: 'sphere', c: at(0, -0.92, z), r: R * 0.17, squash: [0.85, 0.5, 1.15] }, { hex, gloss: true });
    const arc = { kind: 'ring', r: R * width, tube: R * 0.045, arc: Math.PI * 0.68 };
    if (kind === 'smile') return put('head', { ...arc, c: at(0, -0.94, z + 0.12), axis: [0, 1, 0], start: Math.PI * 0.16 }, { hex });
    // A frown leans back with the head, so its peak stays on the skin
    const tilt = Math.asin(z - 0.2 + width) - Math.asin(width);
    const depth = Math.sqrt(1 - width * width) + FROWN_LIFT;
    return put('head', { ...arc, c: at(0, -Math.cos(tilt) * depth, Math.sin(tilt) * depth), axis: [0, Math.cos(tilt), -Math.sin(tilt)], start: Math.PI * 1.16 }, { hex });
  };
  const cheeks = (z = -0.08) => {
    for (const sign of SIDES) put('head', { kind: 'sphere', c: at(sign * 0.58, -0.78, z), r: R * 0.14, squash: [1, 0.6, 0.8] }, { hex: ROSY });
  };
  // A thick scarf with a striped tail down the front
  const scarf = ([hex, stripe], ring = body.topR) => {
    const low = add(neck, [0, 0, -0.035]);
    put('torso', { kind: 'ring', c: low, r: ring + 0.02, tube: 0.08, axis: UP }, { hex });
    const x = side * ring * 0.5;
    const top = [x, -ring - 0.09, neck[2] - 0.06];
    const reach = neck[2] * 0.4;
    const end = [x * 1.15, -body.radiusAt(neck[2] - reach) - 0.08, neck[2] - reach];
    const between = (share) => top.map((value, axis) => value + (end[axis] - value) * share);
    put('torso', { kind: 'capsule', a: top, b: end, r: 0.058 }, { hex });
    for (const share of [0.55, 0.9]) put('torso', { kind: 'cone', a: between(share - 0.1), b: between(share + 0.08), r1: 0.064, r2: 0.064 }, { hex: stripe });
  };
  const tophat = (hex, band) => {
    put('head', { kind: 'cone', a: at(0, 0, 0.66), b: at(0, 0, 0.74), r1: R * 1.02, r2: R * 1.02 }, { hex, gloss: true });
    put('head', { kind: 'cone', a: at(0, 0, 0.7), b: at(0, 0, 1.55), r1: R * 0.64, r2: R * 0.7 }, { hex, gloss: true });
    put('head', { kind: 'cone', a: at(0, 0, 0.75), b: at(0, 0, 0.95), r1: R * 0.67, r2: R * 0.685 }, { hex: band, ...ACCENT });
  };
  // bobble: null for a plain one, else its size in head radii
  const beanie = ([hex, stripe], bobble = 0.26) => {
    put('head', { kind: 'dome', c: at(0, 0, 0.3), r: R * 1.02, h: R * (bobble ? 0.92 : 0.78) }, { hex });
    put('head', { kind: 'ring', c: at(0, 0, 0.32), r: R * 0.99, tube: R * 0.14, axis: UP }, { hex: stripe, ...(bobble ? {} : ACCENT) });
    if (bobble) put('head', { kind: 'sphere', c: at(0, 0, 1.18 + bobble * 0.55), r: R * bobble }, { hex: stripe, ...ACCENT });
  };
  // A flat band over the top of the head and a fluffy cup on each ear
  const muffs = (hex) => {
    for (const y of [-0.07, 0.07]) put('head', { kind: 'ring', c: at(0, y, 0), r: R * 1.07, tube: R * 0.06, axis: [0, 1, 0], start: Math.PI, arc: Math.PI }, { hex: COAL });
    for (const sign of SIDES) {
      put('head', { kind: 'sphere', c: at(sign * 1.08, 0, -0.04), r: R * 0.38, squash: [0.66, 1, 1] }, { hex });
      for (let tuft = 0; tuft < 9; tuft++) {
        const angle = (tuft / 9) * Math.PI * 2;
        put('head', { kind: 'sphere', c: at(sign * (1.06 + (tuft % 2) * 0.05), Math.cos(angle) * 0.24, -0.04 + Math.sin(angle) * 0.24), r: R * 0.18 }, { hex });
      }
      put('head', { kind: 'sphere', c: at(sign * 1.02, 0, 0.42), r: R * 0.11 }, { hex: GOLD, ...ACCENT });
    }
  };
  const flatCap = (hex) => {
    put('head', { kind: 'dome', c: at(0, 0.02, 0.36), r: R * 1.04, h: R * 0.76 }, { hex });
    put('head', { kind: 'sphere', c: at(0, -0.92, 0.42), r: R * 0.5, squash: [1.1, 0.8, 0.16] }, { hex });
    put('head', { kind: 'sphere', c: at(0, 0.02, 1.12), r: R * 0.1 }, { hex: GOLD, ...ACCENT });
  };
  const hair = (hex) => put('head', { kind: 'sphere', c: at(0, 0.16, 0.08), r: R * 0.97, squash: [1.04, 0.98, 1] }, { hex });
  // A red and white cane standing up from a point
  const cane = (bone, foot, tall = 0.42) => {
    const bands = 6;
    const step = tall / bands;
    for (let band = 0; band < bands; band++) put(bone, { kind: 'cone', a: add(foot, [0, 0, band * step]), b: add(foot, [0, 0, (band + 1) * step]), r1: 0.028, r2: 0.028 }, { hex: band % 2 ? WHITE : RED, gloss: true });
    put(bone, { kind: 'ring', c: add(foot, [-side * 0.065, 0, tall]), r: 0.065, tube: 0.028, axis: [0, 1, 0], start: Math.PI, arc: Math.PI }, { hex: RED, gloss: true });
  };
  const mitts = (hex) => {
    for (const name of ['handL', 'handR']) put(name, { kind: 'sphere', c: joints[name], r: 0.055 * params.height * 1.14 }, { hex });
  };
  const cuffs = (hex, drop = 0.07) => {
    for (const name of ['handL', 'handR']) put(name, { kind: 'ring', c: add(joints[name], [0, 0.02, drop]), r: 0.07, tube: 0.034, axis: UP }, { hex });
  };
  // A soft pointed hat; its tip leans over and carries a ball
  const pointedHat = (hex, lean, ball, { trim = WHITE, tall = 1.15, drop = 0, slip = 0 } = {}) => {
    // slip: how far it slides to one side, in head radii
    put('head', { kind: 'ring', c: at(slip, 0, 0.5), r: R * 0.9, tube: R * 0.17, axis: [slip * 1.7, 0, 1] }, { hex: trim });
    put('head', { kind: 'dome', c: at(slip * 0.8, 0, 0.46), r: R * 0.96, h: R * 0.66 }, { hex });
    const bend = at(lean * 0.35 + slip * 2, 0, 0.5 + tall * 0.75);
    const tip = at(lean * 1.15, -0.05, 0.5 + tall - drop);
    put('head', { kind: 'cone', a: at(slip, 0, 0.5), b: bend, r1: R * 0.92, r2: R * 0.42 }, { hex });
    put('head', { kind: 'sphere', c: bend, r: R * 0.42 }, { hex });
    put('head', { kind: 'cone', a: bend, b: tip, r1: R * 0.41, r2: R * 0.12 }, { hex });
    put('head', { kind: 'sphere', c: tip, r: R * 0.22 }, { hex: ball, gloss: true });
  };
  const belt = (tilt, hex, { x = 0, size = 0.15 } = {}) => {
    put('torso', { kind: 'ring', c: waist, r: body.waistR + 0.005, tube: 0.05, axis: [tilt, 0, 1] }, { hex: COAL, gloss: true });
    const z = waist[2] - tilt * x;
    put('torso', { kind: 'box', c: front(z, 0.05, x), size: [size, 0.035, size * 0.85] }, { hex, gloss: true, ...ACCENT });
    put('torso', { kind: 'box', c: front(z, 0.065, x), size: [size * 0.55, 0.03, size * 0.4] }, { hex: COAL });
  };

  if (festive === 'snowman') {
    // Two snowballs over the peg body, then the head
    const low = body.baseR * 1.18;
    const mid = low * 0.76;
    const midZ = neck[2] - mid * 0.72;
    put('hips', { kind: 'sphere', c: [0, 0, low * 0.9], r: low, squash: [1, 1, 0.92] }, { hex: WHITE });
    put('torso', { kind: 'sphere', c: [0, 0, midZ], r: mid }, { hex: WHITE });
    for (let button = 0; button < own.buttons; button++) {
      const lift = [0.35, -0.12, -0.6][button] * mid;
      put('torso', { kind: 'sphere', c: [0, -Math.sqrt(mid * mid - lift * lift), midZ + lift], r: 0.036 }, { hex: COAL });
    }
    eyes(COAL, 0.24, 0.1);
    put('head', { kind: 'cone', a: at(0, -0.9, 0), b: at(0, -1.75, -0.04), r1: R * 0.17, r2: 0.006 }, { hex: CARROT });
    for (let dot = 0; dot < 5; dot++) {
      const angle = (dot / 4 - 0.5) * 1.3;
      put('head', { kind: 'sphere', c: at(Math.sin(angle) * 0.5, -0.87, -0.28 - Math.cos(angle) * 0.14), r: R * 0.05 }, { hex: COAL });
    }
    scarf(own.scarf, mid * 0.72);
    // Stick arms with twig fingers, no hands
    for (const sign of SIDES) {
      const lifted = own.wave === 2 || (own.wave === 1 && sign !== side);
      const from = [sign * mid * 0.85, 0, midZ + mid * 0.2];
      const to = [sign * (mid + 0.3), -0.07, midZ + (lifted ? 0.42 : 0.06)];
      put('torso', { kind: 'capsule', a: from, b: to, r: 0.021 }, { hex: TWIG });
      for (const [dx, dy, dz] of [[0.09, 0, 0.07], [0.02, -0.05, 0.11], [0.1, 0.02, -0.02]]) put('torso', { kind: 'capsule', a: to, b: add(to, [sign * dx, dy, dz]), r: 0.013 }, { hex: TWIG });
      if (sign !== side) continue;
      if (own.held === 'broom') {
        put('torso', { kind: 'capsule', a: [to[0], to[1] - 0.03, 0.2], b: [to[0], to[1] - 0.03, neck[2] + 0.35], r: 0.02 }, { hex: TWIG });
        put('torso', { kind: 'cone', a: [to[0], to[1] - 0.03, 0.01], b: [to[0], to[1] - 0.03, 0.26], r1: 0.12, r2: 0.035 }, { hex: STRAW });
      }
      if (own.held === 'cane') cane('torso', add(to, [0, -0.03, -0.24]), 0.44);
      if (own.held === 'lantern') {
        put('torso', { kind: 'capsule', a: to, b: add(to, [0, -0.02, -0.09]), r: 0.008 }, { hex: COAL });
        put('torso', { kind: 'cone', a: add(to, [0, -0.02, -0.26]), b: add(to, [0, -0.02, -0.11]), r1: 0.06, r2: 0.06 }, { hex: 0xffc45a, gloss: true });
        for (const z of [-0.28, -0.11]) put('torso', { kind: 'cone', a: add(to, [0, -0.02, z]), b: add(to, [0, -0.02, z + 0.025]), r1: 0.075, r2: 0.07 }, { hex: COAL });
      }
    }
    if (own.hat === 'tophat') tophat(own.hatHex, own.scarf[0]);
    if (own.hat === 'beanie') beanie(own.scarf);
    if (own.hat === 'muffs') muffs(own.scarf[0]);
    if (own.hat === 'cap') flatCap(own.hatHex);
    if (own.hat === 'pail') {
      put('head', { kind: 'cone', a: at(0.08, 0, 0.62), b: at(0.24, 0, 1.4), r1: R * 0.78, r2: R * 0.54 }, { hex: TIN, gloss: true });
      put('head', { kind: 'ring', c: at(0.09, 0, 0.66), r: R * 0.78, tube: R * 0.05, axis: [0.2, 0, 1] }, { hex: TIN, gloss: true, ...ACCENT });
    }
  }

  if (festive === 'gingerbread') {
    const [first, second, third] = own.drops;
    // Gumdrop buttons
    for (const [share, hex] of [[0.72, first], [0.48, second], [0.24, third]]) put('torso', { kind: 'sphere', c: front(neck[2] * share, 0.005), r: 0.058, squash: [1, 0.8, 1] }, { hex, gloss: true, ...(hex === first ? ACCENT : {}) });
    // Piped icing: a wavy hem, wrists and a wave over the brow
    for (let ring = 0; ring < own.waves; ring++) {
      const z = 0.15 + ring * 0.14;
      const count = 18;
      const point = (step) => {
        const angle = (step / count) * Math.PI * 2;
        const reach = body.radiusAt(z) + 0.012;
        return [Math.cos(angle) * reach, Math.sin(angle) * reach, z + (step % 2 ? 0.035 : -0.035)];
      };
      for (let step = 0; step < count; step++) put('hips', { kind: 'capsule', a: point(step), b: point(step + 1), r: 0.017 }, { hex: ICING });
    }
    for (const name of ['handL', 'handR']) put(name, { kind: 'ring', c: add(joints[name], [0, 0, 0.015]), r: R * 0.225, tube: 0.017, axis: UP }, { hex: ICING });
    for (const sign of SIDES) put('head', { kind: 'sphere', c: at(sign * 0.34, -0.93, 0.18), r: R * 0.115, squash: [1, 0.55, 1] }, { hex: ICING });
    eyes(COAL, 0.18, 0.055);
    mouth(own.mouth, ICING, -0.3, 0.36);
    if (own.mouth === 'smile') cheeks(-0.1);
    else for (const sign of SIDES) put('head', { kind: 'capsule', a: at(sign * 0.18, -0.93, 0.38), b: at(sign * 0.46, -0.84, 0.48), r: R * 0.035 }, { hex: ICING });
    if (own.wear === 'bow') {
      for (const sign of SIDES) put('torso', { kind: 'cone', a: add(front(neck[2] * 0.9, 0.05), [sign * 0.02, 0, 0]), b: add(front(neck[2] * 0.9, 0.05), [sign * 0.17, 0, 0]), r1: 0.02, r2: 0.085 }, { hex: own.scarf[0] });
      put('torso', { kind: 'sphere', c: front(neck[2] * 0.9, 0.06), r: 0.04 }, { hex: own.scarf[1] });
    }
    if (own.wear === 'scarf') scarf(own.scarf);
    if (own.wear === 'swirl') {
      const count = 14;
      const point = (step) => {
        const angle = (step / count) * Math.PI * 2;
        const z = 0.62 + (step % 2 ? 0.1 : -0.04);
        const reach = Math.sqrt(1 - z * z) + 0.02;
        return at(Math.cos(angle) * reach, Math.sin(angle) * reach, z);
      };
      for (let step = 0; step < count; step++) put('head', { kind: 'capsule', a: point(step), b: point(step + 1), r: R * 0.05 }, { hex: ICING });
      put('head', { kind: 'sphere', c: at(0, 0, 1.02), r: R * 0.17 }, { hex: first, gloss: true });
    }
    if (own.wear === 'hairbow') {
      for (const sign of SIDES) put('head', { kind: 'cone', a: at(0.45 + sign * 0.04, -0.2, 0.93), b: at(0.45 + sign * 0.42, -0.2, 0.98), r1: R * 0.05, r2: R * 0.24 }, { hex: own.scarf[0] });
      put('head', { kind: 'sphere', c: at(0.45, -0.2, 0.94), r: R * 0.12 }, { hex: own.scarf[1] });
    }
    if (own.held === 'cane') cane(holdName, add(held, [0, -0.05, -0.12]), 0.4);
    if (own.held === 'lollipop') {
      put(holdName, { kind: 'capsule', a: add(held, [0, -0.05, -0.1]), b: add(held, [0, -0.05, 0.25]), r: 0.014 }, { hex: WHITE });
      put(holdName, { kind: 'cone', a: add(held, [0, -0.075, 0.33]), b: add(held, [0, -0.025, 0.33]), r1: 0.12, r2: 0.12 }, { hex: second, gloss: true });
      put(holdName, { kind: 'ring', c: add(held, [0, -0.08, 0.33]), r: 0.065, tube: 0.015, axis: [0, 1, 0] }, { hex: WHITE });
    }
  }

  if (festive === 'caroler') {
    // An open songbook held in both hands
    const book = [0, joints.handL[1] - 0.05, joints.handL[2] + 0.1];
    put('torso', { kind: 'box', c: book, size: [0.44, 0.035, 0.28] }, { hex: own.book });
    for (const sign of SIDES) {
      put('torso', { kind: 'box', c: add(book, [sign * 0.105, 0.026, 0.005]), size: [0.195, 0.03, 0.25] }, { hex: ICING });
      put('torso', { kind: 'box', c: add(book, [sign * 0.105, 0.0, 0.142]), size: [0.195, 0.07, 0.016] }, { hex: ICING });
    }
    put('torso', { kind: 'sphere', c: add(book, [0, -0.02, 0.02]), r: 0.05, squash: [1, 0.4, 1] }, { hex: GOLD, gloss: true });
    for (const share of [0.72, 0.5]) put('torso', { kind: 'sphere', c: front(neck[2] * share, 0), r: 0.026 }, { hex: GOLD, gloss: true });
    mitts(own.scarf[0]);
    hair(own.hair);
    scarf(own.scarf);
    eyes(COAL, 0.16, 0.075);
    cheeks();
    mouth('open', MOUTH, -0.32);
    if (own.hat === 'tophat') tophat(own.hatHex, own.scarf[0]);
    if (own.hat === 'cap') flatCap(own.hatHex);
    if (own.hat === 'beanie') beanie(own.scarf);
    if (own.hat === 'muffs') muffs(own.scarf[0]);
    // Notes on the air beside the singer
    for (let note = 0; note < own.notes; note++) {
      const spot = at(-side * (1.45 + note * 0.5), -0.5, 0.3 + note * 0.62);
      const ink = { hex: COAL, gloss: true };
      put('head', { kind: 'sphere', c: spot, r: 0.062, squash: [1.25, 0.7, 0.9] }, ink);
      put('head', { kind: 'capsule', a: add(spot, [0.062, 0, 0.01]), b: add(spot, [0.062, 0, 0.24]), r: 0.014 }, ink);
      put('head', { kind: 'capsule', a: add(spot, [0.062, 0, 0.24]), b: add(spot, [0.15, 0, 0.15]), r: 0.02 }, ink);
    }
  }

  if (festive === 'skater') {
    hair(own.hair);
    if (own.tail) put('head', { kind: 'capsule', a: at(0, 1.02, 0.05), b: at(0, 1.2, -0.75), r: R * 0.17 }, { hex: own.hair });
    if (own.hat === 'muffs') muffs(own.beanie[0]);
    else beanie(own.beanie, own.hat === 'bobble' ? 0.44 : null);
    // A bobble hat has ear flaps on strings
    if (own.hat === 'bobble') for (const sign of SIDES) {
      put('head', { kind: 'sphere', c: at(sign * 0.98, 0, 0.02), r: R * 0.32, squash: [0.45, 0.9, 1.2] }, { hex: own.beanie[0] });
      put('head', { kind: 'capsule', a: at(sign * 1.02, -0.05, -0.3), b: at(sign * 1.02, -0.2, -1.0), r: R * 0.05 }, { hex: own.beanie[1] });
      put('head', { kind: 'sphere', c: at(sign * 1.02, -0.2, -1.05), r: R * 0.12 }, { hex: own.beanie[1] });
    }
    scarf(own.scarf);
    mitts(own.mitts);
    eyes(COAL, 0.06, 0.075);
    cheeks(-0.16);
    mouth('smile', MOUTH, -0.36, 0.2);
    if (own.skirt) put('hips', { kind: 'cone', a: [0, 0, waist[2] * 0.55], b: add(waist, [0, 0, 0.03]), r1: body.baseR + 0.17, r2: body.waistR + 0.01 }, { hex: own.beanie[0] });
    put('torso', { kind: 'ring', c: add(waist, [0, 0, 0.02]), r: body.waistR, tube: 0.035, axis: UP }, { hex: own.scarf[1] });
    for (const sign of SIDES) {
      const x = sign * body.baseR * 0.55;
      // Snow boots while the skates hang from a hand
      if (own.skates) {
        put('hips', { kind: 'capsule', a: [x, 0.02, 0.07], b: [x, 0.02, 0.2], r: 0.09 }, { hex: TWIG });
        put('hips', { kind: 'capsule', a: [x, 0.02, 0.07], b: [x, -0.14, 0.065], r: 0.075 }, { hex: TWIG });
        put('hips', { kind: 'ring', c: [x, 0.02, 0.23], r: 0.07, tube: 0.035, axis: UP }, { hex: ICING });
        const boot = add(held, [sign * 0.075, -0.06 - sign * 0.05, -0.3 - (sign > 0 ? 0.05 : 0)]);
        put(holdName, { kind: 'capsule', a: add(held, [0, -0.04, 0]), b: add(boot, [0, 0.04, 0.1]), r: 0.01 }, { hex: COAL });
        put(holdName, { kind: 'capsule', a: add(boot, [0, 0.04, 0.02]), b: add(boot, [0, 0.04, 0.1]), r: 0.055 }, { hex: WHITE });
        put(holdName, { kind: 'capsule', a: add(boot, [0, 0.04, 0]), b: add(boot, [0, -0.09, -0.01]), r: 0.045 }, { hex: WHITE });
        put(holdName, { kind: 'box', c: add(boot, [0, -0.03, -0.075]), size: [0.02, 0.27, 0.05] }, { hex: ICE_BLUE, gloss: true });
        continue;
      }
      put('hips', { kind: 'capsule', a: [x, 0.03, 0.12], b: [x, 0.03, 0.2], r: 0.085 }, { hex: WHITE });
      put('hips', { kind: 'capsule', a: [x, 0.03, 0.1], b: [x, -0.15, 0.09], r: 0.07 }, { hex: WHITE });
      put('hips', { kind: 'box', c: [x, -0.07, 0.015], size: [0.024, 0.42, 0.045] }, { hex: ICE_BLUE, gloss: true });
    }
  }

  if (festive === 'elf') {
    const [suit, trim] = own.suit;
    pointedHat(suit, own.lean, GOLD, { trim, tall: 1.4, drop: 0.55 });
    for (const sign of SIDES) {
      put('head', { kind: 'cone', a: at(sign * 0.86, 0, -0.02), b: at(sign * 1.55, 0.05, 0.34), r1: R * 0.24, r2: 0.012 }, { color: 'skin', gloss: true });
    }
    // A collar of points
    const points = 9;
    for (let point = 0; point < points; point++) {
      const angle = ((point + 0.5) / points) * Math.PI * 2 - Math.PI / 2;
      const spot = (reach, z) => [Math.cos(angle) * reach, Math.sin(angle) * reach, neck[2] + z];
      put('torso', { kind: 'cone', a: spot(body.topR * 0.75, 0), b: spot(body.topR + 0.17, -0.11), r1: 0.085, r2: 0.008 }, { hex: trim });
      if (point % 3 === 0) put('torso', { kind: 'sphere', c: spot(body.topR + 0.175, -0.115), r: 0.025 }, { hex: GOLD, gloss: true });
    }
    eyes(COAL, 0.12, 0.085);
    cheeks(-0.12);
    mouth('smile', MOUTH, -0.34, 0.26);
    put('torso', { kind: 'ring', c: waist, r: body.waistR, tube: 0.038, axis: UP }, { hex: COAL });
    put('torso', { kind: 'box', c: front(waist[2], 0.035), size: [0.12, 0.03, 0.1] }, { hex: GOLD, gloss: true, ...ACCENT });
    // Shoes with curled toes
    for (const sign of SIDES) {
      const x = sign * body.baseR * 0.55;
      put('hips', { kind: 'capsule', a: [x, 0, 0.06], b: [x, -0.24, 0.06], r: 0.075 }, { hex: trim });
      put('hips', { kind: 'cone', a: [x, -0.27, 0.07], b: [x, -0.37, 0.19], r1: 0.06, r2: 0.015 }, { hex: trim });
      put('hips', { kind: 'sphere', c: [x, -0.37, 0.21], r: 0.032 }, { hex: GOLD, gloss: true });
    }
    if (own.held === 'present') {
      const box = [0, joints.handL[1] - 0.02, joints.handL[2] + 0.04];
      put('torso', { kind: 'box', c: box, size: [0.28, 0.24, 0.24] }, { hex: own.gift[0] });
      put('torso', { kind: 'box', c: box, size: [0.055, 0.25, 0.25] }, { hex: own.gift[1] });
      put('torso', { kind: 'box', c: box, size: [0.29, 0.055, 0.25] }, { hex: own.gift[1] });
      for (const sign of SIDES) put('torso', { kind: 'sphere', c: add(box, [sign * 0.05, 0, 0.15]), r: 0.05, squash: [1.2, 0.6, 0.8] }, { hex: own.gift[1] });
    }
    if (own.held === 'hammer') {
      put(holdName, { kind: 'capsule', a: add(held, [0, -0.04, -0.1]), b: add(held, [0, -0.04, 0.24]), r: 0.02 }, { hex: TWIG });
      put(holdName, { kind: 'cone', a: add(held, [-0.11, -0.04, 0.25]), b: add(held, [0.11, -0.04, 0.25]), r1: 0.055, r2: 0.055 }, { hex: RED, gloss: true });
    }
    if (own.held === 'cane') cane(holdName, add(held, [0, -0.05, -0.14]), 0.42);
  }

  if (festive === 'nutcracker') {
    // The mouth is set into the face: small blocks that follow its curve, teeth in a row
    const face = (x, z, lift) => at(x, lift - NUT_HEAD[1] * Math.sqrt(Math.max(0.05, 1 - (x / NUT_HEAD[0]) ** 2 - (z / NUT_HEAD[2]) ** 2)), z);
    const blocks = (count, wide, rows, tall, lift, hex, gap = 0) => {
      for (const z of rows) for (let index = 0; index < count; index++) {
        const x = ((index + 0.5) / count - 0.5) * wide;
        put('head', { kind: 'box', c: face(x, z, lift), size: [R * (wide / count - gap), R * 0.12, R * tall] }, { hex, ...(gap ? { gloss: true } : {}) });
      }
    };
    blocks(9, 1.0, [-0.27, -0.4, -0.53, -0.66], 0.14, 0, MOUTH);
    blocks(6, 0.84, [-0.38, -0.5], 0.13, -0.035, ICING, 0.025);
    // The jaw's two slots run on down to the beard
    for (const sign of SIDES) for (const z of [-0.74, -0.84]) put('head', { kind: 'box', c: face(sign * 0.46, z, 0.01), size: [R * 0.07, R * 0.12, R * 0.12] }, { hex: MOUTH });
    // A big moustache, whiskers and a full square beard
    for (const sign of SIDES) {
      put('head', { kind: 'cone', a: at(sign * 0.04, -1.02, -0.16), b: at(sign * 0.62, -0.86, -0.2), r1: R * 0.17, r2: R * 0.13 }, { hex: WHITE });
      put('head', { kind: 'cone', a: at(sign * 0.6, -0.86, -0.2), b: at(sign * 0.98, -0.72, 0.1), r1: R * 0.13, r2: R * 0.025 }, { hex: WHITE });
      put('head', { kind: 'sphere', c: at(sign * 0.88, -0.1, -0.22), r: R * 0.3, squash: [0.6, 1.1, 1.7] }, { hex: WHITE });
      put('head', { kind: 'sphere', c: at(sign * 0.66, -0.42, -0.8), r: R * 0.34, squash: [0.9, 0.9, 1.1] }, { hex: WHITE });
      put('head', { kind: 'sphere', c: at(sign * 0.3, -0.72, -1.52), r: R * 0.3, squash: [1, 0.75, 1] }, { hex: WHITE });
    }
    put('head', { kind: 'sphere', c: at(0, -0.55, -1.2), r: R * 0.66, squash: [1.02, 0.66, 0.72] }, { hex: WHITE });
    put('head', { kind: 'sphere', c: at(0, -0.76, -1.66), r: R * 0.32, squash: [1, 0.75, 1] }, { hex: WHITE });
    // The lever that works the jaw, down the back
    put('head', { kind: 'capsule', a: at(0, 0.8, -0.45), b: at(0, 1.25, -0.55), r: R * 0.11 }, { hex: TWIG });
    put('head', { kind: 'capsule', a: at(0, 1.25, -0.55), b: at(0, 1.5, -2.0), r: R * 0.11 }, { hex: TWIG });
    put('head', { kind: 'sphere', c: at(0, 1.52, -2.1), r: R * 0.17 }, { hex: GOLD, gloss: true });
    put('head', { kind: 'sphere', c: at(0, -0.98, 0.04), r: R * 0.16 }, { color: 'skin', gloss: true });
    for (const sign of SIDES) {
      put('head', { kind: 'sphere', c: at(sign * 0.6, -0.68, 0.06), r: R * 0.16, squash: [1, 0.5, 0.9] }, { hex: ROSY });
      put('head', { kind: 'sphere', c: at(sign * 0.33, -0.86, 0.26), r: R * 0.18, squash: [1, 0.6, 1] }, { hex: WHITE, gloss: true });
      put('head', { kind: 'capsule', a: at(sign * 0.16, -0.94, 0.5), b: at(sign * 0.52, -0.8, 0.52), r: R * 0.05 }, { hex: COAL });
    }
    eyes(COAL, 0.24, 0.07);
    if (own.hat === 'shako') {
      put('head', { kind: 'cone', a: at(0, 0, 0.52), b: at(0, 0, 1.85), r1: R * 0.86, r2: R * 0.94 }, { hex: COAL, gloss: true });
      for (const z of [0.62, 1.78]) put('head', { kind: 'cone', a: at(0, 0, z), b: at(0, 0, z + 0.16), r1: R * 0.95, r2: R * 0.97 }, { hex: GOLD, gloss: true, ...ACCENT });
      put('head', { kind: 'sphere', c: at(0, -0.92, 1.25), r: R * 0.24, squash: [1, 0.4, 1.1] }, { hex: GOLD, gloss: true });
      put('head', { kind: 'cone', a: at(0, -0.75, 1.75), b: at(0, -0.8, 2.6), r1: R * 0.09, r2: R * 0.2 }, { hex: own.plume });
    }
    if (own.hat === 'crown') {
      put('head', { kind: 'cone', a: at(0, 0, 0.55), b: at(0, 0, 1.1), r1: R * 0.88, r2: R * 1.0 }, { hex: GOLD, gloss: true, ...ACCENT });
      for (let point = 0; point < 7; point++) {
        const angle = (point / 7) * Math.PI * 2 - Math.PI / 2;
        put('head', { kind: 'cone', a: at(Math.cos(angle) * 0.86, Math.sin(angle) * 0.86, 1.05), b: at(Math.cos(angle) * 1.0, Math.sin(angle) * 1.0, 1.55), r1: R * 0.17, r2: R * 0.03 }, { hex: GOLD, gloss: true, ...ACCENT });
        put('head', { kind: 'sphere', c: at(Math.cos(angle) * 1.0, Math.sin(angle) * 1.0, 1.58), r: R * 0.08 }, { hex: own.plume, gloss: true });
      }
      put('head', { kind: 'dome', c: at(0, 0, 1.0), r: R * 0.9, h: R * 0.5 }, { hex: own.coat });
    }
    if (own.hat === 'bearskin') {
      // Tall and shaggy, a gold chain at the brow and a plume at one side
      put('head', { kind: 'cone', a: at(0, 0, 0.5), b: at(0, 0, 1.6), r1: R * 1.0, r2: R * 0.98 }, { hex: COAL });
      put('head', { kind: 'dome', c: at(0, 0, 1.58), r: R * 0.98, h: R * 0.72 }, { hex: COAL });
      for (let tuft = 0; tuft < 30; tuft++) {
        const angle = tuft * 2.4;
        const z = 0.62 + (tuft / 30) * 1.25;
        put('head', { kind: 'cone', a: at(Math.cos(angle) * 0.9, Math.sin(angle) * 0.9, z + 0.18), b: at(Math.cos(angle) * 1.1, Math.sin(angle) * 1.1, z - 0.1), r1: R * 0.2, r2: R * 0.03 }, { hex: COAL });
      }
      put('head', { kind: 'ring', c: at(0, 0, 0.52), r: R * 1.0, tube: R * 0.07, axis: UP }, { hex: GOLD, gloss: true, ...ACCENT });
      put('head', { kind: 'cone', a: at(1.05, -0.1, 0.8), b: at(1.18, -0.1, 1.7), r1: R * 0.08, r2: R * 0.2 }, { hex: own.plume });
    }
    // Uniform: buttons in two rows, a belt, epaulettes with fringe, black boots
    for (const share of [0.62, 0.78]) for (const sign of SIDES) put('torso', { kind: 'sphere', c: front(neck[2] * share, 0.01, sign * 0.11), r: 0.034 }, { hex: GOLD, gloss: true });
    put('torso', { kind: 'ring', c: waist, r: body.waistR, tube: 0.045, axis: UP }, { hex: COAL, gloss: true });
    put('torso', { kind: 'box', c: front(waist[2], 0.045), size: [0.13, 0.03, 0.11] }, { hex: GOLD, gloss: true });
    for (const sign of SIDES) {
      const shoulder = add(neck, [sign * (body.topR + 0.05), 0, -0.06]);
      put('torso', { kind: 'cone', a: shoulder, b: add(shoulder, [0, 0, 0.05]), r1: 0.13, r2: 0.12 }, { hex: GOLD, gloss: true });
      for (let strand = 0; strand < 5; strand++) {
        const angle = (strand / 4 - 0.5) * Math.PI * 0.9;
        put('torso', { kind: 'capsule', a: add(shoulder, [sign * Math.cos(angle) * 0.11, Math.sin(angle) * 0.11, 0]), b: add(shoulder, [sign * Math.cos(angle) * 0.125, Math.sin(angle) * 0.125, -0.07]), r: 0.018 }, { hex: GOLD, gloss: true });
      }
      const x = sign * body.baseR * 0.5;
      put('hips', { kind: 'cone', a: [x, 0, 0.01], b: [x, 0, 0.26], r1: 0.13, r2: 0.12 }, { hex: COAL, gloss: true });
      put('hips', { kind: 'sphere', c: [x, -0.11, 0.05], r: 0.1, squash: [1, 1.2, 0.5] }, { hex: COAL, gloss: true });
    }
    cuffs(GOLD, 0.06);
    if (own.held === 'sabre') {
      put(holdName, { kind: 'capsule', a: add(held, [0, -0.05, -0.05]), b: add(held, [0, -0.08, 0.72]), r: 0.02 }, { hex: 0xd8dde2, gloss: true });
      put(holdName, { kind: 'ring', c: add(held, [0, -0.05, 0.02]), r: 0.085, tube: 0.018, axis: UP }, { hex: GOLD, gloss: true });
    }
    if (own.held === 'staff') {
      put(holdName, { kind: 'capsule', a: [held[0], held[1] - 0.06, 0.02], b: [held[0], held[1] - 0.06, neck[2] + 0.5], r: 0.026 }, { hex: TWIG });
      put(holdName, { kind: 'sphere', c: [held[0], held[1] - 0.06, neck[2] + 0.56], r: 0.085 }, { hex: GOLD, gloss: true });
    }
  }

  if (festive === 'santa') {
    pointedHat(RED, side * 0.7, WHITE, { tall: 1.3, drop: 0.55 });
    // A full beard down over the chest, in soft rolls
    put('head', { kind: 'sphere', c: at(0, -0.5, -0.62), r: R * 0.86, squash: [1.02, 0.72, 0.85] }, { hex: WHITE });
    put('head', { kind: 'sphere', c: at(0, -0.72, -1.18), r: R * 0.68, squash: [1, 0.72, 1] }, { hex: WHITE });
    put('head', { kind: 'cone', a: at(0, -0.8, -1.4), b: at(0, -0.98, -1.95), r1: R * 0.5, r2: R * 0.12 }, { hex: WHITE });
    for (const sign of SIDES) {
      put('head', { kind: 'sphere', c: at(sign * 0.66, -0.45, -0.38), r: R * 0.42, squash: [0.9, 0.9, 1.2] }, { hex: WHITE });
      put('head', { kind: 'sphere', c: at(sign * 0.46, -0.78, -1.0), r: R * 0.32 }, { hex: WHITE });
      put('head', { kind: 'cone', a: at(sign * 0.03, -1.12, -0.2), b: at(sign * 0.6, -0.98, -0.34), r1: R * 0.19, r2: R * 0.05 }, { hex: WHITE });
      put('head', { kind: 'capsule', a: at(sign * 0.2, -0.93, 0.4), b: at(sign * 0.48, -0.84, 0.36), r: R * 0.075 }, { hex: WHITE });
      put('head', { kind: 'ring', c: at(sign * 0.33, -1.02, 0.1), r: R * 0.19, tube: R * 0.03, axis: [sign * 0.3, -1, 0] }, { hex: GOLD, gloss: true });
    }
    eyes(COAL, 0.13, 0.085);
    cheeks(-0.04);
    put('head', { kind: 'sphere', c: at(0, -1.04, -0.03), r: R * 0.14 }, { hex: ROSY, gloss: true });
    belt(0, GOLD, { size: 0.24 });
    put('hips', { kind: 'ring', c: [0, 0, 0.11], r: body.baseR, tube: 0.075, axis: UP }, { hex: WHITE });
    put('hips', { kind: 'capsule', a: front(waist[2] - 0.07, 0.01), b: front(0.13, 0.01), r: 0.05 }, { hex: WHITE });
    for (const sign of SIDES) put('hips', { kind: 'sphere', c: [sign * body.baseR * 0.5, -body.baseR * 0.75, 0.06], r: 0.14, squash: [0.9, 1.3, 0.55] }, { hex: COAL, gloss: true });
    cuffs(WHITE, 0.05);
    mitts(0x2f6b46);
    // The sack over his shoulder, presents at the top
    const sackAt = [side * 0.27, body.topR + 0.34, neck[2] - 0.12];
    put('torso', { kind: 'sphere', c: sackAt, r: 0.36, squash: [1.05, 0.9, 1.1] }, { hex: SACK });
    put('torso', { kind: 'cone', a: add(sackAt, [0, -0.02, 0.3]), b: add(sackAt, [0.02 * side, -0.05, 0.52]), r1: 0.17, r2: 0.22 }, { hex: SACK });
    put('torso', { kind: 'ring', c: add(sackAt, [0, -0.03, 0.34]), r: 0.17, tube: 0.03, axis: UP }, { hex: GOLD, gloss: true });
    put('torso', { kind: 'box', c: add(sackAt, [-0.07, -0.05, 0.56]), size: [0.17, 0.17, 0.17] }, { hex: GREEN });
    put('torso', { kind: 'box', c: add(sackAt, [-0.07, -0.05, 0.56]), size: [0.04, 0.18, 0.18] }, { hex: WHITE });
    put('torso', { kind: 'box', c: add(sackAt, [0.12, -0.02, 0.53]), size: [0.14, 0.14, 0.2] }, { hex: 0x2a7ab0 });
    // A gold hand bell
    put(holdName, { kind: 'capsule', a: add(held, [0, -0.05, -0.02]), b: add(held, [0, -0.05, 0.09]), r: 0.022 }, { hex: TWIG });
    put(holdName, { kind: 'cone', a: add(held, [0, -0.05, 0.09]), b: add(held, [0, -0.05, 0.25]), r1: 0.05, r2: 0.12 }, { hex: GOLD, gloss: true });
  }

  if (festive === 'mallsanta') {
    // The hat has slid to one side
    pointedHat(own.suit, own.askew * 0.7, FAKE_BEARD, { trim: FAKE_BEARD, tall: 0.9, drop: 0.85, slip: own.askew * 0.24 });
    // A curly fake beard hung too low, under a bare chin
    for (const [z, y, spots] of [[-0.8, -0.8, [-0.4, -0.13, 0.13, 0.4]], [-1.04, -0.9, [-0.44, -0.22, 0, 0.22, 0.44]], [-1.28, -0.96, [-0.28, 0, 0.28]], [-1.48, -0.98, [-0.08, 0.14]]]) {
      for (const x of spots) put('head', { kind: 'sphere', c: at(x + own.askew * 0.08, y + Math.abs(x) * 0.25, z + (Math.abs(x) > 0.4 ? 0.06 : 0)), r: R * 0.2 }, { hex: FAKE_BEARD });
    }
    // Dark elastic over each cheek, from the ear to the beard
    for (const sign of SIDES) {
      const [ear, chin] = [[sign * 0.95, -0.2, 0.28], [sign * 0.42, -0.8, -0.74]];
      const spot = (share) => {
        const point = ear.map((value, axis) => value + (chin[axis] - value) * share);
        const size = share === 1 ? 1 : 1.03 / Math.hypot(...point);
        return at(...point.map((value) => value * size));
      };
      for (let step = 0; step < 5; step++) put('head', { kind: 'capsule', a: spot(step / 5), b: spot((step + 1) / 5), r: R * 0.05 }, { hex: STRAP });
    }
    mouth('frown', MOUTH, -0.24, 0.2);
    put('head', { kind: 'sphere', c: at(0, -1.02, -0.04), r: R * 0.14 }, { hex: ROSY, gloss: true });
    if (own.prop === 'shades') {
      for (const sign of SIDES) {
        put('head', { kind: 'sphere', c: at(sign * 0.36, -0.93, 0.18), r: R * 0.29, squash: [1, 0.35, 0.8] }, { hex: COAL, gloss: true });
        put('head', { kind: 'capsule', a: at(sign * 0.62, -0.84, 0.26), b: at(sign * 1.02, -0.1, 0.24), r: R * 0.04 }, { hex: COAL });
      }
      put('head', { kind: 'capsule', a: at(-0.14, -1.02, 0.24), b: at(0.14, -1.02, 0.24), r: R * 0.045 }, { hex: COAL });
    } else {
      // Half shut, tired eyes
      eyes(COAL, 0.14, 0.09);
      for (const sign of SIDES) put('head', { kind: 'capsule', a: at(sign * 0.18, -0.98, 0.26), b: at(sign * 0.5, -0.87, 0.22), r: R * 0.055 }, { hex: 0x8a7a66 });
    }
    // The jacket hangs open on a striped pillow, its corners out
    const belly = [0, -body.radiusAt(waist[2]) * 0.72, waist[2] * 0.86];
    const wide = body.waistR * 0.74;
    put('torso', { kind: 'sphere', c: belly, r: wide, squash: [1, 0.86, 1.15] }, { hex: PILLOW });
    for (const sign of SIDES) for (const up of SIDES) put('torso', { kind: 'cone', a: add(belly, [sign * wide * 0.45, -wide * 0.35, up * wide * 0.6]), b: add(belly, [sign * wide * 0.92, -wide * 0.66, up * wide * 1.0]), r1: wide * 0.36, r2: wide * 0.1 }, { hex: PILLOW });
    for (const x of [-0.5, 0, 0.5]) {
      const line = (z) => add(belly, [x * wide, -wide * 0.86 * Math.sqrt(Math.max(0, 1 - x * x - (z / 1.15) ** 2)) - 0.004, z * wide]);
      for (const z of [-0.7, -0.35, 0, 0.35]) put('torso', { kind: 'capsule', a: line(z), b: line(z + 0.35), r: 0.011 }, { hex: TICKING });
    }
    // Lapels and hem in the beard's cheap fluff
    for (const sign of SIDES) {
      const edge = (z) => front(z, 0.02, sign * Math.min(body.radiusAt(z) * 0.72, wide * 1.02));
      const stops = [neck[2] * 0.92, waist[2] * 1.25, waist[2] * 0.75, 0.13];
      for (let step = 0; step < 3; step++) put('torso', { kind: 'capsule', a: edge(stops[step]), b: edge(stops[step + 1]), r: 0.042 }, { hex: FAKE_BEARD });
    }
    put('hips', { kind: 'ring', c: [0, 0, 0.1], r: body.baseR, tube: 0.045, axis: UP }, { hex: FAKE_BEARD });
    cuffs(FAKE_BEARD, 0.05);
    // A name tag on his chest: a red top and a scribble
    const tag = front(neck[2] * 0.66, 0.075, -own.askew * body.radiusAt(neck[2] * 0.66) * 0.82);
    put('torso', { kind: 'box', c: tag, size: [0.19, 0.06, 0.14] }, { hex: 0xfdfdfb });
    put('torso', { kind: 'box', c: add(tag, [0, -0.004, 0.047]), size: [0.192, 0.06, 0.048] }, { hex: 0x2f62b8, ...ACCENT });
    put('torso', { kind: 'box', c: add(tag, [0, -0.004, -0.024]), size: [0.12, 0.06, 0.02] }, { hex: COAL });
    // A large paper cup of coffee with a sleeve and a lid
    if (own.prop === 'coffee') {
      const foot = add(held, [0, -0.075, -0.08]);
      const cup = (from, to, r1, r2, hex) => put(holdName, { kind: 'cone', a: add(foot, [0, 0, from]), b: add(foot, [0, 0, to]), r1, r2 }, { hex });
      cup(0, 0.27, 0.072, 0.096, 0xfdfdfb);
      cup(0.07, 0.19, 0.083, 0.094, SACK);
      cup(0.27, 0.3, 0.106, 0.106, COAL);
      cup(0.3, 0.33, 0.088, 0.08, COAL);
    }
    // The eggnog, raised
    if (own.prop === 'eggnog') {
      const foot = add(held, [0, -0.05, -0.1]);
      const glass = (from, to, r1, r2, hex) => put(holdName, { kind: 'cone', a: add(foot, [0, 0, from]), b: add(foot, [0, 0, to]), r1, r2 }, { hex, gloss: true });
      glass(0, 0.24, 0.075, 0.075, NOG);
      glass(0.06, 0.17, 0.08, 0.08, own.label);
      glass(0.24, 0.33, 0.073, 0.032, NOG);
      glass(0.33, 0.4, 0.038, 0.038, RED);
    }
    // Bright sneakers with white soles and toes
    for (const sign of SIDES) {
      const x = sign * body.baseR * 0.5;
      const y = -body.baseR * 0.85;
      put('hips', { kind: 'sphere', c: [x, y, 0.08], r: 0.145, squash: [0.88, 1.4, 0.6] }, { hex: own.shoes });
      put('hips', { kind: 'sphere', c: [x, y, 0.03], r: 0.15, squash: [0.92, 1.42, 0.24] }, { hex: WHITE });
      put('hips', { kind: 'sphere', c: [x, y - 0.13, 0.065], r: 0.08, squash: [1.1, 1, 0.65] }, { hex: WHITE });
      for (const lace of [0, 0.045]) put('hips', { kind: 'capsule', a: [x - 0.05, y - 0.03 + lace, 0.158], b: [x + 0.05, y - 0.03 + lace, 0.158], r: 0.012 }, { hex: WHITE });
    }
  }

  if (festive === 'reveller') {
    const [cloth, ink] = own.suit;
    mouth('smile', MOUTH, -0.34, 0.3);
    cheeks(-0.3);
    // Star glasses: one see-through star a lens in a round rim, a bridge and two arms; no eyes behind them
    const [lensHex, rimHex] = STAR_LENSES[(params.tier && params.tier.rarity) || DEFAULT_RESIDENT_RARITY];
    const rim = { hex: rimHex, gloss: true, ...ACCENT };
    for (const sign of SIDES) {
      const plate = { kind: 'star', c: at(...STAR_LENS.at.map((value, axis) => (axis === 0 ? sign * value : value))), r: R * STAR_LENS.r, inner: R * STAR_LENS.inner, depth: R * 0.02, bulge: R * 0.07, axis: [sign * STAR_LENS.axis[0], ...STAR_LENS.axis.slice(1)] };
      put('head', plate, { hex: lensHex, glass: true });
      const corners = starCorners(plate);
      corners.forEach((corner, step) => put('head', { kind: 'capsule', a: corner, b: corners[(step + 1) % corners.length], r: R * 0.04 }, rim));
      // The arm runs from the outer point over the ear
      const hinge = corners.reduce((most, corner) => (sign * corner[0] > sign * most[0] ? corner : most));
      put('head', { kind: 'capsule', a: hinge, b: at(sign * 1.07, -0.25, 0.24), r: R * 0.042 }, rim);
      put('head', { kind: 'capsule', a: at(sign * 1.07, -0.25, 0.24), b: at(sign * 1.03, 0.16, 0.18), r: R * 0.042 }, rim);
      put('head', { kind: 'capsule', a: at(0, -1.1, 0.23), b: at(sign * 0.17, -1.08, 0.15), r: R * 0.05 }, rim);
    }
    // HNY over 2027, each stroke following the chest
    const [tall, gap, pen] = [0.088, 0.034, 0.0095];
    SHIRT_LINES.forEach((word, line) => {
      const wide = word.length === 3 ? 0.062 : 0.05;
      const step = wide + 0.024;
      const low = neck[2] - 0.05 - tall - line * (tall + gap);
      [...word].forEach((letter, index) => {
        const left = (index - (word.length - 1) / 2) * step - wide / 2;
        for (const [[ax, az], [bx, bz]] of STROKES[letter]) {
          const spot = (share) => front(low + (az + (bz - az) * share) * tall, 0.003, left + (ax + (bx - ax) * share) * wide);
          for (const from of [0, 0.5]) put('torso', { kind: 'capsule', a: spot(from), b: spot(from + 0.5), r: pen }, { hex: ink });
        }
      });
    });
    put('torso', { kind: 'ring', c: add(neck, [0, 0, 0.005]), r: body.topR * 0.72, tube: 0.022, axis: UP }, { hex: cloth });
    // A lit sparkler: wire, burnt end, hot tip and short rays; the moving sparks are added in 3D views
    const sparkler = (bone, sign) => {
      const hand = joints[bone];
      const foot = add(hand, [0, -0.04, -0.07]);
      const lean = (reach) => add(foot, [sign * reach * 0.34, -reach * 0.1, reach]);
      const tip = lean(0.44);
      put(bone, { kind: 'capsule', a: foot, b: lean(0.3), r: 0.008 }, { hex: WIRE });
      put(bone, { kind: 'capsule', a: lean(0.3), b: tip, r: 0.013 }, { hex: ASH });
      put(bone, { kind: 'sphere', c: tip, r: 0.03 }, { hex: SPARK_HOT, glow: true, spark: true });
      for (let ray = 0; ray < 11; ray++) {
        const [turn, rise] = [ray * 2.4, Math.sin(ray * 1.7) * 1.1];
        const reach = 0.085 + (ray % 3) * 0.03;
        const dir = [Math.cos(turn) * Math.cos(rise), Math.sin(turn) * Math.cos(rise), Math.sin(rise)];
        put(bone, { kind: 'cone', a: tip, b: add(tip, dir.map((value) => value * reach)), r1: 0.009, r2: 0.002 }, { hex: SPARK_GOLD, glow: true });
      }
    };
    sparkler(holdName, side);
    const otherName = side > 0 ? 'handL' : 'handR';
    if (own.other === 'sparkler') sparkler(otherName, -side);
    else {
      const stick = (reach) => add(joints[otherName], [-side * reach * 0.2, -0.045, reach]);
      const [paper, band] = own.rocket;
      put(otherName, { kind: 'capsule', a: stick(-0.22), b: stick(0.2), r: 0.012 }, { hex: TWIG });
      put(otherName, { kind: 'cone', a: stick(0.1), b: stick(0.34), r1: 0.05, r2: 0.05 }, { hex: paper });
      for (const from of [0.13, 0.28]) put(otherName, { kind: 'cone', a: stick(from), b: stick(from + 0.03), r1: 0.054, r2: 0.054 }, { hex: band });
      put(otherName, { kind: 'cone', a: stick(0.34), b: stick(0.47), r1: 0.066, r2: 0.004 }, { hex: band });
      put(otherName, { kind: 'capsule', a: stick(0.1), b: add(stick(0.05), [0.02, -0.02, 0]), r: 0.007 }, { hex: COAL });
    }
  }

  if (festive === 'humbug') {
    // Our own green grump: round head, heavy brows, yellow eyes, a proper scowl, a tidy pear body
    for (const sign of SIDES) {
      put('head', { kind: 'sphere', c: at(sign * 0.35, -0.86, 0.14), r: R * 0.23, squash: [1, 0.6, 0.95] }, { hex: HUMBUG_EYE, gloss: true });
      put('head', { kind: 'sphere', c: at(sign * 0.29, -1.0, 0.11), r: R * 0.075 }, { hex: COAL, gloss: true });
      put('head', { kind: 'cone', a: at(sign * 0.08, -1.05, 0.24), b: at(sign * 0.68, -0.82, 0.56), r1: R * 0.115, r2: R * 0.07 }, { hex: HUMBUG_DARK });
      put('hips', { kind: 'sphere', c: [sign * body.baseR * 0.52, -body.baseR * 0.62, 0.07], r: 0.15, squash: [0.85, 1.35, 0.5] }, { hex: HUMBUG_DARK });
    }
    put('head', { kind: 'sphere', c: at(0, -1.02, -0.08), r: R * 0.12, squash: [1.3, 0.9, 0.9] }, { hex: HUMBUG_DARK, gloss: true });
    mouth('frown', COAL, -0.36, 0.42);
    // Three combed tufts
    for (const [x, tall] of [[-0.24, 1.3], [0, 1.5], [0.24, 1.3]]) put('head', { kind: 'cone', a: at(x * 0.6, 0, 0.88), b: at(x * 1.5, 0.12, tall), r1: R * 0.14, r2: 0.01 }, { hex: HUMBUG_DARK });
    put('hips', { kind: 'sphere', c: [0, -body.baseR * 0.32, waist[2] * 0.95], r: body.baseR * 0.74, squash: [0.92, 0.95, 1.35] }, { hex: HUMBUG_BELLY });
    mitts(HUMBUG_DARK);
    // A bauble he is only looking after
    put(holdName, { kind: 'capsule', a: held, b: add(held, [0, -0.05, -0.12]), r: 0.008 }, { hex: COAL });
    put(holdName, { kind: 'cone', a: add(held, [0, -0.05, -0.15]), b: add(held, [0, -0.05, -0.11]), r1: 0.03, r2: 0.03 }, { hex: GOLD, gloss: true, ...ACCENT });
    put(holdName, { kind: 'sphere', c: add(held, [0, -0.05, -0.23]), r: 0.09 }, { hex: RED, gloss: true });
  }
  return parts;
}
