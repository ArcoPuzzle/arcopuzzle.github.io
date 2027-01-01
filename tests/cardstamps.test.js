import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';

installFakeDom();

const { extraSpots, stampOverlap, EXTRA_AREA, EXTRA_OVERLAP, STAMP_TURN_DEG } = await import('../js/core/residentid.js');
const { extraStamps, EXTRA_STAMPS } = await import('../js/ui/cardstamps.js');
const { COPY } = await import('../js/ui/copy.js');
const { NEW_YEAR } = await import('../js/config.js');

const LOOKS = Array.from({ length: 400 }, (unused, index) => index * 104729 + 3);
const THREE = [...EXTRA_STAMPS, { id: 'later', size: [66, 44] }];

test('extra stamps stay in their area, turned apart, and overlap by a third at most', () => {
  for (const looks of LOOKS) {
    const spots = extraSpots(looks, EXTRA_STAMPS);
    for (const spot of spots) {
      assert.ok(spot.turn >= STAMP_TURN_DEG[0] && spot.turn <= STAMP_TURN_DEG[1]);
      for (const axis of [0, 1]) assert.ok(spot.at[axis] >= 0 && spot.at[axis] + spot.size[axis] <= EXTRA_AREA[axis] + 1e-9);
    }
    assert.notEqual(spots[0].turn, spots[1].turn);
    assert.ok(stampOverlap(spots[0], spots[1]) <= EXTRA_OVERLAP + 1e-9);
  }
});

test('the same resident keeps their stamps; others get other spots; a third stamp joins the pile', () => {
  assert.deepEqual(extraSpots(77, EXTRA_STAMPS), extraSpots(77, EXTRA_STAMPS));
  assert.ok(new Set(LOOKS.map((looks) => JSON.stringify(extraSpots(looks, EXTRA_STAMPS).map((spot) => [spot.x, spot.y, spot.turn])))).size > 390);
  for (const looks of LOOKS) assert.deepEqual(extraSpots(looks, THREE).slice(0, 2), extraSpots(looks, EXTRA_STAMPS));
});

test('a card shows its own stamps with their notes, and none without', () => {
  assert.equal(extraStamps({ looks: 5 }), null);
  const both = extraStamps({ looks: 5, ghostDog: true, edition: NEW_YEAR.edition });
  assert.deepEqual(both.children.map((stamp) => stamp.dataset.extra), ['ghostdog', 'newyear27']);
  assert.equal(both.children[1].querySelector('.rid-extra-tip').textContent, 'Issued during the New Year festivities of 2027.');
  assert.equal(both.children[0].querySelector('.rid-extra-tip').textContent, COPY.ghostDogTip);
});
