import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTIVE_MODULES } from '../js/config.js';
import { meshKey } from '../js/core/amenityfit.js';
import { createDeskPictures } from '../js/ui/deskpictures.js';

test('every festive module picture finds the part that was built for it', async () => {
  const built = new Set();
  const missed = [];
  const pictures = createDeskPictures({
    prepare: async (variants) => variants.forEach((variant) => built.add(meshKey(variant))),
    partOf: (key) => {
      if (!built.has(key)) missed.push(key);
      return undefined;
    },
  });
  await Promise.all(Object.keys(FESTIVE_MODULES).map((fv) => pictures.module(fv)));
  assert.ok(built.size > 0);
  assert.deepEqual(missed, []);
});
