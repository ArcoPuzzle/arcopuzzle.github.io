import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';

installFakeDom();

const { extraSpots, officeSpot, officeSplats, stampOverlap, EXTRA_AREA, EXTRA_OVERLAP, OFFICE_STAMP, OFFICE_SLACK, STAMP_TURN_DEG } = await import('../js/core/residentid.js');
const { extraStamps, EXTRA_STAMPS } = await import('../js/ui/cardstamps.js');
const { COPY } = await import('../js/ui/copy.js');
const { NEW_YEAR } = await import('../js/config.js');

const LOOKS = Array.from({ length: 400 }, (unused, index) => index * 104729 + 3);
const THREE = [...EXTRA_STAMPS, { id: 'later', size: [66, 44] }];

test('extra stamps stay in their area, turned apart, and barely overlap', () => {
  for (const looks of LOOKS) {
    const spots = extraSpots(looks, EXTRA_STAMPS);
    for (const spot of spots) {
      assert.ok(spot.turn >= STAMP_TURN_DEG[0] && spot.turn <= STAMP_TURN_DEG[1]);
      for (const axis of [0, 1]) assert.ok(spot.at[axis] >= 0 && spot.at[axis] + spot.size[axis] <= EXTRA_AREA[axis] + 1e-9);
    }
    assert.notEqual(spots[0].turn, spots[1].turn);
    const pile = [officeSpot(looks), ...spots];
    for (const [first, second] of [[0, 1], [0, 2], [1, 2]]) assert.ok(stampOverlap(pile[first], pile[second]) <= EXTRA_OVERLAP + 1e-9);
    for (let index = 1; index < pile.length; index++) assert.ok(pile.slice(0, index).some((other) => stampOverlap(pile[index], other) > 0), 'crammed onto the pile');
  }
});

test('the same resident keeps their stamps; others get other spots; a third stamp joins the pile', () => {
  assert.deepEqual(extraSpots(77, EXTRA_STAMPS), extraSpots(77, EXTRA_STAMPS));
  assert.ok(new Set(LOOKS.map((looks) => JSON.stringify(extraSpots(looks, EXTRA_STAMPS).map((spot) => [...spot.at, spot.turn])))).size > 390);
  for (const looks of LOOKS) assert.deepEqual(extraSpots(looks, THREE).slice(0, 2), extraSpots(looks, EXTRA_STAMPS));
});

test('a card shows its own stamps with their notes, and none without', () => {
  assert.equal(extraStamps({ looks: 5 }), null);
  const both = extraStamps({ looks: 5, ghostDog: true, edition: NEW_YEAR.edition });
  assert.deepEqual(both.children.map((stamp) => stamp.dataset.extra), ['ghostdog', 'newyear27']);
  assert.equal(both.children[1].querySelector('.rid-extra-tip').textContent, 'Issued during the New Year festivities of 2027.');
  assert.equal(both.children[0].querySelector('.rid-extra-tip').textContent, COPY.ghostDogTip);
});

// Ken, 0.5.32: ink splatter outside each stamp, and less overlap
test('every stamp throws ink outside its own edge, the same on every load', () => {
  const past = ({ x, y }, [width, height], round) => (round ? Math.hypot(x - width / 2, y - height / 2) > width / 2 : x < 0 || y < 0 || x > width || y > height);
  assert.ok(EXTRA_OVERLAP <= 0.15);
  for (const looks of LOOKS) {
    const drops = officeSplats(looks);
    assert.ok(drops.length >= 3 && drops.every((drop) => past(drop, [OFFICE_STAMP, OFFICE_STAMP], true)));
    extraSpots(looks, EXTRA_STAMPS).forEach((spot, index) => assert.ok(spot.splats.length >= 3 && spot.splats.every((drop) => past(drop, spot.size, EXTRA_STAMPS[index].round))));
  }
  assert.deepEqual(officeSplats(77), officeSplats(77));
});

// Ken, 0.5.31: all stamps in the bottom-right corner, the signature under the photo
test('the stamp corner is the same size in the drawing and the style sheet, with room kept under the fields', () => {
  const css = readFileSync(new URL('../css/arco.css', import.meta.url), 'utf8');
  for (const [name, px] of [['area-w', EXTRA_AREA[0]], ['area-h', EXTRA_AREA[1]], ['size', OFFICE_STAMP], ['slack', OFFICE_SLACK[0]], ['rise', OFFICE_SLACK[1]]]) assert.match(css, new RegExp(`--stamp-${name}: calc\\(${px} \\* var\\(--stamp-unit\\)\\)`));
  assert.match(css, /\.rid-extras \{[^}]*right: var\(--rid-pad\)/);
  assert.match(css, /\.rid-side \{[^}]*padding-bottom: calc\(var\(--stamp-area-h\)/);
  assert.match(css, /\.rid-sign \{[^}]*grid-column: 1;/);
});
