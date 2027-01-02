import test from 'node:test';
import assert from 'node:assert/strict';
import { getSolids } from './helpers.js';
import { fitModules } from '../js/core/amenityfit.js';
import { AMENITY_IDS, FAMILIES, normalizeVariant } from '../js/core/catalog.js';
import { FOOTPRINTS } from '../js/core/grid.js';

const CELL = 25;
const STEP = 1.25; // sample spacing, mm
const DIFFER_MAX = 0.002; // share of samples edges may move
const HOMES = ['housing', 'studio', 'hall', 'penthouse', 'shacks', 'flared', 'shop'];
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Depth and colour of a mesh seen from outside one side
function seen(mesh, side, wide, deep, tall) {
  const columns = Math.round((side & 1 ? wide : deep) / STEP);
  const rows = Math.round(tall / STEP);
  const depth = new Float32Array(columns * rows).fill(-1e9);
  const tint = new Int32Array(columns * rows).fill(-1);
  const [across, out, sign] = [side & 1 ? 0 : 1, side & 1 ? 1 : 0, side < 2 ? 1 : -1];
  const { positions, colors, index } = mesh;
  for (let at = 0; at < index.length; at += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => {
      const from = index[at + corner] * 3;
      return [positions[from + across] / STEP - 0.5, positions[from + 2] / STEP - 0.5, positions[from + out] * sign];
    });
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) continue;
    const own = index[at] * 3;
    const color = (colors[own] << 16) | (colors[own + 1] << 8) | colors[own + 2];
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(rows - 1, Math.max(a[1], b[1], c[1])); y++) {
      for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(columns - 1, Math.max(a[0], b[0], c[0])); x++) {
        const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
        const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const near = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        const cell = y * columns + x;
        if (near > depth[cell]) {
          depth[cell] = near;
          tint[cell] = color;
        }
      }
    }
  }
  return { depth, tint, columns, rows };
}

const wall = (x, y) => ({ ...normalizeVariant({ family: 'core', fp: '1x1', h: 1, seed: 9, mask: 15, roof: false }), id: 50 + x * 7 + y * 31, x, y, z: 0, rot: 0 });

test('a joined amenity or home looks the same as alone on every face still in view', async () => {
  const solids = await getSolids();
  for (const family of [...AMENITY_IDS, ...HOMES]) {
    const amenity = AMENITY_IDS.includes(family);
    for (const fp of FAMILIES[family].footprints.filter((id) => ['1x1', '1x2'].includes(id))) {
      for (const mask of amenity ? [0, 15] : [0]) {
        const cells = FOOTPRINTS[fp];
        const [wide, deep] = [cells.length * CELL, CELL];
        const h = Math.min(2, FAMILIES[family].maxStories);
        const piece = { ...normalizeVariant({ family, fp, h, seed: 7, mask, roof: false }), ...(amenity ? {} : { df: 1 }), id: 1, x: 0, y: 0, z: 0, rot: 0 };
        const drawn = (list) => solids.buildVariant(fitModules(list)[0], { edges: false }).render;
        const alone = drawn([piece]);
        for (const side of [0, 1]) {
          const next = wall(...(side === 0 ? [cells.length, 0] : [0, 1]));
          const joined = drawn([piece, next]);
          for (let face = 0; face < SIDES.length; face++) {
            const before = seen(alone, face, wide, deep, h * CELL);
            const after = seen(joined, face, wide, deep, h * CELL);
            let differ = 0;
            for (let cell = 0; cell < before.depth.length; cell++) {
              const along = Math.floor((((cell % before.columns) + 0.5) * STEP) / CELL);
              const level = Math.floor(((Math.floor(cell / before.columns) + 0.5) * STEP) / CELL);
              if (face === side && level === 0 && along === 0) continue;
              if (Math.abs(before.depth[cell] - after.depth[cell]) > 0.05 || before.tint[cell] !== after.tint[cell]) differ++;
            }
            assert.ok(differ / before.depth.length <= DIFFER_MAX, `${family} ${fp} mask ${mask} joined on ${side}, face ${face}: ${differ} samples differ`);
          }
        }
      }
    }
  }
});
