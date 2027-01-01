import { COPY } from './copy.js';
import { NEW_YEAR } from '../config.js';
import { node, svgNode } from './svgkit.js';
import { burstShape } from './burst.js';
import { extraSpots, EXTRA_AREA } from '../core/residentid.js';

// Extra passport stamps on the ID card: placement and ink rules are in CODEMAP.md, STAMPS
const GHOST_DOG_PATH = 'M4 18V11L2 6.5L5.5 9H14L16 3L18.5 4.5L22 5L24.5 8L22.5 10H19L17.5 12.5V18H15V14H7V18Z'; // a small dog in outline, units
const ROUND = 100; // round stamp view box, units
const ROUND_RINGS = [[46, 3.4], [40, 1.3]]; // ring radius and line weight, units
const BURST_AT = [50, 29, 14]; // firework centre and reach, units
const GHOST_BOX = [84, 44]; // ghost dog stamp view box, units
const PRESS_SHIFT = 1.7; // faint second edge of a double press, units
const two = (value) => Math.round(value * 100) / 100;

const word = (text, x, y, size, length = null) => {
  const line = svgNode('text', { x, y, 'font-size': size, 'text-anchor': 'middle', ...(length ? { textLength: length, lengthAdjust: 'spacingAndGlyphs' } : {}) });
  line.textContent = text;
  return line;
};

// Round New Year stamp: a firework over two lines
function drawNewYear() {
  const art = ROUND_RINGS.map(([r, width]) => svgNode('circle', { cx: ROUND / 2, cy: ROUND / 2, r, fill: 'none', 'stroke-width': width }));
  const burst = burstShape(...BURST_AT);
  art.push(svgNode('path', { d: burst.d, fill: 'none', 'stroke-width': 2, 'stroke-linecap': 'round' }));
  for (const [x, y] of burst.dots) art.push(svgNode('circle', { class: 'is-solid', cx: x, cy: y, r: burst.r * 1.2 }));
  const [first, second] = COPY.newYearStamp;
  return [...art, word(first, 50, 61, 16, 66), word(second, 50, 80, 19, 42)];
}

// Small boxed Ghost dog stamp: the dog in dashes, its name on two lines
function drawGhostDog() {
  const [width, height] = GHOST_BOX;
  const dog = svgNode('g', { transform: 'translate(7 9) scale(1.25)' });
  dog.append(svgNode('path', { d: GHOST_DOG_PATH, fill: 'none', 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': '3 1.8' }), svgNode('circle', { class: 'is-solid', cx: 19.4, cy: 6.4, r: 1 }));
  const words = COPY.ghostDogStamp.split(' ');
  return [
    svgNode('rect', { x: 2, y: 2, width: width - 4, height: height - 4, rx: 4, fill: 'none', 'stroke-width': 2.4 }),
    svgNode('rect', { x: 5.5, y: 5.5, width: width - 11, height: height - 11, rx: 2, fill: 'none', 'stroke-width': 0.9 }),
    dog, word(words[0], 59, 21, 14, 34), word(words.slice(1).join(' '), 59, 35, 14, 22),
  ];
}

// Every extra stamp: when it is on a card, its size in px, view box, drawing and note
export const EXTRA_STAMPS = [
  { id: 'ghostdog', on: (record) => !!record.ghostDog, size: [84, 44], view: GHOST_BOX, draw: drawGhostDog, name: () => COPY.ghostDogStamp, tip: () => COPY.ghostDogTip },
  { id: 'newyear27', on: (record) => record.edition === NEW_YEAR.edition, size: [66, 66], round: true, view: [ROUND, ROUND], draw: drawNewYear, name: () => COPY.newYearStamp.join(' '), tip: () => COPY.newYearStampTip },
];

// A length as a share of the stamp area, so stamps shrink with it
const shareOf = (lengths, axis) => `${two((lengths[axis] / EXTRA_AREA[axis]) * 100)}%`;

// Ink drops outside a stamp's edge; scale: view units per px
export const splatEls = (splats, scale) => splats.map(({ x, y, r, long, way }) => svgNode('ellipse', { class: 'rid-splat', cx: two(x * scale), cy: two(y * scale), rx: two(long * scale), ry: two(r * scale), transform: `rotate(${way} ${two(x * scale)} ${two(y * scale)})` }));

// One stamp: a faint second press, the ink with worn patches, stray dots and drops round it
function stampEl(stamp, spot, key) {
  const [width, height] = stamp.view;
  const holder = node('span', 'rid-extra');
  holder.dataset.extra = stamp.id;
  for (const [name, value] of Object.entries({ '--at-x': shareOf(spot.at, 0), '--at-y': shareOf(spot.at, 1), '--turn': `${spot.turn}deg`, '--wide': shareOf(stamp.size, 0), '--tall': shareOf(stamp.size, 1) })) holder.style.setProperty(name, String(value));
  holder.tabIndex = 0;
  holder.setAttribute('role', 'note');
  holder.setAttribute('aria-label', `${stamp.name()}. ${stamp.tip()}`);
  const svg = svgNode('svg', { class: 'rid-extra-ink', viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
  const maskId = `rid-extra-${stamp.id}-${key}`;
  const mask = svgNode('mask', { id: maskId, maskUnits: 'userSpaceOnUse', x: -6, y: -6, width: width + 12, height: height + 12 });
  mask.append(svgNode('rect', { x: -6, y: -6, width: width + 12, height: height + 12, fill: '#fff' }));
  for (const patch of spot.faded) mask.append(svgNode('ellipse', { cx: two(patch.x * width), cy: two(patch.y * height), rx: two(patch.rx * width), ry: two(patch.ry * height), fill: '#000', opacity: patch.lost }));
  const defs = svgNode('defs');
  defs.append(mask);
  const ghost = svgNode('g', { class: 'rid-extra-press', transform: `translate(${two(Math.cos(spot.slip) * PRESS_SHIFT)} ${two(Math.sin(spot.slip) * PRESS_SHIFT)})` });
  ghost.append(stamp.draw()[0]);
  const ink = svgNode('g', { mask: `url(#${maskId})` });
  ink.append(...stamp.draw());
  svg.append(defs, ghost, ink);
  for (const dot of spot.dots) svg.append(svgNode('circle', { class: 'is-solid', cx: two(dot.x * width), cy: two(dot.y * height), r: dot.r }));
  svg.append(...splatEls(spot.splats, width / stamp.size[0]));
  holder.append(svg, node('span', 'rid-extra-tip', stamp.tip()));
  return holder;
}

// The card's extra stamps, piled on the office stamp in the bottom-right corner, or null
export function extraStamps(record) {
  const worn = EXTRA_STAMPS.filter((stamp) => stamp.on(record));
  if (worn.length === 0) return null;
  const area = node('div', 'rid-extras');
  const spots = extraSpots(record.looks, worn);
  worn.forEach((stamp, index) => area.append(stampEl(stamp, spots[index], record.looks)));
  return area;
}
