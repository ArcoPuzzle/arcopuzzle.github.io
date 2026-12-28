import { COPY } from './copy.js';
import { svgNode, draw, gradient, uniqueId } from './svgkit.js';
import { snowflakePath } from './snowflake.js';
import { lightString } from './festivelights.js';

// The shelf's slanted magazine files, projected from real boxes: Beta, the Frost Line in its ice, Competitions
const FILE = { width: 124, front: 232, back: 340, depth: 100, slope: 0.72, board: 3.5 }; // front low, back tall; slope: share of the depth the side rises over
const RUN = [0.6, 0.27]; // how depth runs on the page: across and up
const PAGE = [190, 374]; // drawing box of a plain file
const FOOT = [3, 370]; // its front left corner on the shelf
const HOLE = [36, 9]; // finger hole: height and radius
const FROST_LEAN = -3; // the ice holds the Frost Line file at this lean, degrees
const FROST_PAGE = [222, 410]; // the frozen file's drawing box
const FROST_FOOT = [20, 392]; // where the frozen file's corner sits
const ICE_UNDER = 12; // ice below the file
const ICE_COAT = 8; // ice thickness round the file
const ICE_FRONT = [58, 47, 55, 41, 52, 46, 60]; // height of the ice along the front, left to right
const ICE_SIDE = [60, 48, 57, 44, 54]; // and back along the side
const ICE_BUBBLES = [[14, 22, 2.4], [39, 9, 1.6], [66, 27, 2], [97, 14, 2.6], [112, 34, 1.5]];
const LIGHTS_AT = [74, 70, 78]; // the string's height at the left edge, the corner and the far end

const at = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const shape = (points) => `M${points.map(at).join('L')}Z`;
// A box point (across, up, back) on the page
const placer = ([left, foot]) => (x, y, z) => [left + x + z * RUN[0], foot - y - z * RUN[1]];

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

// One paper or booklet standing in a file: its near edge, cover side and top, pages ruled on the edge
function sheet(place, { x, thick, top, from, to, tip = 0, cover, page }) {
  const low = FILE.front - 40;
  const lines = [];
  for (let leaf = 2; leaf < thick - 1; leaf += 2) lines.push(`M${at(place(x + leaf, low, from))}L${at(place(x + leaf + tip, top, from))}L${at(place(x + leaf + tip, top, to))}`);
  return ['g', {}, [
    ['path', { d: shape([place(x + thick, low, from), place(x + thick + tip, top, from), place(x + thick + tip, top, to), place(x + thick, low, to)]), fill: cover }],
    ['path', { d: shape([place(x + thick, low, from), place(x + thick + tip, top, from), place(x + thick + tip, top, to), place(x + thick, low, to)]), fill: '#000000', opacity: 0.16 }],
    ['path', { d: shape([place(x + tip, top, from), place(x + thick + tip, top, from), place(x + thick + tip, top, to), place(x + tip, top, to)]), fill: page }],
    ['path', { d: shape([place(x, low, from), place(x + thick, low, from), place(x + thick + tip, top, from), place(x + tip, top, from)]), fill: page }],
    ['path', { d: shape([place(x, low, from), place(x + thick, low, from), place(x + thick + tip, top, from), place(x + tip, top, from)]), fill: '#000000', opacity: 0.05 }],
    ['path', { d: lines.join(''), fill: 'none', stroke: '#000000', 'stroke-width': 0.5, opacity: 0.28 }],
  ]];
}

// A slanted magazine file with real walls: tall back, sides sloping to a low front, papers inside
// front, side, inner: [top, bottom] colours; edge: cut board; lit: how much lamp light lands on it
function boxFile(defs, { foot = FOOT, front, side, inner, edge, papers, strength = 1.1, lit = 1 }) {
  const place = placer(foot);
  const { width, front: low, back: tall, depth, slope, board } = FILE;
  const names = ['front', 'side', 'inner', 'glow', 'shade'].map((name) => uniqueId(`file-${name}`));
  const [face, flank, inside, glow, shade] = names;
  defs.append(gradient(face, [[0, front[0]], [1, front[1]]]), gradient(flank, [[0, side[0]], [1, side[1]]]), gradient(inside, [[0, inner[0]], [0.6, inner[1]]]),
    gradient(glow, [[0, '#fff0cc', 0.52 * lit], [0.35, '#ffdfa8', 0.2 * lit], [0.62, '#000000', 0.04], [1, '#000000', 0.5]], { x1: 0.2, x2: 0.45 }),
    gradient(shade, [[0, '#ffe2ae', 0.3 * lit], [0.34, '#000000', 0.12], [1, '#000000', 0.62]]));
  const rise = depth * slope;
  const wall = (x) => [place(x, 0, 0), place(x, low, 0), place(x, tall, rise), place(x, tall, depth), place(x, 0, depth)];
  // Cut edge of a side wall: up the slope, then level to the back
  const rim = (x) => [['path', { d: shape([place(x, low, 0), place(x + board, low, 0), place(x + board, tall, rise), place(x, tall, rise)]), fill: edge }], ['path', { d: shape([place(x, tall, rise), place(x + board, tall, rise), place(x + board, tall, depth), place(x, tall, depth)]), fill: edge }]];
  const frontShape = shape([place(0, 0, 0), place(width, 0, 0), place(width, low, 0), place(0, low, 0)]);
  const sideShape = shape(wall(width));
  const [holeX, holeY] = place(width / 2, HOLE[0], 0);
  return draw(svgNode('g'), [
    ['path', { d: shape([place(0, 0, depth), place(0, tall, depth), place(width, tall, depth), place(width, 0, depth)]), fill: `url(#${inside})`, class: 'file-inner' }],
    ['path', { d: shape(wall(board)), fill: inner[1] }],
    ['path', { d: shape([place(0, tall, depth - board), place(width, tall, depth - board), place(width, tall, depth), place(0, tall, depth)]), fill: edge }],
    ...rim(0),
    ...papers.map((paper) => sheet(place, paper)),
    ['path', { d: sideShape, fill: `url(#${flank})` }],
    grain(defs, sideShape, strength),
    ['path', { d: sideShape, fill: `url(#${shade})` }],
    ...rim(width - board),
    ['path', { d: frontShape, fill: `url(#${face})` }],
    grain(defs, frontShape, strength),
    ['path', { d: frontShape, fill: `url(#${glow})` }],
    ['path', { d: shape([place(0, low, 0), place(width, low, 0), place(width, low, board), place(0, low, board)]), fill: edge }],
    ['path', { d: `M${at(place(width, low, 0))}L${at(place(width, 0, 0))}`, fill: 'none', stroke: edge, 'stroke-width': 1.2, opacity: 0.65 }],
    ['circle', { cx: holeX, cy: holeY, r: HOLE[1], fill: inner[1] }],
    ['path', { d: `M${holeX - HOLE[1]} ${holeY}A${HOLE[1]} ${HOLE[1]} 0 0 1 ${holeX + HOLE[1]} ${holeY}`, fill: 'none', stroke: '#000000', 'stroke-width': 2, opacity: 0.4 }],
    ['circle', { cx: holeX, cy: holeY, r: HOLE[1] + 1.3, fill: 'none', stroke: edge, 'stroke-width': 2.2, opacity: 0.85 }],
  ]);
}

const art = ([width, height], className) => {
  const svg = svgNode('svg', { class: `file-art ${className}`, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
  const defs = svgNode('defs');
  svg.append(defs);
  return { svg, defs };
};

// Beta: kraft board, a typed label and a red first edition stamp
export function betaFileArt() {
  const { svg, defs } = art(PAGE, 'is-beta');
  svg.append(boxFile(defs, { front: ['#c39a63', '#9a7443'], side: ['#a27c4b', '#6b4f2d'], inner: ['#7d5c33', '#4a3419'], edge: '#e6c691', strength: 2.1, papers: [
    { x: 10, thick: 13, top: 296, from: 16, to: 92, cover: '#a3241f', page: '#f2ecdc' },
    { x: 28, thick: 6, top: 318, from: 30, to: 94, tip: 2, cover: '#e9e2cf', page: '#e4dbc3' },
    { x: 40, thick: 17, top: 284, from: 12, to: 88, cover: '#2f5a4a', page: '#f7f2e4' },
    { x: 62, thick: 5, top: 306, from: 24, to: 92, tip: -2, cover: '#d8d0ba', page: '#efe7d2' },
    { x: 72, thick: 11, top: 290, from: 18, to: 90, tip: 1, cover: '#c9a45c', page: '#f2ecdc' },
    { x: 90, thick: 14, top: 301, from: 14, to: 92, cover: '#3a4a5e', page: '#e9e2cf' },
  ] }));
  return { svg: draw(svg, [
    ['g', { transform: 'rotate(-0.8 65 190)' }, [
      ['rect', { x: 14, y: 160, width: 102, height: 58, fill: '#f6f0df', stroke: '#8a7a5c', 'stroke-width': 1 }],
      ['path', { d: 'M14 170H116', stroke: '#b3322d', 'stroke-width': 1 }],
      ['text', { x: 65, y: 195, class: 'file-typed', 'text-anchor': 'middle' }, COPY.betaFileLabel],
      ['path', { d: 'M24 206H106', stroke: '#8a7a5c', 'stroke-width': 0.8, 'stroke-dasharray': '1.5 2' }],
    ]],
    ['g', { transform: 'rotate(-13 65 270)', opacity: 0.88 }, [
      ['rect', { x: 16, y: 248, width: 98, height: 42, rx: 2, fill: 'none', stroke: '#a3241f', 'stroke-width': 3 }],
      ['rect', { x: 20, y: 252, width: 90, height: 34, rx: 1, fill: 'none', stroke: '#a3241f', 'stroke-width': 1 }],
      ['text', { x: 65, y: 267, class: 'file-stamp', 'text-anchor': 'middle' }, COPY.betaFileStamp.split(' ')[0]],
      ['text', { x: 65, y: 282, class: 'file-stamp', 'text-anchor': 'middle' }, COPY.betaFileStamp.split(' ').slice(1).join(' ')],
    ]],
  ]), defs };
}

// Ice round the file's foot: a thin coat on the front and side with a wet ledge on top
function iceCoat(defs, foot) {
  const place = placer(foot);
  const { width, depth } = FILE;
  const turn = (FROST_LEAN * Math.PI) / 180;
  // The ice grips the leaning file, so its top edge leans along
  const leaned = ([x, y]) => [foot[0] + (x - foot[0]) * Math.cos(turn) - (y - foot[1]) * Math.sin(turn), foot[1] + (x - foot[0]) * Math.sin(turn) + (y - foot[1]) * Math.cos(turn)];
  const [front, side, ledge] = ['front', 'side', 'ledge'].map((name) => uniqueId(`ice-${name}`));
  defs.append(gradient(front, [[0, '#f4fcff', 0.78], [0.3, '#bfe2f3', 0.42], [1, '#5f9fc6', 0.66]], { x2: 0.3 }), gradient(side, [[0, '#9fcfe8', 0.7], [1, '#23587f', 0.82]]), gradient(ledge, [[0, '#ffffff', 0.95], [1, '#c4e6f6', 0.85]]));
  const across = (index) => -ICE_COAT + ((width + ICE_COAT * 2) * index) / (ICE_FRONT.length - 1);
  const back = (index) => -ICE_COAT + ((depth + ICE_COAT * 2) * index) / (ICE_SIDE.length - 1);
  const outer = ICE_FRONT.map((high, index) => leaned(place(across(index), high, -ICE_COAT)));
  const inner = ICE_FRONT.map((high, index) => leaned(place(Math.min(width, Math.max(0, across(index))), high + 3, 0)));
  const outerSide = ICE_SIDE.map((high, index) => leaned(place(width + ICE_COAT, high, back(index))));
  const innerSide = ICE_SIDE.map((high, index) => leaned(place(width, high + 3, Math.max(0, back(index)))));
  const base = (x, z) => place(x, -ICE_UNDER, z);
  const [left, right, far] = [base(-ICE_COAT, -ICE_COAT), base(width + ICE_COAT, -ICE_COAT), base(width + ICE_COAT, depth + ICE_COAT)];
  const frontShape = shape([left, ...outer, right]);
  const crack = (points) => `M${points.map(([x, y]) => at(leaned(place(x, y, -ICE_COAT)))).join('L')}`;
  return draw(svgNode('g', { class: 'file-ice' }), [
    ['path', { d: shape([right, ...outerSide, far]), fill: `url(#${side})`, stroke: '#a9d6ec', 'stroke-width': 0.9, 'stroke-linejoin': 'round' }],
    ['path', { d: shape([...outerSide, ...innerSide.reverse()]), fill: `url(#${ledge})`, opacity: 0.8 }],
    ['path', { d: frontShape, fill: `url(#${front})`, stroke: '#d9f0fb', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }],
    ['path', { d: shape([...outer, ...inner.reverse()]), fill: `url(#${ledge})` }],
    ['path', { d: crack([[14, 44], [26, 22], [20, -8]]) + crack([[26, 22], [58, 12], [76, 40]]) + crack([[58, 12], [64, -10]]) + crack([[108, 45], [96, 20], [110, -8]]), fill: 'none', stroke: '#ffffff', 'stroke-width': 1.1, opacity: 0.55, 'stroke-linejoin': 'round' }],
    ['path', { d: `M${at(outer[outer.length - 1])}L${at(right)}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8, opacity: 0.8 }],
    ['path', { d: crack([[2, 40], [4, 4]]), fill: 'none', stroke: '#ffffff', 'stroke-width': 3.4, 'stroke-linecap': 'round', opacity: 0.6 }],
    ...ICE_BUBBLES.map(([x, y, r]) => {
      const [cx, cy] = place(x, y, -ICE_COAT);
      return ['circle', { cx, cy, r, fill: 'none', stroke: '#ffffff', 'stroke-width': 0.8, opacity: 0.75 }];
    }),
  ]);
}

// The Frost Line: a blue file leaning in its coat of ice, lights round its edges
export function frostFileArt() {
  const { svg, defs } = art(FROST_PAGE, 'is-frost');
  const place = placer(FROST_FOOT);
  const { width, front, depth } = FILE;
  const lean = svgNode('g', { transform: `rotate(${FROST_LEAN} ${FROST_FOOT.join(' ')})` });
  lean.append(boxFile(defs, { foot: FROST_FOOT, front: ['#5f9cc9', '#2a5c88'], side: ['#3b729f', '#1b4066'], inner: ['#28587f', '#143350'], edge: '#cfe9f8', strength: 0.8, papers: [
    { x: 9, thick: 8, top: 304, from: 20, to: 92, cover: '#f4fbff', page: '#eaf4fa' },
    { x: 22, thick: 15, top: 288, from: 12, to: 90, cover: '#1f7a5a', page: '#f6f3ea' },
    { x: 42, thick: 5, top: 320, from: 32, to: 94, tip: 2, cover: '#cfe3f1', page: '#dcebf5' },
    { x: 53, thick: 18, top: 293, from: 16, to: 92, cover: '#b3322d', page: '#f8f6ef' },
    { x: 77, thick: 6, top: 310, from: 26, to: 92, tip: -2, cover: '#bfd9ea', page: '#e6eef3' },
    { x: 89, thick: 15, top: 298, from: 14, to: 90, tip: 1, cover: '#2f6fa8', page: '#eaf4fa' },
  ] }));
  // Label and lettering lie on the front
  const middle = FROST_FOOT[0] + width / 2;
  const top = FROST_FOOT[1] - front;
  draw(lean, [
    ['circle', { cx: middle, cy: top + 24, r: 17, fill: '#f4fbff', stroke: '#24435e', 'stroke-width': 1.4 }],
    ['path', { d: snowflakePath(middle, top + 24, 12.4), fill: 'none', stroke: '#2f6fa8', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
    ['rect', { x: middle - 53, y: top + 47, width: 106, height: 104, fill: '#f6fbfd', stroke: '#24435e', 'stroke-width': 1.4 }],
    ['rect', { x: middle - 49.5, y: top + 50.5, width: 99, height: 97, fill: 'none', stroke: '#24435e', 'stroke-width': 0.7 }],
    ...COPY.frostFileName.split(' ').map((word, index) => ['text', { x: middle, y: top + [74, 104, 131][index], class: `file-title is-line-${index}`, 'text-anchor': 'middle' }, word]),
    ['text', { x: middle, y: top + 143.5, class: 'file-edition', 'text-anchor': 'middle' }, COPY.frostFileEdition],
  ]);
  svg.append(lean, iceCoat(defs, FROST_FOOT));
  // The string runs along the front, then turns the corner onto the side
  const lights = svgNode('g', { transform: `rotate(${FROST_LEAN} ${FROST_FOOT.join(' ')})` });
  const [start, corner, end] = [place(0, LIGHTS_AT[0], 0), place(width, LIGHTS_AT[1], 0), place(width, LIGHTS_AT[2], depth)];
  lights.append(lightString([[...start, ...corner, 5, 6], [...corner, ...end, 4, 3]], 12));
  svg.append(lights);
  return { svg, defs };
}

// Competitions: grey board with a sticky note on it
export function competitionsFileArt() {
  const { svg, defs } = art(PAGE, 'is-competitions');
  svg.append(boxFile(defs, { front: ['#8d9094', '#5d6064'], side: ['#74777b', '#44474a'], inner: ['#55585b', '#303235'], edge: '#c5c8cb', strength: 1.2, lit: 0.6, papers: [
    { x: 16, thick: 7, top: 286, from: 18, to: 90, cover: '#b8b5ad', page: '#cfcdc6' },
    { x: 44, thick: 12, top: 300, from: 24, to: 92, tip: 2, cover: '#8a6a3a', page: '#d9d6cd' },
    { x: 82, thick: 6, top: 278, from: 14, to: 88, tip: -1, cover: '#a5a29a', page: '#cfcdc6' },
  ] }));
  const note = uniqueId('note');
  defs.append(gradient(note, [[0, '#ffe98a'], [0.75, '#f7d95c'], [1, '#e8c541']]));
  return { svg: draw(svg, [
    ['rect', { x: 11, y: 158, width: 108, height: 36, fill: '#eceae4', stroke: '#3c3e41', 'stroke-width': 1 }],
    ['text', { x: 65, y: 182, class: 'file-plain', 'text-anchor': 'middle' }, COPY.competitionsFile],
    ['g', { transform: 'translate(-7 120) rotate(5 72 122)' }, [
      ['path', { d: 'M36 92H112V160Q100 158 90 164H36Z', fill: 'rgba(0,0,0,0.35)', transform: 'translate(3 5)' }],
      ['path', { d: 'M36 92H112V156Q98 156 90 164H36Z', fill: `url(#${note})` }],
      ['path', { d: 'M90 164Q92 156 112 156Z', fill: '#cda92f' }],
      ['text', { x: 73, y: 122, class: 'file-note', 'text-anchor': 'middle' }, COPY.competitionsSoon.split(' ')[0]],
      ['text', { x: 73, y: 142, class: 'file-note', 'text-anchor': 'middle' }, COPY.competitionsSoon.split(' ').slice(1).join(' ')],
    ]],
  ]), defs };
}
