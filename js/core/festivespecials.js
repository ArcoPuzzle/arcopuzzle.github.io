import { box, cyl, prismX, prismY, pyramid } from './kit.js';
import { CURB_MM, SINK_MM, ROUND, BULBS, inner, ngon, strut, face, deco, snowCap, gable, cane, candyPost, star, starPoints, tree, present, gumdrop, peppermint, peppermintRoof, wreath, pane, door, wallLights, sagLights, ball, toy, TOY_KINDS, guard, deerHead } from './festiveparts.js';

// Looks of the Frost Line special modules: solid bodies inside the footprint; small colour details drawn only

// A round clock on a wall
function clock(kit, wall, a, z, radius) {
  const ticks = Array.from({ length: 4 }, (unused, step) => [Math.cos((step / 4) * Math.PI * 2), Math.sin((step / 4) * Math.PI * 2)]);
  deco(kit, [
    ['gold', wall.poly(ngon(a, z, radius, 20), 0.4)],
    ['trim', wall.poly(ngon(a, z, radius * 0.82, 20), 0.6)],
    ...ticks.map(([cos, sin]) => ['darkStub', wall.poly(ngon(a + cos * radius * 0.66, z + sin * radius * 0.66, radius * 0.08, 6), 0.75)]),
    ['darkStub', wall.box(a - radius * 0.06, a + radius * 0.06, z, z + radius * 0.6, 0.85)],
    ['festiveRed', wall.box(a, a + radius * 0.42, z - radius * 0.06, z + radius * 0.06, 0.85)],
  ]);
}

// Letter blocks along a wall, a toy shop's sign
function blockSign(kit, wall, a, z, size, count) {
  for (let step = 0; step < count; step++) {
    const at = a + (step - (count - 1) / 2) * size * 1.12;
    const lift = step % 2 ? size * 0.16 : 0;
    deco(kit, [
      [BULBS[step % BULBS.length], wall.box(at - size / 2, at + size / 2, z + lift, z + size + lift, 0.9)],
      ['trim', wall.box(at - size * 0.36, at + size * 0.36, z + size * 0.14 + lift, z + size * 0.86 + lift, 1.05)],
      [BULBS[step % BULBS.length], step % 3 === 0 ? wall.poly(ngon(at, z + size / 2 + lift, size * 0.2, 10), 1.2) : step % 3 === 1 ? wall.poly([[at - size * 0.22, z + size * 0.28 + lift], [at + size * 0.22, z + size * 0.28 + lift], [at, z + size * 0.74 + lift]], 1.2) : wall.poly(starPoints(at, z + size / 2 + lift, size * 0.28), 1.2)],
    ]);
  }
}

// A sleigh with runners and a load of presents
function sleigh(kit, x, y, z) {
  for (const dy of [0.5, 4.3]) {
    kit.add('steel', box(x - 1, y + dy - 0.3, z - SINK_MM, x + 9.4, y + dy + 0.3, z + 0.5));
    kit.add('steel', box(x + 1, y + dy - 0.3, z, x + 1.8, y + dy + 0.3, z + 2));
    kit.add('steel', box(x + 6.6, y + dy - 0.3, z, x + 7.4, y + dy + 0.3, z + 2));
  }
  kit.add('candyRed', prismY([[x - 0.4, z + 1.6], [x + 8, z + 1.6], [x + 9.8, z + 4.6], [x + 9.2, z + 5.4], [x + 7.2, z + 3.6], [x + 2.6, z + 3.8], [x + 0.6, z + 7], [x - 1, z + 7]], y, y + 4.8));
  deco(kit, [['gold', box(x - 1.1, y - 0.15, z + 6.7, x + 0.8, y + 4.95, z + 7.2)], ['gold', prismY([[x + 0.2, z + 2.2], [x + 7.4, z + 2.2], [x + 7.8, z + 2.8], [x + 0.2, z + 2.8]], y - 0.2, y + 5)]]);
  present(kit, x + 2.8, y + 1.5, z + 3.6, 2.4, 2.4, 2);
  present(kit, x + 5.4, y + 1.6, z + 3.4, 2.2, 1.8, 1);
  present(kit, x + 4.2, y + 3.5, z + 3.5, 2.2, 3, 3);
}

const MANSION_MM = { wall: 14, floor: 7.4, wing: 13.4, deep: 9, tower: 4.2, drum: 17.4, ridge: 19.6, gate: 21.2 }; // mansion: eaves, upper floor, wing width, porch depth, tower radius and top, main ridge, porch gable

export const SPECIAL_RECIPES = {
  // Tinker & Tock Toys: a deep window full of toys under a striped awning, a great clock and letter blocks above
  toystore(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const mid = (x0 + x1) / 2;
    const wall = kit.H * 0.72;
    const front = face('S', y0);
    kit.add('concrete', box(x0, y0, 0, x1, y1, wall));
    kit.add('concrete', box(mid - 7, y0, wall - SINK_MM, mid + 7, y1, kit.H - 1));
    kit.cut(box(x0 + 3, y0 - 1, CURB_MM + 1.6, mid - 3.6, y0 + 6, 10.6));
    kit.cut(box(mid + 3.6, y0 - 1, CURB_MM + 1.6, x1 - 3, y0 + 6, 10.6));
    const first = kit.variant.seed % TOY_KINDS.length;
    [[x0 + 3, mid - 3.6], [mid + 3.6, x1 - 3]].forEach(([from, to], shop) => {
      deco(kit, [['glow', box(from, y0 + 5.7, CURB_MM + 1.6, to, y0 + 6.1, 10.6)]]);
      deco(kit, [['woodStub', box(from, y0 + 3.6, CURB_MM + 1.5, to, y0 + 6, CURB_MM + 3)]]);
      for (let step = 0; step < 4; step++) toy(kit, TOY_KINDS[(step + shop * 4 + first) % TOY_KINDS.length], from + 2 + step * 3.7, y0 + (step % 2 ? 4.4 : 2), CURB_MM + (step % 2 ? 3 : 1.6), 1.35);
      for (const a of [from, to]) deco(kit, [['trim', front.box(a - 0.4, a + 0.4, CURB_MM + 1.2, 11, 0.35)]]);
      deco(kit, [['snowStub', front.box(from - 0.4, to + 0.4, CURB_MM + 0.6, CURB_MM + 1.6, 0.8)]]);
      // Striped awning over each window
      const stripes = 8;
      for (let stripe = 0; stripe < stripes; stripe++) {
        const [a, b] = [from - 0.8 + ((to - from + 1.6) / stripes) * stripe, from - 0.8 + ((to - from + 1.6) / stripes) * (stripe + 1)];
        deco(kit, [[stripe % 2 ? 'trim' : shop ? 'leafGreen' : 'festiveRed', prismX([[y0 + 0.2, 13], [y0 - 3.4, 11], [y0 - 3.4, 10.2], [y0 + 0.2, 11.8]], a, b)]]);
      }
    });
    door(kit, front, mid, 0, 5, 9.8, 'candyBlue');
    for (const dir of [-1, 1]) candyPost(kit, mid + dir * 5.4, y0 - 0.2, 0, 14, 0.95);
    // The sign: letter blocks over a red band
    deco(kit, [['festiveRed', front.box(x0 + 0.4, x1 - 0.4, 13.6, 17.4, 0.4)]]);
    blockSign(kit, front, mid - 14, 13.9, 2.9, 4);
    blockSign(kit, front, mid + 14, 13.9, 2.9, 4);
    clock(kit, front, mid, 19.2, 4.2);
    clock(kit, face('N', y1), mid, 19.4, 3.6);
    // Bulbs round the parapet, snow on every step
    wallLights(kit, front, mid - 7, mid + 7, 23.2, 2.2);
    for (const [from, to] of [[x0 + 0.4, mid - 7.2], [mid + 7.2, x1 - 0.4]]) {
      snowCap(kit, from, y0, to, y1, wall);
      wallLights(kit, face('N', y1), from, to, 16.4);
    }
    snowCap(kit, mid - 7, y0, mid + 7, y1, kit.H - 1, 0.15);
    for (const [side, plane] of [['W', x0], ['E', x1]]) {
      const end = face(side, plane);
      pane(kit, end, (y0 + y1) / 2, 4.4, 7, 6, { arch: true });
      blockSign(kit, end, (y0 + y1) / 2, 13, 3, 3);
    }
    for (const dx of [-15, 0, 15]) pane(kit, face('N', y1), mid + dx, 4.4, 5, 6);
    // Two giant toys on the low roofs
    toy(kit, 'teddy', x0 + 7, (y0 + y1) / 2, wall + 0.6, 2);
    toy(kit, 'blocks', x1 - 7, (y0 + y1) / 2, wall + 0.6, 2.4);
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
    const rings = 6;
    const top = kit.H - 0.5;
    const wide = (share) => Math.max(0.6, radius * Math.sqrt(Math.max(0, 1 - (Math.min(1, share) * 0.95) ** 2)));
    // Arched ribs and glazing bars over the scene, open between them
    const ribs = 8;
    for (let rib = 0; rib < ribs; rib++) {
      const angle = (rib / ribs) * Math.PI * 2 + Math.PI / 8;
      const spot = (share) => [midX + Math.cos(angle) * (wide(share) - 0.5), midY + Math.sin(angle) * (wide(share) - 0.5), base + 0.6 + (top - base - 1.4) * share];
      const steps = 8;
      for (let step = 0; step < steps; step++) kit.add('ice', strut(spot(step / steps), spot((step + 1.12) / steps), 0.62, 6));
    }
    for (const share of [0.34, 0.68]) {
      const bars = 16;
      const z = base + 0.6 + (top - base - 1.4) * share;
      const spot = (step) => [midX + Math.cos((step / bars) * Math.PI * 2 + Math.PI / 8) * (wide(share) - 0.5), midY + Math.sin((step / bars) * Math.PI * 2 + Math.PI / 8) * (wide(share) - 0.5), z];
      for (let step = 0; step < bars; step++) kit.add('ice', strut(spot(step), spot(step + 1.05), 0.42, 6));
    }
    kit.add('ice', cyl(midX, midY, top - 1.6, top, 3.4, 1.4, ROUND));
    // The scene inside
    tree(kit, midX, midY + 1, base + 1.3, base + 13.4, 4.1, { tiers: 4 });
    star(kit, midX, midY + 1, base + 13.6, 1.1);
    for (const [dx, dy, pick] of [[-3.8, -2.8, 0], [3.4, -3.4, 2]]) present(kit, midX + dx, midY + dy, base + 1.4, 1.9, 1.7, pick);
    wreath(kit, face('S', y0), midX, 2.7, 1.3);
  },

  // Candy cane grove: a raised concrete bed of snowy moss with striped canes, each hook closed onto its own shaft
  candycane(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const bed = 6;
    kit.add('concrete', box(x0, y0, 0, x1, y1, bed));
    kit.cut(box(x0 + 1.5, y0 + 1.5, bed - 1.5, x1 - 1.5, y1 - 1.5, bed + 1));
    kit.add('plant', box(x0 + 1.4, y0 + 1.4, bed - 1.5 - SINK_MM, x1 - 1.4, y1 - 1.4, bed - 1));
    const rows = [[6, 5, 19.4, 1], [13, 12.6, 24.4, -1], [18.4, 4.6, 12.6, 1], [23.4, 13, 17.2, 1], [31.4, 5.4, 23.2, -1], [35.2, 13.2, 14.8, 1], [40.4, 5.6, 20.8, -1], [5.4, 14, 13.4, 1]];
    for (const [dx, dy, tall, dir] of rows) {
      cane(kit, x0 + dx, y0 + dy, bed - 1.4, tall, 1.15, 2.3, 'x', dir);
      deco(kit, [['snowStub', cyl(x0 + dx, y0 + dy, bed - 1.1, bed - 0.1, 2.3, 1.4, 10)]]);
      if (dx < 34 && tall > 15) deco(kit, [['leafGreen', prismY([[x0 + dx, tall - 6.6], [x0 + dx + 1.9, tall - 5.7], [x0 + dx + 1.9, tall - 7.5]], y0 + dy - 1.5, y0 + dy - 1.05)], ['leafGreen', prismY([[x0 + dx, tall - 6.6], [x0 + dx - 1.9, tall - 5.7], [x0 + dx - 1.9, tall - 7.5]], y0 + dy - 1.5, y0 + dy - 1.05)], ['gold', box(x0 + dx - 0.45, y0 + dy - 1.6, tall - 7.05, x0 + dx + 0.45, y0 + dy - 0.9, tall - 6.15)]]);
    }
    [[9.6, 8.6, 1.5], [15.6, 8.4, 1.2], [21, 9.4, 1.6], [27.6, 9, 1.4], [28, 14.6, 1.3], [36.6, 8.6, 1.5], [41, 11.6, 1.3], [2.8, 9.6, 1.2], [18.6, 15.2, 1.2], [26, 3.4, 1.2], [11.6, 3.2, 1.3], [35.4, 3, 1.2]].forEach(([dx, dy, radius], index) => gumdrop(kit, x0 + dx, y0 + dy, bed - 1, radius, index));
    for (const [from, to, y] of [[x0 + 0.2, x1 - 0.2, y0], [x0 + 0.2, x1 - 0.2, y1 - 1.3]]) deco(kit, [['snowStub', box(from, y, bed - 0.1, to, y + 1.3, bed + 0.5)]]);
  },

  // The Humbug's Cave: a dim rock lair, a mouth heaped with borrowed presents and lights, a crooked chimney
  humbugcave(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midY = (y0 + y1) / 2;
    const ledge = 13.4;
    const foot = 8.8;
    const front = face('S', y0);
    kit.add('dark', box(x0, y0, 0, x1, y1, foot));
    // The hill steps in, its edges knocked off
    kit.add('dark', prismX([[y0, foot - SINK_MM], [y1, foot - SINK_MM], [y1 - 2.4, ledge], [y0 + 1, ledge]], x0 + 1.4, x1 - 2));
    kit.add('dark', prismY([[x0, foot - SINK_MM], [x1, foot - SINK_MM], [x1 - 4, ledge - 1], [x0 + 3, ledge - 0.6]], y0 + 0.6, y1 - 0.8));
    // Rough rock over the ledge
    for (const [dx, dy, wide, narrow, top, sides, turn] of [[13.6, 9.8, 10.4, 5.6, 20.4, 7, 10], [25, 11, 10, 4, 22, 5, 40], [36, 9.8, 9.6, 3.6, 18.4, 6, 25], [5.4, 13, 6.6, 2.8, 17.6, 5, 70], [39.4, 14, 5.6, 1.8, 20.4, 5, 5], [20, 5.4, 6, 2.2, 17.6, 6, 30], [30.6, 5.2, 5.6, 2, 16.4, 5, 50]]) {
      const reach = Math.min(wide, dx + 0.6, x1 - x0 - dx + 0.6, dy + 0.6, y1 - y0 - dy + 0.6);
      kit.add('dark', cyl(x0 + dx, y0 + dy, ledge - SINK_MM, top, reach, Math.min(narrow, reach * 0.7), sides, turn));
    }
    // Boulders at the foot
    const mouth = x0 + 14;
    kit.cut(prismY([[mouth - 9.4, 0.8], [mouth + 9.6, 0.8], [mouth + 9, 8], [mouth + 5, 12.4], [mouth - 1.4, 13.6], [mouth - 7.4, 10]], y0 - 1, y0 + 12.4), 'dark');
    kit.add('soot', box(mouth - 9.6, y0 + 12.1, 0.6, mouth + 9.6, y0 + 12.8, 13.8));
    for (const [a, wide, tall] of [[mouth - 9.6, 2, 5.6], [mouth + 9.8, 2.4, 6.8], [mouth + 13.6, 1.8, 3.4]]) deco(kit, [['stain', front.poly([[a - wide, 0], [a + wide, 0], [a + wide * 0.7, tall * 0.6], [a, tall], [a - wide * 0.8, tall * 0.5]], 0.9)]]);
    // Dim eyes at the back
    for (const [dx, size] of [[-5.4, 0.75], [-3.2, 0.6]]) deco(kit, [['candyYellow', prismY(ngon(mouth + dx, 8, size, 8), y0 + 11.6, y0 + 12.2)], ['darkStub', prismY(ngon(mouth + dx + 0.15, 8, size * 0.4, 6), y0 + 11.4, y0 + 11.7)]]);
    // The heap: borrowed presents, ornaments, a stolen tree and a tangle of lights
    kit.add('soot', cyl(mouth + 1.4, y0 + 7.4, 0.6, 3.2, 6.8, 3.6, 9));
    for (const [dx, dy, z, wide, tall, pick] of [[-2.6, 2.6, 0.8, 3.4, 3, 0], [2, 1.8, 0.8, 3, 2.6, 2], [6, 3, 0.8, 3.2, 3.6, 5], [0.2, 5.6, 2.6, 3.2, 2.8, 1], [4, 6.4, 2.8, 3, 3.2, 4], [1.8, 4.6, 3.6, 2.2, 2, 3], [2.4, 7.8, 4.6, 2.8, 2.6, 0]]) present(kit, mouth + dx, y0 + dy, z, wide, tall, pick);
    for (const [dx, dy, z, radius, group] of [[-5.2, 1.6, 1.6, 0.95, 'festiveRed'], [-6.4, 3.4, 1.7, 1, 'gold'], [4, 0.9, 1.6, 0.8, 'candyBlue'], [-0.4, 1, 1.5, 0.75, 'candyPink'], [7.4, 1.2, 1.5, 0.8, 'gold'], [-0.8, 4.4, 4.2, 0.8, 'festiveRed'], [5.4, 4.6, 4.8, 0.8, 'leafGreen']]) deco(kit, ball(group, mouth + dx, y0 + dy, z, radius));
    deco(kit, [['festiveGreen', strut([mouth - 7.4, y0 + 7.6, 1.4], [mouth - 5.8, y0 + 7.4, 6], 1.9, 8)], ['festiveGreen', strut([mouth - 6, y0 + 7.4, 5.4], [mouth - 5, y0 + 7.2, 8.6], 1.2, 8)], ['gold', strut([mouth - 5.1, y0 + 7.2, 8.4], [mouth - 4.8, y0 + 7.1, 9.4], 0.5, 5)]]);
    sagLights(kit, [mouth - 7.8, y0 + 0.8, 8.4], [mouth + 1.2, y0 + 0.9, 4.6], 1.8, 2.2);
    sagLights(kit, [mouth + 1.2, y0 + 0.9, 4.6], [mouth + 8.6, y0 + 0.8, 6.6], 2.4, 2.2);
    // Boarded window and a crooked sign with a cross
    const bx = x1 - 8.4;
    deco(kit, [['darkStub', front.box(bx - 2.8, bx + 2.8, 6, 10.4, 0.15)], ['lamp', front.box(bx - 0.9, bx + 0.6, 7.4, 8.4, 0.25)], ['woodStub', front.poly([[bx - 3.6, 6.4], [bx - 3.4, 7.6], [bx + 3.6, 9], [bx + 3.4, 7.8]], 0.6)], ['woodStub', front.poly([[bx - 3.4, 10], [bx - 3.2, 11], [bx + 3.4, 9.8], [bx + 3.2, 8.8]], 0.6)]]);
    const sx = x1 - 15.4;
    deco(kit, [['woodStub', front.poly([[sx - 0.5, 0], [sx + 0.5, 0], [sx + 0.9, 7], [sx - 0.1, 7]], 0.8)], ['woodStub', front.poly([[sx - 2.6, 4], [sx + 2.6, 3.2], [sx + 3, 6.6], [sx - 2.2, 7.4]], 1)], ['festiveRed', front.poly([[sx - 1.4, 4.5], [sx - 0.9, 4.1], [sx + 1.8, 6.2], [sx + 1.3, 6.6]], 1.2)], ['festiveRed', front.poly([[sx - 1.1, 6.5], [sx - 1.6, 6.1], [sx + 1.2, 3.9], [sx + 1.7, 4.3]], 1.2)]]);
    // Crooked chimney
    const [cx, cy] = [x0 + 32, y0 + 11];
    kit.add('rust', cyl(cx, cy, 12, 18, 2.1, 2.1, 10));
    kit.add('rust', strut([cx, cy, 17.4], [cx + 1.8, cy, 21], 1.9, 10));
    kit.add('rust', strut([cx + 1.8, cy, 20.4], [cx + 0.4, cy, 23.6], 1.7, 10));
    kit.add('steel', cyl(cx + 0.4, cy, 23, kit.H - 0.2, 2.6, 2.3, 10));
    // Dirty snow here and there, moss below
    for (const [dx, dy, z, radius] of [[13.6, 9.8, 20.2, 5.9], [36, 9.8, 18.2, 3.9], [5.4, 13, 17.4, 2.9], [25, 11, 21.8, 4.2], [39.4, 14, 20.2, 2]]) deco(kit, [['snowStub', cyl(x0 + dx, y0 + dy, z - 0.8, z + 0.8, radius, radius * 0.6, 7)]]);
    for (const [side, plane, spots] of [['E', x1, [[6, 3], [14, 7], [20, 2]]], ['W', x0, [[7, 7], [15, 3]]], ['N', y1, [[10, 4], [22, 8], [37, 3]]]]) for (const [a, z] of spots) deco(kit, [['stain', face(side, plane).poly(ngon(a, z, 2, 5, a), 0.7)]]);
    deco(kit, [['darkStub', face('N', y1).box(midY + 14, midY + 19, 5.4, 9.4, 0.2)], ['woodStub', face('N', y1).poly([[midY + 13.4, 5.6], [midY + 13.4, 6.6], [midY + 19.6, 9], [midY + 19.6, 8]], 0.6)]]);
  },

  // Ski lodge: a stone storey, a timber storey with a balcony, a great glazed A-frame, skis at the door, a stone chimney
  skilodge(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const mid = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const stone = 13;
    const eave = kit.H * 0.6;
    const front = face('S', y0);
    kit.add('concrete', box(x0, y0, 0, x1, y1, stone));
    kit.add('wood', box(x0, y0, stone - SINK_MM, x1, y1, eave));
    gable(kit, [x0, y0 - 0.9, x1, y1 + 0.9], eave - SINK_MM, 45, 'woodDark', { cover: 0.6 });
    // The A-frame across the front
    const [low, high, half] = [stone + 3, kit.H - 1.4, 12.5];
    kit.add('wood', prismY([[mid - half, low], [mid + half, low], [mid, high]], y0 - 0.6, midY + 2));
    for (const dir of [-1, 1]) {
      kit.add('woodDark', prismY([[mid + dir * (half + 1.6), low - 0.6], [mid + dir * (half - 0.6), low - 0.6], [mid, high - 2.2], [mid, high]], y0 - 1, midY + 2.6));
      kit.add('snow', prismY([[mid + dir * (half + 1.2), low + 2.6], [mid + dir * (half + 1.8), low + 1], [mid, high - 0.6], [mid, high + 1.2]], y0 - 0.9, midY + 2.8));
    }
    const glass = face('S', y0 - 0.6);
    const rise = (high - low) / half;
    deco(kit, [['glow', glass.poly([[mid - 9.4, low + 2], [mid + 9.4, low + 2], [mid, low + 2 + 9.4 * rise * 0.97]], 0.25)]]);
    for (const dx of [-6, -3, 0, 3, 6]) deco(kit, [['woodStub', glass.box(mid + dx - 0.3, mid + dx + 0.3, low + 2, low + 1.6 + (9.4 - Math.abs(dx)) * rise * 0.96, 0.5)]]);
    for (const [z, wide] of [[low + 2, 9.6], [low + 9.4, 6.6], [low + 16.4, 3.8]]) deco(kit, [['woodStub', glass.box(mid - wide, mid + wide, z - 0.35, z + 0.35, 0.55)]]);
    // Balcony with a carved rail
    kit.add('wood', box(x0 + 2, y0 - 1, stone, x1 - 2, y0 + 0.5, stone + 1.2));
    const rail = face('S', y0 - 0.6);
    deco(kit, [['woodStub', rail.box(x0 + 2, x1 - 2, stone + 3.6, stone + 4.2, 0.4)]]);
    for (let a = x0 + 2.4; a < x1 - 2; a += 2.05) deco(kit, [['woodStub', rail.box(a, a + 0.6, stone + 1, stone + 3.8, 0.25)]]);
    wallLights(kit, rail, x0 + 2, x1 - 2, stone + 0.5);
    door(kit, front, mid, 0, 6.4, 10.6, 'festiveGreen');
    for (const dx of [-16.4, 16.4]) {
      pane(kit, front, mid + dx * 0.72, 4, 5, 5.4);
      pane(kit, front, mid + dx * 1.04, stone + 6, 4.2, 6.4);
    }
    // Skis, a snowboard and a sledge by the door
    [[x1 - 5, 'festiveRed'], [x1 - 3.4, 'festiveRed'], [x0 + 3, 'candyBlue']].forEach(([a, group], index) => deco(kit, [[group, front.poly([[a - (index === 2 ? 1 : 0.5), 0.2], [a + (index === 2 ? 1 : 0.5), 0.2], [a + (index === 2 ? 1 : 0.5), 11], [a, 12.4], [a - (index === 2 ? 1 : 0.5), 11]], 1)], ['trim', front.box(a - (index === 2 ? 1 : 0.5), a + (index === 2 ? 1 : 0.5), 5, 6.4, 1.15)]]));
    // Logs stacked at one end, windows all round
    const west = face('W', x0);
    for (const [a, z] of [[6, 1.1], [8.1, 1.1], [10.2, 1.1], [7.05, 2.9], [9.15, 2.9], [8.1, 4.7]]) deco(kit, [['woodStub', west.poly(ngon(a, z, 1.05, 10), 0.95)], ['clothOchre', west.poly(ngon(a, z, 0.7, 10), 1.05)]]);
    for (const [side, plane] of [['W', x0], ['E', x1]]) for (const [z, tall] of [[5.4, 5], [stone + 5, 8]]) pane(kit, face(side, plane), midY + (side === 'W' && z < 8 ? 5 : 0), z, 5, tall);
    for (const [side, plane] of [['W', x0], ['E', x1]]) pane(kit, face(side, plane), midY, eave + 2, 4.4, 5, { arch: true });
    for (const dx of [-15, -5, 5, 15]) for (const [z, tall] of [[4, 5.4], [stone + 5, 7]]) pane(kit, face('N', y1), mid + dx, z, 4.6, tall);
    wreath(kit, glass, mid, high - 7.6, 1.7);
    // Stone chimney
    const [cx, cy] = [x1 - 7, y1 - 6];
    kit.add('concrete', box(cx - 2.8, cy - 2.8, eave - SINK_MM, cx + 2.8, cy + 2.8, kit.H - 1.8));
    kit.add('concrete', box(cx - 3.4, cy - 3.4, kit.H - 3.4, cx + 3.4, cy + 3.4, kit.H - 1.4));
    kit.add('snow', box(cx - 3.4, cy - 3.4, kit.H - 1.6, cx + 3.4, cy + 3.4, kit.H - 0.4));
    kit.anchors.smoke.push([cx, cy, kit.H]);
  },

  // Nutcracker theatre: a columned front, a deep stage with red curtains and a set, a bulb marquee, two tall guards
  nutcracker(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const hall = y0 + 7;
    const wall = 19.4;
    const step = CURB_MM * 1.5;
    const front = face('S', hall);
    kit.add('concrete', box(x0, hall, 0, x1, y1, wall));
    kit.add('concrete', box(x0, y0, 0, x1, hall + SINK_MM, step));
    kit.add('concrete', box(midX - 11, y0 + 3, step - SINK_MM, midX + 11, hall + SINK_MM, step + 1.4));
    kit.add('concrete', prismY([[x0 + 5, wall - SINK_MM], [x1 - 5, wall - SINK_MM], [midX, kit.H - 0.6]], hall - 2, hall + 8));
    kit.add('concrete', box(x0 + 5, hall - 2, wall - 2.6, x1 - 5, hall + 1, wall));
    // Stage
    kit.cut(prismY([[midX - 9, step + 1.4], [midX + 9, step + 1.4], [midX + 9, 11.4], [midX + 5, 14.4], [midX - 5, 14.4], [midX - 9, 11.4]], y0 + 4, hall + 9));
    kit.add('woodDark', box(midX - 9.4, hall + 8.6, step + 1, midX + 9.4, hall + 9.2, 14.6));
    deco(kit, [['candyBlue', box(midX - 9, hall + 8.2, step + 1.4, midX + 9, hall + 8.7, 14.4)], ['gold', prismY(ngon(midX - 4.6, 11, 1.4, 12), hall + 7.9, hall + 8.3)], ...[[-1, 12.4], [2.6, 10.6], [5.6, 12.2], [-7, 8.6]].map(([dx, z]) => ['trim', prismY(starPoints(midX + dx, z, 0.6), hall + 7.9, hall + 8.3)])]);
    deco(kit, [['festiveGreen', cyl(midX + 3.6, hall + 6, step + 1.3, step + 5, 2.2, 0.8, 10)], ['festiveGreen', cyl(midX + 3.6, hall + 6, step + 4, step + 8, 1.6, 0.1, 10)], ['gold', prismY(starPoints(midX + 3.6, step + 8.3, 0.8), hall + 5.8, hall + 6.2)]]);
    guard(kit, midX - 2, hall + 3.6, step + 1.4, 1.25);
    // Curtains in folds, a swagged pelmet, a gold frame
    for (const dir of [-1, 1]) for (let fold = 0; fold < 4; fold++) deco(kit, [[fold % 2 ? 'accentRed' : 'festiveRed', cyl(midX + dir * (8.4 - fold * 1.05), hall + 1.6 + (fold % 2) * 0.4, step + 1.3, 12.4 + (3 - fold) * -0.3, 0.75, 0.85, 8)]]);
    for (let swag = 0; swag < 5; swag++) deco(kit, [['festiveRed', prismY([[midX - 9 + swag * 3.6, 14.6], [midX - 5.4 + swag * 3.6, 14.6], [midX - 6 + swag * 3.6, 12.6], [midX - 7.2 + swag * 3.6, 11.8], [midX - 8.4 + swag * 3.6, 12.6]], hall + 0.6, hall + 1.4)], ['gold', prismY([[midX - 8.4 + swag * 3.6, 12.6], [midX - 7.2 + swag * 3.6, 11.8], [midX - 6 + swag * 3.6, 12.6], [midX - 7.2 + swag * 3.6, 12.3]], hall + 0.5, hall + 0.7)]]);
    for (const dir of [-1, 1]) deco(kit, [['gold', front.box(midX + dir * 9.5 - 0.5, midX + dir * 9.5 + 0.5, step + 1.4, 12.2, 0.4)]]);
    // Four columns, gold at head and foot
    for (const dx of [-17, -11, 11, 17]) {
      kit.add('concrete', cyl(midX + dx, y0 + 5.4, step - SINK_MM, wall - 2.4, 1.5, 1.3, ROUND));
      for (const z of [step, wall - 3.6]) deco(kit, [['gold', cyl(midX + dx, y0 + 5.4, z, z + 1.2, 2, 2, ROUND)]]);
    }
    // Marquee: a red band ringed with bulbs, a crown over it
    const sign = face('S', hall - 2);
    deco(kit, [['festiveRed', sign.box(x0 + 5.4, x1 - 5.4, wall - 2.4, wall - 0.2, 0.4)]]);
    for (let a = x0 + 6.6; a < x1 - 6; a += 2.02) deco(kit, [['lamp', sign.poly(ngon(a, wall - 1.3, 0.55, 8), 0.9)]]);
    deco(kit, [['gold', sign.poly([[midX - 3.4, wall + 0.5], [midX + 3.4, wall + 0.5], [midX + 3.9, wall + 3.9], [midX + 1.8, wall + 2.3], [midX, wall + 4.4], [midX - 1.8, wall + 2.3], [midX - 3.9, wall + 3.9]], 0.5)], ['festiveRed', sign.poly(ngon(midX, wall + 1.4, 0.55, 8), 0.8)]]);
    for (const dir of [-1, 1]) deco(kit, [['festiveRed', sign.poly([[midX + dir * 5.4, wall + 0.6], [midX + dir * 12, wall + 0.6], [midX + dir * 5.4, wall + 3.2]], 0.35)]]);
    // Guards on the steps
    for (const dir of [-1, 1]) {
      kit.add('dark', box(midX + dir * 14 - 1.8, y0 + 0.4, step - SINK_MM, midX + dir * 14 + 1.8, y0 + 3.6, step + 1.6));
      guard(kit, midX + dir * 14, y0 + 2, step + 1.6, 1.75);
    }
    deco(kit, [['festiveRed', box(midX - 3, y0 + 0.1, step - 0.1, midX + 3, y0 + 3, step + 0.2)], ['festiveRed', box(midX - 3, y0 + 2.9, step - 0.1, midX + 3, hall - 2, step + 1.6)]]);
    // Banners and windows on the sides, snow on the roof
    for (const [side, plane] of [['W', x0], ['E', x1]]) {
      const end = face(side, plane);
      for (const a of [16, 26, 36]) pane(kit, end, a, 6, 5, 8, { arch: true });
      for (const a of [21, 31]) deco(kit, [['festiveRed', end.poly([[a - 1.4, 16], [a + 1.4, 16], [a + 1.4, 7], [a, 5.6], [a - 1.4, 7]], 0.4)], ['gold', end.poly(ngon(a, 12.4, 0.9, 8), 0.6)]]);
      wallLights(kit, end, hall + 1, y1 - 1, 17.6);
    }
    for (const dx of [-15, -5, 5, 15]) pane(kit, face('N', y1), midX + dx, 6, 5, 8, { arch: true });
    wallLights(kit, face('N', y1), x0 + 1, x1 - 1, 17.6);
    kit.add('concrete', cyl(midX, (hall + 8 + y1) / 2, wall - SINK_MM, wall + 1.6, 13.4, 13.4, 24));
    peppermintRoof(kit, midX, (hall + 8 + y1) / 2, wall + 1.4, kit.H - 0.4, 12.6);
    snowCap(kit, x0, hall + 7.8, x1, y1, wall, 0.7);
  },

  // Gingerbread Mansion: two iced storeys, round towers at the corners, a porch of candy columns two storeys tall
  gingerbreadmansion(kit) {
    const inset = kit.inset;
    const [x0, y0, x1, y1] = [inset, inset, kit.W - inset, kit.D - inset];
    const { wall, floor, wing, deep, tower, drum, ridge, gate: peak } = MANSION_MM;
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const porch = y0 + deep;
    kit.slab('cookie', inset, 0, wall);
    kit.cut(box(x0 + wing, y0 - 1, 1.6, x1 - wing, porch, wall + 1), 'cookie');
    gable(kit, [x0, porch + 1, x1, y1], wall - SINK_MM, ridge, 'cookieDark', { cover: 0.6 });
    const front = face('S', y0);
    const icing = (wallFace, from, to, z) => {
      const count = Math.round((to - from) / 2.3);
      for (let step = 0; step < count; step++) deco(kit, [['snowStub', wallFace.poly(ngon(from + ((to - from) / count) * (step + 0.5), z, 1.25, 10), 0.5)]]);
      deco(kit, [['snowStub', wallFace.box(from, to, z, z + 0.9, 0.7)]]);
    };
    const drops = (wallFace, from, to) => {
      const count = Math.floor((to - from) / 4.2);
      for (let step = 0; step < count; step++) {
        const a = from + ((to - from) / count) * (step + 0.5);
        deco(kit, [[BULBS[step % BULBS.length], wallFace.poly([[a - 1, 0.4], [a + 1, 0.4], [a + 0.7, 1.8], [a - 0.7, 1.8]], 0.8)]]);
      }
    };
    const storeys = (wallFace, spots, wide = 3) => { for (const a of spots) for (const z of [2.7, floor + 1.9]) pane(kit, wallFace, a, z, wide, 3.9, { frame: 'snowStub', arch: true }); };
    // Round towers at the front corners from the ground, at the back from the eaves
    for (const [cx, cy, roof, ground] of [[x0 + tower, y0 + tower, 'candyRed', true], [x1 - tower, y0 + tower, 'pine', true], [x0 + tower, y1 - tower, 'pine', false], [x1 - tower, y1 - tower, 'candyRed', false]]) {
      const west = cx < midX;
      if (ground) {
        kit.cut(box(west ? x0 - 1 : cx, y0 - 1, 1.2, west ? cx : x1 + 1, cy, wall + 1), 'cookie');
        kit.add('cookie', cyl(cx, cy, 1, drum, tower, tower, 20));
        deco(kit, [['snowStub', cyl(cx, cy, floor - 0.2, floor + 0.8, tower + 0.25, tower + 0.25, 20)]]);
        for (const z of [2.7, floor + 1.9]) pane(kit, front, cx, z, 2.2, 3.9, { frame: 'snowStub', arch: true });
      } else kit.add('cookie', cyl(cx, cy, wall - SINK_MM, drum, tower - 0.4, tower - 0.4, 20));
      kit.add('snow', cyl(cx, cy, drum - 0.7, drum + 0.5, tower + (ground ? 0 : -0.1), tower - 0.2, 20));
      kit.add(roof, cyl(cx, cy, drum + 0.3, kit.H - 0.6, tower - 0.1, 0.4, 20));
      deco(kit, [['glow', prismY([[cx - 0.8, drum - 2.2], [cx + 0.8, drum - 2.2], [cx + 0.8, drum - 1.3], [cx, drum - 0.8], [cx - 0.8, drum - 1.3]], cy - tower - (ground ? 0.12 : -0.3), cy)]]);
      deco(kit, ball('gold', cx, cy, kit.H - 0.7, 0.65));
    }
    // Wings: a gable to the front beside each tower
    for (const [from, to] of [[x0 + tower, x0 + wing], [x1 - wing, x1 - tower]]) {
      const a = (from + to) / 2;
      gable(kit, [from, y0, to, midY], wall - SINK_MM, 18.4, 'cookieDark', { axis: 'y', cover: 0.55 });
      kit.add('cookie', prismY([[from + 0.8, wall - SINK_MM], [to - 0.8, wall - SINK_MM], [a, 17.2]], y0, y0 + 2));
      storeys(front, [a], 3.4);
      peppermint(kit, front, a, 13, 1.1);
      icing(front, from, to, floor - 0.6);
      icing(front, from, to, wall - 0.8);
      drops(front, from, to);
    }
    // The porch: four candy columns to the eaves, a balcony, a broad gable with a great peppermint
    for (const dx of [-9.6, -4.3, 4.3, 9.6]) {
      candyPost(kit, midX + dx, y0 + 1.8, 1.4, wall - 1.6, 1.2);
      deco(kit, [['snowStub', cyl(midX + dx, y0 + 1.8, 1.5, 2.3, 1.7, 1.7, 12)]]);
    }
    kit.add('cookie', box(x0 + wing - SINK_MM, y0 + 0.4, wall - 1.8, x1 - wing + SINK_MM, porch + 1.4, wall));
    kit.add('cookie', box(x0 + wing - SINK_MM, y0 + 3.6, floor - 0.6, x1 - wing + SINK_MM, porch + 1, floor + 0.5));
    const rail = face('S', y0 + 3.6);
    deco(kit, [['snowStub', rail.box(x0 + wing, x1 - wing, floor + 2.2, floor + 2.7, 0.3, 0.3)]]);
    for (let a = x0 + wing + 0.6; a < x1 - wing; a += 1.5) deco(kit, [['candyPink', rail.box(a - 0.2, a + 0.2, floor + 0.4, floor + 2.3, 0.2, 0.2)]]);
    const half = midX - x0 - wing;
    kit.add('cookieDark', prismY([[midX - half, wall - SINK_MM], [midX + half, wall - SINK_MM], [midX, peak - 1.5]], y0 + 0.2, midY));
    for (const dir of [-1, 1]) kit.add('snow', prismY([[midX + dir * half, wall - 0.6], [midX + dir * half, wall + 0.9], [midX, peak], [midX, peak - 1.7]], y0, midY));
    const gate = face('S', y0 + 0.2);
    peppermint(kit, gate, midX, 16.8, 2.1);
    for (const dx of [-5.6, 5.6]) deco(kit, [[dx < 0 ? 'leafGreen' : 'candyBlue', gate.poly(ngon(midX + dx, 15.6, 0.7, 10), 0.6)]]);
    icing(gate, x0 + wing, x1 - wing, wall - 1.4);
    const inside = face('S', porch);
    door(kit, inside, midX, 1.6, 4.6, 5, 'candyBlue', 'snowStub');
    pane(kit, inside, midX, floor + 1.2, 4, 4.2, { frame: 'snowStub', arch: true });
    for (const dx of [-7, 7]) for (const z of [2.7, floor + 1.4]) pane(kit, inside, midX + dx, z, 2.8, 3.4, { frame: 'snowStub' });
    deco(kit, [['candyPink', box(midX - 2.4, y0 + 0.2, 1.5, midX + 2.4, porch, 1.8)]]);
    for (const dx of [-6.9, 6.9]) gumdrop(kit, midX + dx, y0 + 3.4, 1.6, 1.3, dx < 0 ? 0 : 2);
    // Two chimneys behind the ridge, gumdrops along it
    for (const [x, group] of [[x0 + 14, 'brick'], [x1 - 17.4, 'candyRed']]) {
      kit.add(group, box(x, midY + 5, wall, x + 3.4, midY + 8.4, ridge + 1.2));
      kit.add('snow', box(x - 0.4, midY + 4.6, ridge + 0.9, x + 3.8, midY + 8.8, ridge + 2));
    }
    for (let step = 0; step < 6; step++) if (Math.abs(x0 + 5.6 + step * 7.8 - midX) > 9) gumdrop(kit, x0 + 5.6 + step * 7.8, (porch + 1 + y1) / 2, ridge - 0.2, 0.95, step);
    // Two storeys of windows and icing on the other sides
    for (const [side, plane, from] of [['W', x0, y0 + tower * 2], ['E', x1, y0 + tower * 2], ['N', y1, x0]]) {
      const end = face(side, plane);
      const to = side === 'N' ? x1 : y1;
      const count = side === 'N' ? 7 : 6;
      storeys(end, Array.from({ length: count }, (unused, step) => from + ((to - from) / count) * (step + 0.5)));
      icing(end, from, to, floor - 0.6);
      icing(end, from, to, wall - 0.8);
      drops(end, from, to);
    }
  },

  // Ice Palace: a walled base, a set back keep, slender corner towers and one tall spire, lit blue from inside
  icepalace(kit) {
    const inset = kit.inset;
    const [x0, y0, x1, y1] = [inset, inset, kit.W - inset, kit.D - inset];
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const base = 19;
    const keep = 31;
    const front = face('S', y0);
    kit.slab('ice', inset, 0, base);
    kit.add('ice', box(x0 + 5, y0 + 3.4, base - SINK_MM, x1 - 5, y1 - 3.4, keep));
    kit.add('snow', box(x0 + 0.4, y0 + 0.4, base - 0.1, x1 - 0.4, y1 - 0.4, base + 0.7));
    // Battlements on both levels
    const teeth = (from, to, y, z, tall) => { for (let a = from; a < to - 1; a += 3.55) kit.add('iceDeep', box(a, y, z - SINK_MM, Math.min(to, a + 2), y + 1.6, z + tall)); };
    teeth(x0 + 8, x1 - 8, y0, base, 2.6);
    teeth(x0 + 8, x1 - 8, y1 - 1.6, base, 2.6);
    teeth(x0 + 9, x1 - 9, y0 + 3.4, keep, 2.2);
    teeth(x0 + 9, x1 - 9, y1 - 5, keep, 2.2);
    // Deep blue bands and corner towers
    for (const z of [base - 1.6]) kit.add('iceDeep', box(x0 - 0.05, y0 - 0.05, z, x1 + 0.05, y1 + 0.05, z + 1));
    kit.add('iceDeep', box(x0 + 4.7, y0 + 3.1, keep - 1.6, x1 - 4.7, y1 - 3.1, keep - 0.6));
    [[x0 + 4.4, y0 + 4.4, 32, 41], [x1 - 4.4, y0 + 4.4, 32, 41], [x0 + 4.4, y1 - 4.4, 35, 45], [x1 - 4.4, y1 - 4.4, 35, 45]].forEach(([cx, cy, top, tip]) => {
      kit.add('ice', cyl(cx, cy, 0, top, 4.2, 3.5, 8, 22.5));
      kit.add('iceDeep', cyl(cx, cy, top - 1.6, top + 0.8, 3.7, 4.3, 8, 22.5));
      kit.add('snow', cyl(cx, cy, top + 0.6, top + 1.4, 4.2, 3.8, 8, 22.5));
      kit.add('iceDeep', cyl(cx, cy, top + 1.2, tip, 3.4, 0.3, 8, 22.5));
      deco(kit, ball('snowStub', cx, cy, tip - 0.2, 0.7));
      const near = cy < midY ? face('S', cy - 3.5) : face('N', cy + 3.5);
      deco(kit, [['lamp', near.poly([[cx - 0.8, top - 7], [cx + 0.8, top - 7], [cx + 0.8, top - 3.8], [cx, top - 2.6], [cx - 0.8, top - 3.8]], 0.3, 0.6)]]);
    });
    // The great spire
    kit.add('ice', cyl(midX, midY, keep - SINK_MM, 39, 6.4, 5.4, 8, 22.5));
    kit.add('iceDeep', cyl(midX, midY, 38, 40.2, 5.6, 6.4, 8, 22.5));
    kit.add('snow', cyl(midX, midY, 40, 40.8, 6.2, 5.6, 8, 22.5));
    kit.add('ice', cyl(midX, midY, 40.6, kit.H - 2.4, 5, 0.3, 8, 22.5));
    star(kit, midX, midY, kit.H - 2.1, 2, true);
    for (const [side, plane, sign] of [['S', midY - 5.4, -1], ['N', midY + 5.4, 1]]) deco(kit, [['lamp', face(side, plane + sign * 0.1).poly([[midX - 1.4, 32.6], [midX + 1.4, 32.6], [midX + 1.4, 35.8], [midX, 37.4], [midX - 1.4, 35.8]], 0.35, 0.8)]]);
    // Gate: a pointed arch, steps, glowing inside
    kit.cut(prismY([[midX - 4, 0.8], [midX + 4, 0.8], [midX + 4, 8.4], [midX, 13], [midX - 4, 8.4]], y0 - 1, y0 + 3), 'ice');
    deco(kit, [['lamp', prismY([[midX - 4, 0.8], [midX + 4, 0.8], [midX + 4, 8.4], [midX, 13], [midX - 4, 8.4]], y0 + 2.7, y0 + 3.2)], ['candyBlue', box(midX - 0.3, y0 + 2.4, 0.8, midX + 0.3, y0 + 2.8, 12)]]);
    for (const dir of [-1, 1]) deco(kit, [['snowStub', front.poly([[midX + dir * 4, 0.8], [midX + dir * 5.2, 0.8], [midX + dir * 5.2, 8.8], [midX, 14.8], [midX, 13], [midX + dir * 4, 8.4]], 0.7)]]);
    wreath(kit, front, midX, 16, 1.2);
    // Pointed windows, crystal clusters and icicles
    const point = (wallFace, a, z, wide, tall) => deco(kit, [['snowStub', wallFace.poly([[a - wide - 0.4, z - 0.4], [a + wide + 0.4, z - 0.4], [a + wide + 0.4, z + tall], [a, z + tall + wide * 1.9], [a - wide - 0.4, z + tall]], 0.25)], ['lamp', wallFace.poly([[a - wide, z], [a + wide, z], [a + wide, z + tall], [a, z + tall + wide * 1.4], [a - wide, z + tall]], 0.4)]]);
    for (const dx of [-12, 12]) point(front, midX + dx, 5, 1.6, 6);
    for (const dx of [-12, 0, 12]) point(face('N', y1), midX + dx, 5, 1.6, 6);
    for (const [side, plane] of [['W', x0], ['E', x1]]) point(face(side, plane), midY, 5, 1.6, 6);
    for (const dx of [-10, -5, 5, 10]) for (const [side, plane] of [['S', y0 + 3.4], ['N', y1 - 3.4]]) point(face(side, plane), midX + dx, 22, 1.1, 4);
    for (const [side, plane] of [['S', y0], ['N', y1], ['W', x0], ['E', x1]]) {
      const reach = side === 'S' || side === 'N' ? [x0 + 9.4, x1 - 9.4] : [y0 + 9.4, y1 - 9.4];
      for (let a = reach[0], index = 0; a < reach[1]; a += 1.5, index++) deco(kit, [['iceStub', face(side, plane).poly([[a - 0.5, base - 1.5], [a + 0.5, base - 1.5], [a, base - 3.2 - [0, 1.6, 0.7, 2.2][index % 4]]], 0.6)]]);
    }
  },

  // Toy Factory: a sawtooth works with glowing rooflights, two candy stacks, a gear clock, toys rolling out of the door
  toyfactory(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const wall = 13;
    const hall = y0 + 9;
    const midX = (x0 + x1) / 2;
    const front = face('S', hall);
    kit.add('concrete', box(x0, hall, 0, x1, y1, wall));
    kit.add('concrete', box(x0, y0, 0, x1, hall + SINK_MM, CURB_MM * 1.5));
    const teeth = 4;
    const pitch = (x1 - x0) / teeth;
    const roofs = ['candyRed', 'pine', 'candyRed', 'pine'];
    for (let tooth = 0; tooth < teeth; tooth++) {
      const a = x0 + pitch * tooth;
      kit.add(roofs[tooth], prismY([[a, wall - SINK_MM], [a + pitch, wall - SINK_MM], [a + pitch, 20.4]], hall, y1));
      deco(kit, [['snowStub', prismY([[a + 1.6, wall + 0.9], [a + pitch - 0.1, 20.3], [a + pitch - 0.1, 21.1], [a + 1.6, wall + 1.7]], hall + 1.2, y1 - 1.2)]]);
      deco(kit, [['glow', box(a + pitch - 0.1, hall + 1.4, wall + 1, a + pitch + 0.3, y1 - 1.4, 19.2)]]);
      for (let y = hall + 5; y < y1 - 3; y += 6.4) deco(kit, [['trim', box(a + pitch - 0.1, y, wall + 1, a + pitch + 0.5, y + 0.5, 19.2)]]);
    }
    // A higher gatehouse in the middle with the gear clock
    kit.add('concrete', box(midX - 7.6, hall - 1, 0, midX + 7.6, hall + 7, 22.4));
    kit.add('snow', box(midX - 8, hall - 1.4, 22.2, midX + 8, hall + 7.4, 23.4));
    const gate = face('S', hall - 1);
    for (let tooth = 0; tooth < 12; tooth++) {
      const angle = (tooth / 12) * Math.PI * 2;
      deco(kit, [['gold', gate.poly(ngon(midX + Math.cos(angle) * 4.5, 17.2 + Math.sin(angle) * 4.5, 0.8, 4, angle), 0.6)]]);
    }
    clock(kit, gate, midX, 17.2, 4.4);
    deco(kit, [['steelStub', gate.poly(ngon(midX - 5.6, 12.6, 1.5, 10), 0.35)], ['darkStub', gate.poly(ngon(midX - 5.6, 12.6, 0.6, 8), 0.5)], ['candyBlue', gate.poly(ngon(midX + 5.5, 12.8, 1.8, 10), 0.35)], ['darkStub', gate.poly(ngon(midX + 5.5, 12.8, 0.7, 8), 0.5)]]);
    // The door and the belt that runs out of it, turning along the yard
    kit.cut(box(midX - 4, hall - 2, CURB_MM * 1.5, midX + 4, hall + 5, 10));
    deco(kit, [['darkStub', box(midX - 4, hall + 4.6, CURB_MM * 1.5, midX + 4, hall + 5.1, 10)]]);
    for (const dir of [-1, 1]) deco(kit, [['festiveRed', gate.box(midX + dir * 4.5 - 0.5, midX + dir * 4.5 + 0.5, CURB_MM * 1.5, 10.8, 0.4)]]);
    for (let step = 0; step < 5; step++) deco(kit, [[step % 2 ? 'trim' : 'festiveRed', gate.box(midX - 5 + step * 2, midX - 3 + step * 2, 10, 11.2, 0.5)]]);
    const belt = 5;
    kit.add('steel', box(midX - 3, y0 + 1.4, CURB_MM * 1.5 - SINK_MM, midX + 3, hall + 4.8, belt - 0.8));
    kit.add('steel', box(x0 + 2, y0 + 0.8, CURB_MM * 1.5 - SINK_MM, midX + 3, y0 + 6, belt - 0.8));
    kit.add('soot', box(midX - 2.4, y0 + 1.6, belt - 1, midX + 2.4, hall + 4.8, belt - 0.3));
    kit.add('soot', box(x0 + 2.2, y0 + 1.4, belt - 1, midX + 2.4, y0 + 5.4, belt - 0.3));
    const first = kit.variant.seed % TOY_KINDS.length;
    [[midX, hall + 1.4], [midX, y0 + 3.6], [midX - 5, y0 + 3.4], [midX - 9.6, y0 + 3.4], [midX - 14, y0 + 3.4]].forEach(([tx, ty], index) => toy(kit, TOY_KINDS[(first + index) % TOY_KINDS.length], tx, ty, belt - 0.3, 1.45));
    present(kit, x0 + 3.9, y0 + 3.4, belt - 0.3, 2.8, 2.6, first);
    // Parcels and a jack in the box in the yard
    present(kit, x1 - 4, y0 + 4, CURB_MM * 1.5, 4, 3.6, 0);
    present(kit, x1 - 8.6, y0 + 3.4, CURB_MM * 1.5, 3, 2.6, 2);
    present(kit, x1 - 4.2, y0 + 4, CURB_MM * 1.5 + 3.6, 2.6, 2.2, 4);
    const [jx, jy] = [x1 - 14.4, y0 + 4.2];
    deco(kit, [['candyPurple', box(jx - 2, jy - 2, CURB_MM * 1.5 - 0.1, jx + 2, jy + 2, CURB_MM * 1.5 + 3.8)], ['candyYellow', box(jx - 1.2, jy - 2.15, CURB_MM * 1.5 + 0.8, jx + 1.2, jy + 2.15, CURB_MM * 1.5 + 3)], ['trim', cyl(jx, jy, CURB_MM * 1.5 + 3.7, CURB_MM * 1.5 + 6, 0.8, 0.8, 8)], ...ball('peach', jx, jy, CURB_MM * 1.5 + 7, 1.3), ['festiveRed', cyl(jx, jy, CURB_MM * 1.5 + 7.8, CURB_MM * 1.5 + 10, 1.2, 0.1, 8)]]);
    // Candy stacks
    for (const [sx, sy, top] of [[x1 - 6, y1 - 7, kit.H - 0.3], [x1 - 13, y1 - 7, 23]]) {
      candyPost(kit, sx, sy, wall - SINK_MM, top - 0.6, 2.3);
      kit.add('snow', cyl(sx, sy, top - 1.2, top, 2.8, 2.6, ROUND));
      kit.anchors.smoke.push([sx, sy, top]);
    }
    // Windows, coloured pipes and lights
    for (const dx of [-17.6, -11.8, 11.8, 17.6]) pane(kit, front, midX + dx, 4.4, 4.4, 5.6);
    for (const [side, plane] of [['W', x0], ['E', x1]]) for (const a of [17, 26, 35, 43]) pane(kit, face(side, plane), a, 4, 4.4, 5.6);
    for (const dx of [-16.6, -8.2, 0, 8.2, 16.6]) pane(kit, face('N', y1), midX + dx, 4, 4.6, 5.6);
    wallLights(kit, front, x0 + 0.6, midX - 8, 11.8);
    wallLights(kit, front, midX + 8, x1 - 0.6, 11.8);
    for (const [side, plane, from, to] of [['W', x0, hall + 1, y1 - 1], ['E', x1, hall + 1, y1 - 1], ['N', y1, x0 + 1, x1 - 1]]) wallLights(kit, face(side, plane), from, to, 11.8);
    deco(kit, [['candyBlue', strut([midX - 7.4, hall + 3, 19], [x0 + 9, hall + 3, 19], 0.8, 8)], ['candyBlue', cyl(x0 + 9, hall + 3, 16, 19.7, 0.8, 0.8, 8)]]);
  },

  // Santa's Workshop: a stone hall under a steep snowy roof, a clock tower, a great glowing gate, sleigh and reindeer
  workshop(kit) {
    const [x0, y0, x1, y1] = inner(kit);
    const midX = (x0 + x1) / 2;
    const yard = CURB_MM * 1.5;
    const hall = y0 + 11;
    const stone = 13;
    const wall = 25;
    const front = face('S', hall);
    kit.add('concrete', box(x0, hall, 0, x1, y1, stone));
    kit.add('concrete', box(x0, y0, 0, x1, hall + SINK_MM, yard));
    kit.add('snow', box(x0 + 0.4, y0 + 0.4, yard - SINK_MM, x1 - 0.4, hall + SINK_MM, yard + 0.5));
    kit.add('wood', box(x0, hall, stone - SINK_MM, x1, y1, wall));
    gable(kit, [x0 - 0.7, hall - 1.6, x1 + 0.7, y1 + 0.8], wall - SINK_MM, 41.5, 'candyRed', { cover: 0.52 });
    // Two dormers and the front gable with its great gate
    const gateHalf = 9;
    kit.add('wood', box(midX - gateHalf, hall - 2.4, 0, midX + gateHalf, hall + 6, 28));
    kit.add('wood', prismY([[midX - gateHalf, 28 - SINK_MM], [midX + gateHalf, 28 - SINK_MM], [midX, 38.4]], hall - 2.4, hall + 12));
    for (const dir of [-1, 1]) {
      kit.add('pine', prismY([[midX + dir * (gateHalf + 1.6), 25.4], [midX + dir * (gateHalf + 1.6), 27.4], [midX, 40], [midX, 38]], hall - 3.2, hall + 12));
      kit.add('snow', prismY([[midX + dir * (gateHalf + 1.9), 27], [midX + dir * (gateHalf + 1.7), 28.6], [midX, 41.4], [midX, 39.6]], hall - 3.4, hall + 12.4));
    }
    const gate = face('S', hall - 2.4);
    const arch = (half, top) => [[midX - half, yard], [midX + half, yard], [midX + half, top - half * 0.75], [midX + half * 0.6, top - half * 0.2], [midX, top], [midX - half * 0.6, top - half * 0.2], [midX - half, top - half * 0.75]];
    kit.cut(prismY(arch(6.2, 17.4), hall - 3.4, hall + 3), 'wood');
    kit.cut(prismY(arch(6.2, 17.4), hall - 3.4, hall + 3));
    deco(kit, [['glow', prismY(arch(6.2, 17.4), hall + 2.5, hall + 3.1)]]);
    deco(kit, [['woodStub', box(midX - 5.4, hall + 0.8, yard, midX + 5.4, hall + 2.6, yard + 3.4)]]);
    ['teddy', 'rocket', 'soldier', 'car'].forEach((kind, index) => toy(kit, kind, midX - 4 + index * 2.7, hall + 1.7, yard + 3.4, 1.05));
    // Doors folded back, a candy arch round them
    for (const dir of [-1, 1]) deco(kit, [['festiveGreen', gate.box(midX + dir * 7.6 - 1.3, midX + dir * 7.6 + 1.3, yard + 0.4, 13.4, 0.9)], ['gold', gate.box(midX + dir * 7.6 - 1.3, midX + dir * 7.6 + 1.3, 4.4, 5, 1.1)], ['gold', gate.box(midX + dir * 7.6 - 1.3, midX + dir * 7.6 + 1.3, 10.6, 11.2, 1.1)]]);
    const ring = arch(6.7, 18).slice(1);
    ring.push(arch(6.7, 18)[0]);
    for (let side = 0; side < ring.length - 1; side++) for (let step = 0; step < 4; step++) {
      const spot = (share) => ring[side].map((value, axis) => value + (ring[side + 1][axis] - value) * share);
      const [from, to] = [spot(step / 4), spot((step + 1) / 4)];
      deco(kit, [[(side * 4 + step) % 2 ? 'trim' : 'festiveRed', strut([from[0], hall - 2.9, from[1]], [to[0], hall - 2.9, to[1]], 0.62, 8)]]);
    }
    // Gold star, round window and a wreath over the gate
    deco(kit, [['trim', gate.poly(ngon(midX, 23.6, 3.5, 18), 0.35)], ['glow', gate.poly(ngon(midX, 23.6, 2.9, 18), 0.5)], ['trim', gate.box(midX - 0.25, midX + 0.25, 20.8, 26.4, 0.7)], ['trim', gate.box(midX - 2.8, midX + 2.8, 23.35, 23.85, 0.7)]]);
    deco(kit, [['gold', gate.poly(starPoints(midX, 31.4, 3), 0.7)]]);
    wallLights(kit, gate, midX - gateHalf + 0.6, midX + gateHalf - 0.6, 28.4, 2.2);
    // Timber framing, windows and wreaths on the front
    for (const dir of [-1, 1]) {
      for (const dx of [10, 21.4]) deco(kit, [['trim', front.box(midX + dir * dx - 0.45, midX + dir * dx + 0.45, stone, wall - 1.8, 0.35)]]);
      deco(kit, [['trim', front.box(midX + dir * 16 - 6, midX + dir * 16 + 6, stone - 0.5, stone + 0.6, 0.45)]]);
      pane(kit, front, midX + dir * 15.6, stone + 3, 6, 6.4, { arch: true });
      pane(kit, front, midX + dir * 13, 4.6, 3.6, 5.4);
      pane(kit, front, midX + dir * 18.6, 4.6, 3.6, 5.4);
      const [from, to] = dir < 0 ? [x0 + 0.4, midX - gateHalf - 1] : [midX + gateHalf + 1, x1 - 0.4];
      wallLights(kit, front, from, to, wall - 1.5);
      wallLights(kit, face('S', hall - 1.6), from, to, wall + 0.6);
      // Icicles under the eaves
      for (let a = from + 0.6, index = 0; a < to; a += 1.35, index++) deco(kit, [['iceStub', cyl(a, hall - 1.1, wall - 0.6 - [1, 2, 1.4, 2.6][index % 4], wall + 0.5, 0.06, 0.4, 6)]]);
    }
    // Clock tower through the ridge: bell, green spire, star
    const tower = (hall + y1) / 2 + 3;
    kit.add('wood', box(midX - 4.4, tower - 4.4, 34, midX + 4.4, tower + 4.4, 42.4));
    kit.add('snow', box(midX - 5, tower - 5, 42.2, midX + 5, tower + 5, 43));
    kit.add('pine', pyramid(midX, tower, 42.9, kit.H - 2.2, 4.8, 0.3));
    for (const [side, plane] of [['S', tower - 4.4], ['N', tower + 4.4]]) clock(kit, face(side, plane), midX, 38.6 + (side === 'S' ? 1 : 0), 2.9);
    for (const [side, plane] of [['W', midX - 4.4], ['E', midX + 4.4]]) clock(kit, face(side, plane), tower, 39, 2.9);
    star(kit, midX, tower, kit.H - 2.1, 2, true);
    // Brick chimney with smoke
    const [cx, cy] = [x1 - 8, y1 - 8];
    kit.add('brick', box(cx - 3, cy - 3, wall - SINK_MM, cx + 3, cy + 3, kit.H * 0.85));
    kit.add('concrete', box(cx - 3.6, cy - 3.6, kit.H * 0.85 - 1.6, cx + 3.6, cy + 3.6, kit.H * 0.85));
    kit.add('snow', box(cx - 3.6, cy - 3.6, kit.H * 0.85 - 0.1, cx + 3.6, cy + 3.6, kit.H * 0.85 + 1));
    kit.anchors.smoke.push([cx, cy, kit.H * 0.85 + 1]);
    // Yard: candy canes, sleigh, a reindeer, a tree, presents and the striped pole
    for (const dir of [-1, 1]) cane(kit, midX + dir * 11.4, y0 + 7, yard, 14.6, 1.05, 2, 'x', dir);
    sleigh(kit, x0 + 2.4, y0 + 1.2, yard + 0.5);
    const [dx, dy] = [x0 + 17.4, y0 + 3.6];
    deco(kit, [['cookieStub', prismX(ngon(dy, yard + 5, 1.5, 10), dx - 2.6, dx + 2.2)], ...[[-2, -0.8], [-2, 0.8], [1.6, -0.8], [1.6, 0.8]].map(([lx, ly]) => ['cookieStub', cyl(dx + lx, dy + ly, yard, yard + 4.6, 0.4, 0.48, 6)]), ['festiveRed', prismX(ngon(dy, yard + 5, 1.66, 10), dx - 1, dx + 0.6)], ['snowStub', cyl(dx - 2.7, dy, yard + 5.4, yard + 6.5, 0.55, 0.35, 8)]]);
    deerHead(kit, dx + 1.7, dy, yard + 5.4, 1.35, true);
    tree(kit, x1 - 5.4, y0 + 5.4, yard + 0.2, 17.4, 4.3, { tiers: 4 });
    star(kit, x1 - 5.4, y0 + 5.4, 17.4, 1.3);
    for (const [px, py, wide, tall, pick] of [[x1 - 10.6, y0 + 2.4, 2.8, 2.6, 0], [x1 - 1.9, y0 + 1.9, 2.4, 2, 2], [x1 - 7.8, y0 + 1.6, 2, 1.8, 3], [midX + 7.4, y0 + 2, 2.6, 3, 1]]) present(kit, px, py, yard + 0.5, wide, tall, pick);
    // The other three sides
    for (const [side, plane, spots] of [['W', x0, [20, 30, 40]], ['E', x1, [20, 30, 40]], ['N', y1, [9, 19.6, 30.4, 41]]]) {
      const end = face(side, plane);
      const [from, to] = side === 'N' ? [x0, x1] : [hall, y1];
      deco(kit, [['trim', end.box(from, to, stone - 0.5, stone + 0.6, 0.45)]]);
      for (const a of spots) {
        pane(kit, end, a, 4.6, 4.4, 5.4);
        pane(kit, end, a, stone + 3, 4.8, 6.4, { arch: true });
      }
      wallLights(kit, end, from + 0.6, to - 0.6, wall - 1.5);
    }
    for (const [side, plane] of [['W', x0 - 0.7], ['E', x1 + 0.7]]) {
      const end = face(side, plane);
      const a = (hall - 1.6 + y1 + 0.8) / 2;
      deco(kit, [['trim', end.poly(ngon(a, 30, 3, 16), 0.2)], ['glow', end.poly(ngon(a, 30, 2.4, 16), 0.3)]]);
    }
  },
};
