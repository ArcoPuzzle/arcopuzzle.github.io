// Frost Line resident looks (Run E1): each festive category's design over the seeded peg figure, in metres
const WHITE = 0xf4f6f8; // snow and fur trim
const COAL = 0x2a2a2c; // coal buttons, belts, boots
const CARROT = 0xe0782a; // snowman nose
const TWIG = 0x6b4a2e; // stick arms
const COOKIE = 0xb8743a; // gingerbread
const ICING = 0xfbf7ef; // icing lines
const SANTA_RED = 0xc23a2e; // Santa and Mall Santa coats
const ELF_GREEN = 0x3f8f5a; // elf tunic
const GOLD = 0xd9a400; // buckles, bells, epaulettes
const HUMBUG_GREEN = 0x7fae3e; // a fuzzy green cartoon fellow, our own design
const HUMBUG_EYE = 0xe8d54a; // his mismatched yellow eyes
const ICE_BLUE = 0x9cc8e6; // skate blades
const CAROL_GREEN = 0x2e5a46; // caroler coats

// Base params each category sets over the seeded look
export const FESTIVE_LOOKS = {
  snowman: { profile: 'base', build: 'stout', width: 1.15, headSize: 1, accent: WHITE, bottom: WHITE, item: 0xc8553d, feature: 'none', accessory: 'none', pattern: null, skin: WHITE },
  gingerbread: { profile: 'straight', build: 'medium', headSize: 1.08, accent: COOKIE, bottom: COOKIE, item: 0xc8553d, feature: 'none', accessory: 'none', pattern: null, skin: COOKIE },
  caroler: { profile: 'base', build: 'medium', accent: CAROL_GREEN, bottom: 0x3b4250, item: 0xc8553d, feature: 'none', accessory: 'none', pattern: null, hold: 'front' },
  skater: { profile: 'shoulders', build: 'slim', accent: 0x2a7ab0, bottom: 0x2f3a4a, item: 0xd9a400, feature: 'beanie', accessory: 'scarf', pattern: null },
  mallsanta: { profile: 'base', build: 'stout', width: 1.12, accent: SANTA_RED, bottom: SANTA_RED, item: WHITE, feature: 'none', accessory: 'coffee', pattern: null },
  elf: { height: 1.5, profile: 'shoulders', build: 'slim', accent: ELF_GREEN, bottom: SANTA_RED, item: GOLD, feature: 'none', accessory: 'none', pattern: { kind: 'stripes', on: 'bottom', color: WHITE } },
  nutcracker: { height: 1.85, profile: 'straight', build: 'medium', headSize: 0.95, headShape: [0.92, 0.92, 1.12], accent: SANTA_RED, bottom: COAL, item: GOLD, feature: 'none', accessory: 'none', pattern: null },
  humbug: { height: 1.7, profile: 'base', build: 'slim', headSize: 1.15, headShape: [1.18, 1, 0.86], accent: HUMBUG_GREEN, bottom: HUMBUG_GREEN, item: HUMBUG_EYE, feature: 'none', accessory: 'none', pattern: null, skin: HUMBUG_GREEN },
  santa: { height: 1.75, profile: 'base', build: 'stout', width: 1.2, accent: SANTA_RED, bottom: SANTA_RED, item: WHITE, feature: 'glasses', accessory: 'none', pattern: null },
};

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// A pointed hat with a pompom, for Santas and elves
function pointedHat(put, head, R, colour, tipColour, lean) {
  const brim = add(head, [0, 0, R * 0.55]);
  put('head', { kind: 'ring', c: brim, r: R * 0.92, tube: R * 0.16, axis: [0, 0, 1] }, { hex: WHITE });
  put('head', { kind: 'cone', a: brim, b: add(brim, [lean, 0, R * 1.5]), r1: R * 0.9, r2: R * 0.08 }, { hex: colour });
  put('head', { kind: 'sphere', c: add(brim, [lean, 0, R * 1.55]), r: R * 0.18 }, { hex: tipColour });
}

// A white beard over the lower face
function beard(put, head, R, size) {
  put('head', { kind: 'sphere', c: add(head, [0, -R * 0.62, -R * 0.42]), r: R * size, squash: [1, 0.6, 1.1] }, { hex: WHITE });
}

// Parts each category adds; body: {topR, waistR, baseR, radiusAt(z)}
export function festiveParts(params, joints, body) {
  const festive = params.festive;
  const parts = [];
  if (!festive) return parts;
  const R = joints.headR;
  const head = joints.head;
  const neck = joints.neck;
  const put = (bone, part, extra = {}) => parts.push({ ...part, bone, role: 'festive', ...extra });
  const front = (z, lift = 0.01) => [0, -body.radiusAt(z) - lift, z];
  if (festive === 'snowman') {
    for (const share of [0.3, 0.55, 0.8]) put('torso', { kind: 'sphere', c: front(neck[2] * share), r: 0.035 }, { hex: COAL });
    put('head', { kind: 'cone', a: add(head, [0, -R * 0.92, 0]), b: add(head, [0, -R * 1.7, -R * 0.05]), r1: R * 0.16, r2: 0.005 }, { hex: CARROT });
    for (const sign of [-1, 1]) put('head', { kind: 'sphere', c: add(head, [sign * R * 0.32, -R * 0.88, R * 0.25]), r: R * 0.08 }, { hex: COAL });
    for (const sign of [-1, 1]) put('torso', { kind: 'capsule', a: [sign * body.topR * 0.9, 0, neck[2] * 0.75], b: [sign * (body.topR + 0.42), 0.02, neck[2] * 0.95], r: 0.018 }, { hex: TWIG });
    put('torso', { kind: 'ring', c: add(neck, [0, 0, 0.01]), r: body.topR * 0.72, tube: 0.05, axis: [0, 0, 1] }, { color: 'item' });
    put('head', { kind: 'cone', a: add(head, [0, 0, R * 0.7]), b: add(head, [0, 0, R * 1.55]), r1: R * 0.6, r2: R * 0.62 }, { hex: COAL, gloss: true });
    put('head', { kind: 'cone', a: add(head, [0, 0, R * 0.68]), b: add(head, [0, 0, R * 0.76]), r1: R * 1.0, r2: R * 1.0 }, { hex: COAL });
  }
  if (festive === 'gingerbread') {
    for (const share of [0.35, 0.65]) put('torso', { kind: 'sphere', c: front(neck[2] * share), r: 0.045 }, { hex: share < 0.5 ? 0x3f8f5a : 0xc8553d, gloss: true });
    put('torso', { kind: 'ring', c: [0, 0, 0.12], r: body.baseR * 1.02, tube: 0.02, axis: [0, 0, 1] }, { hex: ICING });
    for (const name of ['handL', 'handR']) put(name, { kind: 'ring', c: joints[name], r: R * 0.24, tube: 0.012, axis: [1, 0, 0] }, { hex: ICING });
    put('head', { kind: 'ring', c: add(head, [0, -R * 0.9, -R * 0.15]), r: R * 0.32, tube: 0.014, axis: [0, 1, 0.2], start: Math.PI * 1.15, arc: Math.PI * 0.7 }, { hex: ICING });
    for (const sign of [-1, 1]) put('head', { kind: 'sphere', c: add(head, [sign * R * 0.3, -R * 0.9, R * 0.2]), r: R * 0.08 }, { hex: ICING });
  }
  if (festive === 'caroler') {
    const book = [0, joints.handL[1] - 0.04, joints.handL[2] + 0.08];
    put('torso', { kind: 'box', c: book, size: [0.32, 0.04, 0.24] }, { hex: 0x7a2a2a });
    put('torso', { kind: 'box', c: add(book, [0, -0.025, 0]), size: [0.28, 0.01, 0.2] }, { color: 'paper' });
    put('torso', { kind: 'ring', c: add(neck, [0, 0, 0.01]), r: body.topR * 0.72, tube: 0.05, axis: [0, 0, 1] }, { color: 'item' });
    put('head', { kind: 'cone', a: add(head, [0, 0, R * 0.72]), b: add(head, [0, 0, R * 1.5]), r1: R * 0.62, r2: R * 0.66 }, { hex: COAL });
    put('head', { kind: 'cone', a: add(head, [0, 0, R * 0.7]), b: add(head, [0, 0, R * 0.78]), r1: R * 1.05, r2: R * 1.05 }, { hex: COAL });
  }
  if (festive === 'skater') {
    for (const sign of [-1, 1]) {
      put('hips', { kind: 'box', c: [sign * body.baseR * 0.5, -0.04, 0.05], size: [0.12, 0.3, 0.1] }, { hex: WHITE });
      put('hips', { kind: 'box', c: [sign * body.baseR * 0.5, -0.04, -0.02], size: [0.02, 0.36, 0.04] }, { hex: ICE_BLUE, gloss: true });
    }
  }
  if (festive === 'mallsanta' || festive === 'santa') {
    pointedHat(put, head, R, SANTA_RED, WHITE, festive === 'mallsanta' ? R * 0.5 : R * 0.25);
    beard(put, head, R, festive === 'santa' ? 0.75 : 0.55);
    put('torso', { kind: 'ring', c: joints.waist, r: body.waistR * 1.03, tube: 0.045, axis: [0, 0, 1] }, { hex: COAL, gloss: true });
    put('torso', { kind: 'box', c: front(joints.waist[2], 0.04), size: [0.14, 0.03, 0.12] }, { hex: GOLD, gloss: true });
    put('hips', { kind: 'ring', c: [0, 0, 0.08], r: body.baseR * 1.02, tube: 0.05, axis: [0, 0, 1] }, { hex: WHITE });
    for (const name of ['handL', 'handR']) put(name, { kind: 'ring', c: add(joints[name], [0, 0, 0.06]), r: 0.07, tube: 0.03, axis: [0, 0, 1] }, { hex: WHITE });
    // Mall Santa is off duty: his hat sags and his beard hangs crooked
    if (festive === 'mallsanta') put('head', { kind: 'capsule', a: add(head, [R * 0.6, -R * 0.2, R * 0.1]), b: add(head, [R * 0.75, -R * 0.4, -R * 0.4]), r: 0.012 }, { hex: COAL });
  }
  if (festive === 'elf') {
    pointedHat(put, head, R, ELF_GREEN, GOLD, -R * 0.6);
    for (const sign of [-1, 1]) put('head', { kind: 'cone', a: add(head, [sign * R * 0.9, 0, 0]), b: add(head, [sign * R * 1.45, 0.02, R * 0.35]), r1: R * 0.22, r2: 0.01 }, { color: 'skin', gloss: true });
    put('torso', { kind: 'ring', c: joints.waist, r: body.waistR * 1.03, tube: 0.03, axis: [0, 0, 1] }, { hex: COAL });
  }
  if (festive === 'nutcracker') {
    put('head', { kind: 'cone', a: add(head, [0, 0, R * 0.5]), b: add(head, [0, 0, R * 2.2]), r1: R * 0.85, r2: R * 0.85 }, { hex: COAL, gloss: true });
    put('head', { kind: 'ring', c: add(head, [0, 0, R * 1.1]), r: R * 0.87, tube: R * 0.08, axis: [0, 0, 1] }, { hex: GOLD, gloss: true });
    put('head', { kind: 'box', c: add(head, [0, -R * 0.55, -R * 0.55]), size: [R * 1.1, R * 0.7, R * 0.6] }, { hex: WHITE });
    put('head', { kind: 'box', c: add(head, [0, -R * 0.95, -R * 0.15]), size: [R * 0.7, R * 0.1, R * 0.08] }, { hex: COAL });
    for (const sign of [-1, 1]) put('torso', { kind: 'cone', a: add(neck, [sign * body.topR * 0.85, 0, -0.06]), b: add(neck, [sign * body.topR * 1.25, 0, -0.04]), r1: 0.09, r2: 0.05 }, { hex: GOLD, gloss: true });
    for (const share of [0.35, 0.6, 0.85]) put('torso', { kind: 'sphere', c: front(neck[2] * share), r: 0.03 }, { hex: GOLD, gloss: true });
  }
  if (festive === 'humbug') {
    // A silly cartoon grump of our own: lopsided eyes, a wide crooked grin, tufts, big floppy feet
    put('head', { kind: 'sphere', c: add(head, [-R * 0.38, -R * 0.82, R * 0.28]), r: R * 0.22 }, { hex: HUMBUG_EYE, gloss: true });
    put('head', { kind: 'sphere', c: add(head, [R * 0.34, -R * 0.84, R * 0.18]), r: R * 0.16 }, { hex: HUMBUG_EYE, gloss: true });
    for (const [x, z] of [[-0.38, 0.32], [0.34, 0.22]]) put('head', { kind: 'sphere', c: add(head, [x * R, -R * 1.0, z * R]), r: R * 0.07 }, { hex: COAL });
    put('head', { kind: 'ring', c: add(head, [R * 0.05, -R * 0.72, -R * 0.28]), r: R * 0.55, tube: R * 0.07, axis: [0.1, 0.9, 0.35], start: Math.PI * 1.1, arc: Math.PI * 0.85 }, { hex: COAL });
    for (const [x, y] of [[-0.3, 0.1], [0.1, -0.1], [0.4, 0.15]]) put('head', { kind: 'cone', a: add(head, [x * R, y * R, R * 0.7]), b: add(head, [x * R * 1.6, y * R, R * 1.45]), r1: R * 0.18, r2: 0.005 }, { hex: HUMBUG_GREEN });
    for (const sign of [-1, 1]) put('hips', { kind: 'sphere', c: [sign * body.baseR * 0.55, -0.16, 0.05], r: 0.12, squash: [0.8, 1.6, 0.5] }, { hex: HUMBUG_GREEN });
  }
  return parts;
}
