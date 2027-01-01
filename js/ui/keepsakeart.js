import { svgNode } from './svgkit.js';
import { burstShape } from './burst.js';
import { sketchRng } from '../core/sketch.js';

// Badge keepsakes that are neither ink, wax, paper sticker nor pin: a party ticket stub and two cornerstone plaques
const TICKET = { left: 5, top: 30, right: 115, bottom: 90, stub: 86, notch: 5, tooth: 3.1 }; // stub outline, units
const TICKET_PAPER = ['#fbf3df', '#efe0bd']; // card stock, light to shade
const TICKET_INK = '#7a2f86'; // plum print
const FOIL = ['#fff3c0', '#e3b341', '#a8741a', '#f3d479', '#8a5b10']; // gold foil bands
const CONFETTI = ['#d4458a', '#2f8fc4', '#3f9a5c', '#e0632f', '#7a2f86', '#e3b341']; // printed confetti
const CONFETTI_COUNT = 30; // pieces on the ticket
const PLAQUE = { left: 5, top: 25, right: 115, bottom: 95, band: 7.5, screw: 2.9, inset: 13.2 }; // plaque outline, units
const BRONZE = ['#e0b583', '#b07a45', '#7d4f27', '#c8935a', '#6b4220']; // cast bronze, lit to dark
const BRONZE_FIELD = ['#a06c3b', '#80532b']; // sunk field behind the lettering
const ENAMEL = ['#e2a437', '#b97a0c', '#8f5c06']; // Landmark enamel: lit, body, shade
const RELIEF = ['#f5d5a6', '#4e2f14']; // lit and shaded edge of raised lettering
let made = 0; // ids for gradients and clips
const two = (value) => Math.round(value * 100) / 100;

function gradient(defs, id, colours, [x1, y1, x2, y2]) {
  const fill = svgNode('linearGradient', { id, x1, y1, x2, y2, gradientUnits: 'userSpaceOnUse' });
  colours.forEach((colour, index) => fill.append(svgNode('stop', { offset: two(index / (colours.length - 1)), 'stop-color': colour })));
  defs.append(fill);
  return `url(#${id})`;
}
const words = (text, x, y, size, fill, more = {}) => svgNode('text', { x, y, 'font-size': size, 'text-anchor': 'middle', fill, stroke: 'none', class: 'keepsake-words', ...more }, text);

// Ticket outline: round notches at the stub line, a torn perforation down the right edge
function ticketPath() {
  const { left, top, right, bottom, stub, notch, tooth } = TICKET;
  let d = `M${left} ${top}H${stub - notch}A${notch} ${notch} 0 0 0 ${stub + notch} ${top}H${right}`;
  const teeth = Math.round((bottom - top) / (tooth * 2));
  const step = (bottom - top) / teeth;
  for (let index = 0; index < teeth; index++) {
    const ragged = [0, 0.9, -0.5, 1.4, 0.3, -0.8][index % 6];
    const y = top + index * step;
    d += `L${two(right + ragged)} ${two(y + step * 0.2)}A${two(step * 0.3)} ${two(step * 0.3)} 0 0 0 ${two(right + ragged * 0.6)} ${two(y + step * 0.8)}L${two(right + ragged * 0.4)} ${two(y + step)}`;
  }
  return `${d}L${right} ${bottom}H${stub + notch}A${notch} ${notch} 0 0 0 ${stub - notch} ${bottom}H${left}Z`;
}

function ticket(group, defs, small) {
  const key = `keepsake-${++made}`;
  const { left, top, right, bottom, stub } = TICKET;
  const paper = gradient(defs, `${key}-paper`, TICKET_PAPER, [left, top, right, bottom]);
  const foil = gradient(defs, `${key}-foil`, FOIL, [left, top, right, bottom + 20]);
  const outline = ticketPath();
  group.append(svgNode('path', { d: outline, fill: paper, stroke: '#b79c64', 'stroke-width': 0.7 }));
  if (small) {
    group.append(svgNode('path', { d: `M${stub} ${top + 8}V${bottom - 8}`, stroke: TICKET_INK, 'stroke-width': 3, 'stroke-dasharray': '6 5' }), words('27', 45, 76, 42, TICKET_INK));
    return;
  }
  const clip = svgNode('clipPath', { id: `${key}-clip` });
  clip.append(svgNode('path', { d: outline }));
  defs.append(clip);
  const print = svgNode('g', { 'clip-path': `url(#${key}-clip)` });
  // Confetti round the edges, clear of the words
  const rng = sketchRng('new-year-confetti');
  for (let index = 0; index < CONFETTI_COUNT; index++) {
    const low = index % 2 === 0;
    const [x, y] = [rng.range(left + 2, right - 2), low ? rng.range(bottom - 10, bottom - 1) : rng.range(top + 1, top + 10)];
    const colour = CONFETTI[index % CONFETTI.length];
    const turn = Math.round(rng.range(0, 180));
    print.append(index % 3 === 0 ? svgNode('circle', { cx: two(x), cy: two(y), r: two(rng.range(0.8, 1.4)), fill: colour, stroke: 'none' }) : svgNode('rect', { x: -1.5, y: -0.65, width: 3, height: 1.3, fill: colour, stroke: 'none', transform: `translate(${two(x)} ${two(y)}) rotate(${turn})` }));
  }
  group.append(print);
  // A foil frame, a foil burst and the words
  group.append(svgNode('rect', { x: left + 4, y: top + 11.5, width: stub - left - 11, height: bottom - top - 23, rx: 2, fill: '#fffaf0', 'fill-opacity': 0.75, stroke: foil, 'stroke-width': 1.5 }));
  const centre = (left + 4 + stub - 7) / 2;
  group.append(words('ADMIT ONE', centre, 52.5, 11, TICKET_INK, { textLength: 60, lengthAdjust: 'spacingAndGlyphs' }), svgNode('path', { d: `M${centre - 31} 56.5H${centre + 31}`, stroke: foil, 'stroke-width': 1.1 }), words('NEW YEAR', centre, 66, 9, '#a5247c', { textLength: 50, lengthAdjust: 'spacingAndGlyphs' }), words('2027', centre, 76, 11, foil, { textLength: 34, lengthAdjust: 'spacingAndGlyphs', stroke: '#8a5b10', 'stroke-width': 0.3 }));
  group.append(svgNode('path', { d: `M${stub} ${top + 7}V${bottom - 7}`, stroke: '#a58a55', 'stroke-width': 1, 'stroke-dasharray': '2.4 2.4', fill: 'none' }));
  const burst = burstShape(stub + 14.5, 52, 11);
  group.append(svgNode('path', { d: burst.d, stroke: foil, 'stroke-width': 1.9, 'stroke-linecap': 'round', fill: 'none' }));
  for (const [x, y] of burst.dots) group.append(svgNode('circle', { cx: x, cy: y, r: 1.2, fill: foil, stroke: 'none' }));
  group.append(words('No. 27', stub + 14.5, 77, 7, TICKET_INK));
}

// Plaque outline: the module's has square corners, the resident's has scooped ones
function plaquePath(inset, scoop) {
  const [l, t, r, b] = [PLAQUE.left + inset, PLAQUE.top + inset, PLAQUE.right - inset, PLAQUE.bottom - inset];
  const c = scoop ? 6.5 : 2;
  const sweep = scoop ? 0 : 1;
  const arc = (x, y) => `A${c} ${c} 0 0 ${sweep} ${x} ${y}`;
  return `M${l + c} ${t}H${r - c}${arc(r, t + c)}V${b - c}${arc(r - c, b)}H${l + c}${arc(l, b - c)}V${t + c}${arc(l + c, t)}Z`;
}

// Raised metal: a dark edge below, a lit edge above, the metal face on top
function raised(make, face) {
  return [[0.55, 0.65, RELIEF[1]], [-0.4, -0.45, RELIEF[0]], [0, 0, face]].map(([dx, dy, colour]) => {
    const layer = svgNode('g', { transform: `translate(${dx} ${dy})`, fill: colour, stroke: colour });
    layer.append(...make(colour));
    return layer;
  });
}

const buildingIcon = (x, y) => () => [
  svgNode('path', { d: `M${x - 11} ${y + 13}V${y - 3}H${x - 4}V${y - 14}H${x + 6}V${y - 7}H${x + 11}V${y + 13}ZM${x - 1.5} ${y - 11}v3h5v-3ZM${x - 1.5} ${y - 5}v3h5v-3ZM${x - 1.5} ${y + 1}v3h5v-3ZM${x - 8.5} ${y + 1}v3h2.6v-3ZM${x - 1.5} ${y + 7}v6h5v-6Z`, 'fill-rule': 'evenodd', stroke: 'none' }),
  svgNode('path', { d: `M${x - 13} ${y + 14.5}H${x + 13}`, 'stroke-width': 2, fill: 'none' }),
];
const figureIcon = (x, y) => () => [
  svgNode('circle', { cx: x, cy: y - 6.5, r: 7, stroke: 'none' }),
  svgNode('path', { d: `M${x - 6} ${y + 2}H${x + 6}L${x + 4.6} ${y + 14}H${x - 4.6}Z`, 'stroke-width': 1, 'stroke-linejoin': 'round' }),
  svgNode('circle', { cx: x - 9.8, cy: y + 6, r: 2, stroke: 'none' }), svgNode('circle', { cx: x + 9.8, cy: y + 6, r: 2, stroke: 'none' }),
];

const plaque = ({ scoop, icon, iconX, textX, last }) => (group, defs, small) => {
  const key = `keepsake-${++made}`;
  const { left, top, right, bottom, band, inset, screw } = PLAQUE;
  const metal = gradient(defs, `${key}-metal`, BRONZE, [left, top, right, bottom]);
  const field = gradient(defs, `${key}-field`, BRONZE_FIELD, [0, top, 0, bottom]);
  const enamel = gradient(defs, `${key}-enamel`, ENAMEL, [left, top, right, bottom]);
  group.append(
    svgNode('path', { d: plaquePath(0, scoop), fill: metal, stroke: BRONZE[4], 'stroke-width': 0.8 }),
    svgNode('path', { d: plaquePath(2, scoop), fill: enamel, stroke: RELIEF[1], 'stroke-width': 0.5 }),
    svgNode('path', { d: plaquePath(band, scoop), fill: metal, stroke: RELIEF[1], 'stroke-width': 0.5 }),
    svgNode('path', { d: plaquePath(band + 1.5, scoop), fill: field, stroke: 'none' }),
  );
  if (small) {
    const mark = svgNode('g', { transform: 'translate(60 60) scale(1.5)', fill: RELIEF[0], stroke: RELIEF[0] });
    mark.append(...icon(0, 0)());
    group.append(mark);
    return;
  }
  // Four screw heads, each slot turned its own way
  [[left + inset, top + inset, 35], [right - inset, top + inset, -20], [right - inset, bottom - inset, 70], [left + inset, bottom - inset, 5]].forEach(([x, y, turn]) => {
    group.append(svgNode('circle', { cx: x + 0.4, cy: y + 0.5, r: screw, fill: RELIEF[1], stroke: 'none' }), svgNode('circle', { cx: x, cy: y, r: screw, fill: metal, stroke: RELIEF[1], 'stroke-width': 0.4 }), svgNode('path', { d: `M${-screw + 0.6} 0H${screw - 0.6}`, stroke: RELIEF[1], 'stroke-width': 0.9, transform: `translate(${x} ${y}) rotate(${turn})` }));
  });
  const face = '#d9a56c';
  group.append(...raised(icon(iconX, 60), face));
  for (const [text, y, size, wide] of [['FIRST', 48, 10.5, 27], ['LANDMARK', 61.5, 12.5, 52], [last, 74.5, 10.5, last.length * 5.6]]) group.append(...raised((colour) => [words(text, textX, y, size, colour, { textLength: wide, lengthAdjust: 'spacingAndGlyphs' })], face));
};

export const KEEPSAKE_ART = {
  'new-year-27': ticket,
  'first-landmark-module': plaque({ scoop: false, icon: buildingIcon, iconX: 32, textX: 75, last: 'MODULE' }),
  'first-landmark-resident': plaque({ scoop: true, icon: figureIcon, iconX: 88, textX: 46, last: 'RESIDENT' }),
};
