import test from 'node:test';
import assert from 'node:assert/strict';
import { rasterTops, snowScene, snowSheets, SNOW_FREE } from '../js/core/snowfield.js';

const RADIUS = 153;
// A block as its top and bottom faces
const block = (x0, y0, z0, x1, y1, z1) => rasterTops((emit) => {
  for (const z of [z0, z1]) {
    emit(x0, y0, z, x1, y0, z, x1, y1, z);
    emit(x0, y0, z, x1, y1, z, x0, y1, z);
  }
}, [x0, y0, x1, y1]);
const pointsOf = ({ positions }) => Array.from({ length: positions.length / 3 }, (unused, point) => [...positions.slice(point * 3, point * 3 + 3)]);
const HOUSE = { patch: block(0, 0, 0, 25, 25, 25), x: 0, y: 0, z: 0 };

test('snow is uneven, rounds over a roof edge, hangs down its side and over the plinth', () => {
  const { ground, roofs } = snowSheets(snowScene(RADIUS, [HOUSE]));
  const roof = pointsOf(roofs);
  assert.ok(roof.length > 0 && roof.every((point) => point.every(Number.isFinite)));
  assert.ok(roof.some(([x]) => x > 25) && roof.some(([x]) => x < 0), 'past the edges');
  assert.ok(roof.some(([, , z]) => z < 25), 'below the top of the wall');
  const tops = roof.filter(([x, y]) => x > 8 && x < 17 && y > 8 && y < 17).map(([, , z]) => z);
  assert.ok(Math.min(...tops) > 25 && Math.max(...tops) - Math.min(...tops) > 0.3, 'over the roof, not flat');
  const field = pointsOf(ground);
  const heights = field.filter(([x, y]) => Math.hypot(x, y) < RADIUS - 10).map(([, , z]) => z);
  assert.ok(Math.max(...heights) - Math.min(...heights) > 3, 'heaps and dips');
  assert.ok(field.some(([x, y, z]) => Math.hypot(x, y) > RADIUS && z < -2), 'over the rim');
  assert.ok(field.every(([x, y]) => Math.hypot(x, y) < RADIUS + 2));
});

test('snow keeps off water and lines, and off pieces that stay bare', () => {
  const clear = Array.from({ length: 60 }, (unused, step) => [step - 90, -60, 1]);
  const { ground, roofs } = snowSheets(snowScene(RADIUS, [{ ...HOUSE, bare: SNOW_FREE.tops }], clear));
  assert.equal(roofs.index.length, 0);
  assert.ok(pointsOf(ground).filter(([x, y]) => x > -88 && x < -33 && Math.abs(y + 60) < 0.5).every(([, , z]) => z < 0.5), 'nothing lies on the line');
});

test('a snowman stands on free ground, the same one each time, never inside a piece', () => {
  const scene = () => snowScene(RADIUS, [HOUSE]);
  const { props } = snowSheets(scene());
  assert.ok(props.some(({ type }) => type === 'snowman'));
  assert.deepEqual(snowSheets(scene()).props, props);
  for (const { x, y, z } of props) {
    assert.ok(Math.hypot(x, y) < RADIUS && !(x > -5 && x < 30 && y > -5 && y < 30));
    assert.ok(z > 0);
  }
});
