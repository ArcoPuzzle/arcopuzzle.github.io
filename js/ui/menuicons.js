import { COPY } from './copy.js';
import { svgNode, draw, gradient, uniqueId } from './svgkit.js';
import { snowflakePath } from './snowflake.js';
import { lightString } from './festivelights.js';

// The main menu's two side icons: a fan of Collection cards and the Events magazine
const VIEW = [200, 190]; // drawing box of both icons
const CARD = [78, 112]; // one card in the fan
const PAGE = [116, 154]; // the magazine's cover
const PAGE_AT = [42, 18]; // cover's corner in the box
const LEAD = 6.4; // gap between scribbled lines of text

// A line of text as a pencil scribble
export function scribble(x, y, width, seed = 1, height = 1.5) {
  const steps = Math.max(3, Math.round(width / 4.5));
  let d = `M${x} ${y}`;
  for (let step = 1; step <= steps; step++) {
    const at = x + (width * step) / steps;
    d += `Q${(at - width / steps / 2).toFixed(1)} ${(y + (((step * 7 + seed * 3) % 5) / 2 - 1) * height * (step % 2 ? 1 : -1)).toFixed(1)} ${at.toFixed(1)} ${(y + ((step * 5 + seed) % 3) * 0.3).toFixed(1)}`;
  }
  return d;
}

// Rows of scribble, the last one shorter
const scribbles = (x, y, width, rows, seed, lead = LEAD) => Array.from({ length: rows }, (unused, row) => scribble(x, y + row * lead, row === rows - 1 ? width * 0.62 : width, seed + row));
const inkLines = (paths, stroke = '#55575c', width = 0.9) => paths.map((d) => ['path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round' }]);

function cardBase(name, tint, at) {
  const [width, height] = CARD;
  return draw(svgNode('g', { class: `fan-card is-${name}`, style: `--at:${at}` }), [
    ['rect', { class: 'fan-glow', x: -4, y: -4, width: width + 8, height: height + 8, rx: 7 }],
    ['rect', { class: 'fan-shadow', x: 1, y: 3, width, height, rx: 4 }],
    ['rect', { x: 0, y: 0, width, height, rx: 4, fill: tint, stroke: '#1d1e20', 'stroke-width': 1.6 }],
  ]);
}

// The resident ID card: head band, photo of a peg figure, name lines, stamp and machine line
function residentCard(at) {
  return draw(cardBase('resident', '#f7f3e6', at), [
    ['rect', { x: 1, y: 1, width: 76, height: 13, fill: '#2346c7' }],
    ['text', { x: 6, y: 10.6, class: 'fan-title', fill: '#ffffff' }, COPY.fanResident],
    ['rect', { x: 7, y: 20, width: 36, height: 46, fill: '#d9dfe6', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['path', { d: 'M12 66V54Q12 46 25 46Q38 46 38 54V66Z', fill: '#c8553d', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['circle', { cx: 25, cy: 36, r: 9.4, fill: '#e8c9a4', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['path', { d: 'M16 33Q25 21 34 33Q25 29 16 33Z', fill: '#3a2c22' }],
    ['path', { d: 'M22 37v1M28 37v1M22.5 41Q25 42.6 27.5 41', stroke: '#1d1e20', 'stroke-width': 1, fill: 'none', 'stroke-linecap': 'round' }],
    ...inkLines(scribbles(48, 25, 23, 5, 2, 8)),
    ['g', { transform: 'rotate(-14 57 78)', opacity: 0.8 }, [
      ['circle', { cx: 57, cy: 78, r: 11, fill: 'none', stroke: '#b3322d', 'stroke-width': 1.5 }],
      ['circle', { cx: 57, cy: 78, r: 7.6, fill: 'none', stroke: '#b3322d', 'stroke-width': 0.8 }],
    ]],
    ['path', { d: 'M9 80q4 -9 8 0t8 -2t9 1', fill: 'none', stroke: '#24309a', 'stroke-width': 1.3, 'stroke-linecap': 'round' }],
    ['path', { d: 'M7 98H71M7 104H71', stroke: '#1d1e20', 'stroke-width': 2.4, 'stroke-dasharray': '2.2 1.5 4 1.2 1.4 1.8', opacity: 0.7 }],
  ]);
}

// The module card: rarity tag, an isometric concrete block, name and cost
function moduleCard(at) {
  return draw(cardBase('module', '#fbfaf7', at), [
    ['rect', { x: 6, y: 6, width: 30, height: 9, rx: 1.5, fill: '#2346c7' }],
    ...inkLines([scribble(10, 10.6, 21, 3, 1)], '#ffffff', 1),
    ['rect', { x: 6, y: 19, width: 66, height: 55, fill: '#e7e4dc' }],
    ['path', { d: 'M39 25L64 37V56L39 69L14 56V37Z', fill: '#b9b6ae', stroke: '#1d1e20', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M39 25L64 37L39 49L14 37Z', fill: '#dedbd3', stroke: '#1d1e20', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M39 49V69L64 56V37Z', fill: '#97948c', stroke: '#1d1e20', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M19 43l6 3v7l-6 -3zM29 48l6 3v7l-6 -3z', fill: '#ffd98f', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['path', { d: 'M44 52l6 -3v7l-6 3zM54 47l6 -3v7l-6 3z', fill: '#3c4650', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['text', { x: 6, y: 86, class: 'fan-title', fill: '#1d1e20' }, COPY.fanModule],
    ...inkLines(scribbles(6, 94, 40, 2, 5, 7)),
    ['path', { d: 'M56 94h15v9h-15zM56 98.5h15M63 94v4.5M59.5 98.5v4.5', fill: '#c8674a', stroke: '#1d1e20', 'stroke-width': 0.9 }],
  ]);
}

// The seed packet: crimped paper, a drawn plant, tier dots
function seedCard(at) {
  const card = cardBase('seed', '#f1e4c2', at);
  return draw(card, [
    ['path', { d: 'M1 12H77', stroke: '#1d1e20', 'stroke-width': 1, 'stroke-dasharray': '3 2' }],
    ['rect', { x: 9, y: 19, width: 60, height: 62, rx: 30, fill: '#fbf6e6', stroke: '#1d1e20', 'stroke-width': 1.1 }],
    ['path', { d: 'M39 76C38 62 41 52 39 34', fill: 'none', stroke: '#3c7a46', 'stroke-width': 2.6, 'stroke-linecap': 'round' }],
    ['path', { d: 'M39 62C28 62 23 54 22 47C32 47 38 53 39 62ZM40 54C50 53 55 46 56 39C46 39 41 45 40 54Z', fill: '#5fa562', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['path', { d: 'M39 34C32 33 32 24 39 22C46 24 46 33 39 34Z', fill: '#d0453a', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['text', { x: 39, y: 92, class: 'fan-title', fill: '#1d1e20', 'text-anchor': 'middle' }, COPY.fanSeed],
    ...[27, 35, 43, 51].map((x, index) => ['circle', { cx: x, cy: 101, r: 2.3, fill: index < 2 ? '#1d1e20' : 'none', stroke: '#1d1e20', 'stroke-width': 1 }]),
  ]);
}

// Three overlapping cards; hover spreads them and lights their edges
export function cardFan() {
  const svg = svgNode('svg', { class: 'side-art card-fan', viewBox: `0 0 ${VIEW[0]} ${VIEW[1]}`, 'aria-hidden': 'true' });
  svg.append(residentCard(0), seedCard(2), moduleCard(1));
  return svg;
}

// Plain edition: newsprint, a masthead, a drawn building and scribbled columns
function plainCover(cover) {
  const [width, height] = PAGE;
  draw(cover, [
    ['rect', { width, height, fill: '#efece2', stroke: '#1d1e20', 'stroke-width': 1.6 }],
    ['text', { x: width / 2, y: 26, class: 'cover-title', 'text-anchor': 'middle', fill: '#1d1e20' }, COPY.titleEvents],
    ['path', { d: `M8 32H${width - 8}M8 34.6H${width - 8}`, stroke: '#1d1e20', 'stroke-width': 1 }],
    ...inkLines([scribble(8, 41, 30, 4, 1), scribble(74, 41, 34, 6, 1)]),
    ['rect', { x: 8, y: 47, width: 62, height: 58, fill: '#dcd8cb', stroke: '#1d1e20', 'stroke-width': 1 }],
    ['path', { d: 'M16 105V70h15v-13h20v22h12v26M16 82h15M31 70h20M31 86h20M51 92h12M22 88v8M37 63h8M37 76h8M37 92h8M56 98h3', fill: 'none', stroke: '#1d1e20', 'stroke-width': 1.3 }],
    ...inkLines(scribbles(76, 51, 32, 9, 3)),
    ...inkLines(scribbles(8, 114, 45, 6, 8)),
    ...inkLines(scribbles(61, 114, 47, 6, 2)),
  ]);
}

// Frost Line edition: blue, a snowed-in house and tree at night, lights wrapped round it
function frostCover(cover, defs) {
  const [width, height] = PAGE;
  const sky = uniqueId('cover-sky');
  defs.append(gradient(sky, [[0, '#17375c'], [0.62, '#3f78a8'], [1, '#a9cfe8']]));
  draw(cover, [
    ['rect', { width, height, fill: `url(#${sky})`, stroke: '#0f2540', 'stroke-width': 1.6 }],
    ['text', { x: width / 2, y: 24, class: 'cover-title is-frost', 'text-anchor': 'middle', fill: '#f3fbff' }, COPY.frostFileName],
    ['text', { x: width / 2, y: 34, class: 'cover-edition', 'text-anchor': 'middle', fill: '#cfe8f7' }, COPY.titleFrostNote],
    ['circle', { cx: 91, cy: 53, r: 8.5, fill: '#fdf6dd' }],
    ['path', { d: snowflakePath(22, 54, 8), stroke: '#dff1fb', 'stroke-width': 1.1, 'stroke-linecap': 'round', fill: 'none' }],
    ['path', { d: `M1 113Q30 98 62 108T${width - 1} 104V${height - 1}H1Z`, fill: '#eef7fc' }],
    ['path', { d: 'M52 108V84L71 69L90 84V108Z', fill: '#6b3b2a', stroke: '#0f2540', 'stroke-width': 1 }],
    ['path', { d: 'M47 87L71 66L95 87L91 90L71 73L51 90Z', fill: '#ffffff', stroke: '#0f2540', 'stroke-width': 1, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M58 89h9v9h-9zM75 89h8v19h-8z', fill: '#ffd06a', stroke: '#0f2540', 'stroke-width': 0.9 }],
    ['path', { d: 'M28 70L40 88H34L45 101H11L22 88H16Z', fill: '#1f5a43', stroke: '#0f2540', 'stroke-width': 1, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M28 70l5 8q-5 3 -10 0zM18 97q10 5 20 0', fill: '#ffffff', stroke: '#ffffff', 'stroke-width': 1.4 }],
    ['path', { d: 'M25 101h6v7h-6z', fill: '#4b2f20' }],
    ['path', { d: 'M28 62l2 4.4l4.6 .4l-3.5 3l1.1 4.6l-4.2 -2.5l-4.2 2.5l1.1 -4.6l-3.5 -3l4.6 -.4z', fill: '#ffd34d' }],
    ...inkLines(scribbles(9, 124, 45, 4, 3), '#38668f'),
    ...inkLines(scribbles(62, 124, 46, 4, 7), '#38668f'),
  ]);
  cover.append(lightString([[-3, 46, width + 3, 58, 7, 7], [-3, 104, width + 3, 118, 7, 7]], 7));
}

// The Events magazine; frost switches to the Frost Line edition
export function eventsMagazine(frost = false) {
  const [width, height] = PAGE;
  const svg = svgNode('svg', { class: `side-art events-magazine${frost ? ' is-frost' : ''}`, viewBox: `0 0 ${VIEW[0]} ${VIEW[1]}`, 'aria-hidden': 'true' });
  const defs = svgNode('defs');
  const body = svgNode('g', { class: 'magazine-body' });
  const page = svgNode('g', { transform: `translate(${PAGE_AT[0]} ${PAGE_AT[1]}) rotate(4 ${width / 2} ${height / 2})` });
  draw(page, [
    ['rect', { class: 'fan-shadow', x: 2, y: 5, width: width + 4, height, rx: 1 }],
    ['path', { d: `M${width} 2l5 3v${height - 1}l-5 -3zM1 ${height}l5 4h${width - 1}l-5 -4z`, fill: '#d2cdbf', stroke: '#1d1e20', 'stroke-width': 1 }],
  ]);
  const cover = svgNode('g');
  if (frost) frostCover(cover, defs);
  else plainCover(cover);
  page.append(cover);
  body.append(page);
  svg.append(defs, body);
  return svg;
}
