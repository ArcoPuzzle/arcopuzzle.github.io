import { COPY } from './copy.js';
import { svgNode, draw, gradient, uniqueId } from './svgkit.js';
import { snowflakePath } from './snowflake.js';
import { lightString } from './festivelights.js';

// The shelf's magazine files, drawn as lit boxes: Beta, the Frost Line in its ice, Competitions
const DEPTH = [30, 14]; // how far a file's side runs back: across and up
const FROST_LEAN = -5; // the ice holds the Frost Line file at this lean, degrees
const ICE = 'M20 236L58 224L92 231L131 220L176 229L214 219L246 233L257 268L250 309L261 344L247 376H13L5 341L14 304L6 266Z'; // the ice block's outline
const ICE_FACETS = ['M20 236L48 266L38 312L56 376', 'M48 266L92 252L131 220', 'M92 252L104 318L56 376', 'M176 229L168 270L214 288L246 233', 'M168 270L104 318L150 376', 'M214 288L226 338L261 344', 'M226 338L196 376'];
const ICE_BUBBLES = [[36, 340, 3], [78, 286, 2], [205, 316, 2.6], [184, 350, 1.8], [118, 344, 2.2], [232, 266, 2], [62, 256, 1.6]];

// Paper grain laid over a shape
function grain(defs, shape, strength) {
  const id = uniqueId('grain');
  const filter = svgNode('filter', { id, x: 0, y: 0, width: 1, height: 1 });
  draw(filter, [
    ['feTurbulence', { type: 'fractalNoise', baseFrequency: '0.55 0.9', numOctaves: 3, seed: 4 }],
    ['feColorMatrix', { values: `0 0 0 0 0.16 0 0 0 0 0.11 0 0 0 0 0.06 0 0 0 ${strength} ${-strength * 0.42}` }],
    ['feComposite', { in2: 'SourceGraphic', operator: 'in' }],
  ]);
  defs.append(filter);
  return ['path', { d: shape, fill: '#000000', filter: `url(#${id})` }];
}

// An open box file: front, right side, dark mouth with papers showing, lit from above
function boxFile(defs, { x, y, width, height, front, side, edge, papers = [], strength = 1.1 }) {
  const [dx, dy] = DEPTH;
  const [right, foot] = [x + width, y + height];
  const [face, flank, light] = [uniqueId('file-face'), uniqueId('file-side'), uniqueId('file-light')];
  defs.append(gradient(face, [[0, front[0]], [1, front[1]]]), gradient(flank, [[0, side[0]], [1, side[1]]]),
    gradient(light, [[0, '#ffe9bf', 0.5], [0.28, '#ffdfa8', 0.12], [0.55, '#000000', 0], [1, '#000000', 0.45]]));
  const frontShape = `M${x} ${y}H${right}V${foot}H${x}Z`;
  const sideShape = `M${right} ${y}L${right + dx} ${y - dy}V${foot - dy}L${right} ${foot}Z`;
  const group = svgNode('g');
  draw(group, [
    ['path', { d: `M${x} ${y}L${x + dx} ${y - dy}H${right + dx}L${right} ${y}Z`, fill: '#1a1512' }],
    ...papers.map(([across, rise, colour]) => ['path', { d: `M${x + across} ${y - 1}l${dx * 0.8} ${-dy * 0.8 - rise}h7l${-dx * 0.8} ${dy * 0.8 + rise}z`, fill: colour }]),
    ['path', { d: frontShape, fill: `url(#${face})` }],
    ['path', { d: sideShape, fill: `url(#${flank})` }],
    grain(defs, `${frontShape}${sideShape}`, strength),
    ['path', { d: `${frontShape}${sideShape}`, fill: `url(#${light})` }],
    ['path', { d: `M${x} ${y}H${right}L${right + dx} ${y - dy}M${right} ${y}V${foot}`, fill: 'none', stroke: edge, 'stroke-width': 1.4, 'stroke-linejoin': 'round', opacity: 0.8 }],
    ['circle', { cx: x + width / 2, cy: foot - 34, r: 9, fill: '#120e0b' }],
    ['circle', { cx: x + width / 2, cy: foot - 34, r: 10.4, fill: 'none', stroke: edge, 'stroke-width': 2.4, opacity: 0.85 }],
  ]);
  return group;
}

const art = (width, height, className) => {
  const svg = svgNode('svg', { class: `file-art ${className}`, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
  const defs = svgNode('defs');
  svg.append(defs);
  return { svg, defs };
};

// Beta: kraft board, a typed label and a red first edition stamp
export function betaFileArt() {
  const { svg, defs } = art(172, 340, 'is-beta');
  svg.append(boxFile(defs, { x: 6, y: 26, width: 126, height: 312, front: ['#c39a63', '#9a7443'], side: ['#8d6a3e', '#5f4526'], edge: '#e6c691', strength: 2.1, papers: [[14, 8, '#e9e2cf'], [34, 3, '#d8d0ba'], [58, 10, '#f2ecdc'], [88, 5, '#c9c0a8']] }));
  return { svg: draw(svg, [
    ['g', { transform: 'rotate(-0.8 69 98)' }, [
      ['rect', { x: 18, y: 70, width: 102, height: 58, fill: '#f6f0df', stroke: '#8a7a5c', 'stroke-width': 1 }],
      ['path', { d: 'M18 80H120', stroke: '#b3322d', 'stroke-width': 1 }],
      ['text', { x: 69, y: 105, class: 'file-typed', 'text-anchor': 'middle' }, COPY.betaFileLabel],
      ['path', { d: 'M28 116H110', stroke: '#8a7a5c', 'stroke-width': 0.8, 'stroke-dasharray': '1.5 2' }],
    ]],
    ['g', { transform: 'rotate(-13 69 190)', opacity: 0.88 }, [
      ['rect', { x: 20, y: 168, width: 98, height: 42, rx: 2, fill: 'none', stroke: '#a3241f', 'stroke-width': 3 }],
      ['rect', { x: 24, y: 172, width: 90, height: 34, rx: 1, fill: 'none', stroke: '#a3241f', 'stroke-width': 1 }],
      ['text', { x: 69, y: 187, class: 'file-stamp', 'text-anchor': 'middle' }, COPY.betaFileStamp.split(' ')[0]],
      ['text', { x: 69, y: 202, class: 'file-stamp', 'text-anchor': 'middle' }, COPY.betaFileStamp.split(' ').slice(1).join(' ')],
    ]],
  ]), defs };
}

// The Frost Line: a blue file leaning in a block of ice, one string of lights round it
export function frostFileArt() {
  const { svg, defs } = art(266, 384, 'is-frost');
  const file = (parent, shift = '') => {
    const lean = svgNode('g', { transform: `${shift}rotate(${FROST_LEAN} 130 360)` });
    lean.append(boxFile(defs, { x: 58, y: 24, width: 128, height: 326, front: ['#5f9cc9', '#23527c'], side: ['#2f618d', '#143555'], edge: '#cfe9f8', strength: 0.8, papers: [[12, 6, '#eaf4fa'], [34, 11, '#cfe3f1'], [60, 4, '#f6f3ea'], [86, 9, '#bfd9ea'], [104, 3, '#e6eef3']] }));
    parent.append(lean);
    return lean;
  };
  const [ice, inIce, sheen] = [uniqueId('ice'), uniqueId('ice-clip'), uniqueId('ice-sheen')];
  defs.append(gradient(ice, [[0, '#f2fbff', 0.82], [0.18, '#c5e4f4', 0.5], [0.6, '#7fb9da', 0.55], [1, '#2f6c96', 0.86]], { x2: 0.25 }), gradient(sheen, [[0, '#ffffff', 0.75], [0.35, '#ffffff', 0], [1, '#ffffff', 0.08]], { x2: 1 }));
  defs.append(draw(svgNode('clipPath', { id: inIce }), [['path', { d: ICE }]]));
  const lean = file(svg);
  // Label and lettering stand upright on the front
  draw(lean, [
    ['circle', { cx: 122, cy: 53, r: 18, fill: '#f4fbff', stroke: '#24435e', 'stroke-width': 1.4 }],
    ['path', { d: snowflakePath(122, 53, 13), fill: 'none', stroke: '#2f6fa8', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
    ['rect', { x: 68, y: 78, width: 108, height: 116, fill: '#f6fbfd', stroke: '#24435e', 'stroke-width': 1.4 }],
    ['rect', { x: 71.5, y: 81.5, width: 101, height: 109, fill: 'none', stroke: '#24435e', 'stroke-width': 0.7 }],
    ...COPY.frostFileName.split(' ').map((word, index) => ['text', { x: 122, y: [103, 138, 170][index], class: `file-title is-line-${index}`, 'text-anchor': 'middle' }, word]),
    ['text', { x: 122, y: 185, class: 'file-edition', 'text-anchor': 'middle' }, COPY.frostFileEdition],
  ]);
  // The frozen half seen a little out of place through the ice
  const held = svgNode('g', { 'clip-path': `url(#${inIce})` });
  draw(held, [['path', { d: ICE, fill: '#16344d' }]]);
  file(held, 'translate(5 3) ');
  svg.append(held);
  draw(svg, [
    ['path', { d: ICE, fill: `url(#${ice})`, stroke: '#d9f0fb', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }],
    ['path', { d: ICE, fill: `url(#${sheen})` }],
    ...ICE_FACETS.map((d, index) => ['path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': index % 2 ? 1 : 1.7, opacity: index % 2 ? 0.35 : 0.6, 'stroke-linejoin': 'round' }]),
    ['path', { d: 'M20 236L48 266L92 252L131 220L92 231L58 224Z', fill: '#ffffff', opacity: 0.45 }],
    ['path', { d: 'M176 229L168 270L214 288L246 233L214 219Z', fill: '#ffffff', opacity: 0.22 }],
    ...ICE_BUBBLES.map(([cx, cy, r]) => ['circle', { cx, cy, r, fill: 'none', stroke: '#ffffff', 'stroke-width': 0.9, opacity: 0.7 }]),
    ['path', { d: 'M20 236L58 224L92 231L131 220L176 229L214 219L246 233', fill: 'none', stroke: '#ffffff', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }],
  ]);
  svg.append(lightString([[47, 196, 217, 210, 9, 8]], 14));
  return { svg, defs };
}

// Competitions: grey board with a sticky note on it
export function competitionsFileArt() {
  const { svg, defs } = art(172, 270, 'is-competitions');
  svg.append(boxFile(defs, { x: 6, y: 24, width: 126, height: 244, front: ['#8d9094', '#5d6064'], side: ['#64676b', '#3c3e41'], edge: '#c5c8cb', strength: 1.2, papers: [[30, 2, '#cfcdc6']] }));
  const note = uniqueId('note');
  defs.append(gradient(note, [[0, '#ffe98a'], [0.75, '#f7d95c'], [1, '#e8c541']]));
  return { svg: draw(svg, [
    ['rect', { x: 16, y: 44, width: 106, height: 34, fill: '#eceae4', stroke: '#3c3e41', 'stroke-width': 1 }],
    ['text', { x: 69, y: 66, class: 'file-plain', 'text-anchor': 'middle' }, COPY.competitionsFile],
    ['g', { transform: 'rotate(5 72 122)' }, [
      ['path', { d: 'M36 92H112V160Q100 158 90 164H36Z', fill: 'rgba(0,0,0,0.35)', transform: 'translate(3 5)' }],
      ['path', { d: 'M36 92H112V156Q98 156 90 164H36Z', fill: `url(#${note})` }],
      ['path', { d: 'M90 164Q92 156 112 156Z', fill: '#cda92f' }],
      ['text', { x: 73, y: 122, class: 'file-note', 'text-anchor': 'middle' }, COPY.competitionsSoon.split(' ')[0]],
      ['text', { x: 73, y: 142, class: 'file-note', 'text-anchor': 'middle' }, COPY.competitionsSoon.split(' ').slice(1).join(' ')],
    ]],
  ]), defs };
}
