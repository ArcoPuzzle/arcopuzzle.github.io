import { COPY } from './copy.js';
import { svgNode, draw, gradient, uniqueId, fill } from './svgkit.js';
import { snowflakePath } from './snowflake.js';
import { lightString } from './festivelights.js';

// Drawings of the Exchange catalogue (Run FL4): cover, snowy corner, festive street, seed packets, tag
const COVER = [400, 540]; // cover drawing box
const LINE_STEP = 54; // from one cover line to the next
const LINE = '#14304a'; // cartoon outline
const BURST_POINTS = 18; // starburst spikes
const STREET = [1040, 560]; // street drawing box
const CORNER = [520, 560]; // snowy corner drawing box
const SCATTER = [0.7549, 0.5698]; // spreads loose snow evenly, across and down

const picture = (className, [width, height], attributes = {}) => svgNode('svg', { class: className, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true', ...attributes });
const outlined = (width = 2.4) => ({ stroke: LINE, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });

// Loose snow over a box: small dots and a few drawn flakes
function snowfall([width, height], count, colour = '#ffffff') {
  const shapes = [];
  for (let index = 1; index <= count; index++) {
    const [x, y] = [((index * SCATTER[0]) % 1) * width, ((index * SCATTER[1]) % 1) * height];
    shapes.push(index % 6 ? ['circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 1.2 + (index % 4) * 0.7, fill: colour, opacity: 0.85 }]
      : ['path', { d: snowflakePath(x, y, 5 + (index % 3) * 2), fill: 'none', stroke: colour, 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: 0.9 }]);
  }
  return shapes;
}

// A red starburst with a price and its snowflake
export function burst(x, y, radius, price) {
  const points = [];
  for (let step = 0; step < BURST_POINTS * 2; step++) {
    const angle = (step / (BURST_POINTS * 2)) * Math.PI * 2;
    const reach = step % 2 ? radius * 0.82 : radius;
    points.push(`${(x + Math.cos(angle) * reach).toFixed(1)} ${(y + Math.sin(angle) * reach).toFixed(1)}`);
  }
  return ['g', { class: 'cat-burst', transform: `rotate(-9 ${x} ${y})` }, [
    ['path', { d: `M${points.join('L')}Z`, fill: '#7a1712', transform: 'translate(3 4)', opacity: 0.35 }],
    ['path', { d: `M${points.join('L')}Z`, fill: '#d0342a', stroke: '#ffffff', 'stroke-width': radius * 0.05, 'stroke-linejoin': 'round' }],
    ['text', { x: x - radius * 0.2, y: y + radius * 0.27, class: 'cat-burst-price', 'font-size': radius * 0.78, 'text-anchor': 'middle' }, String(price)],
    ['path', { d: snowflakePath(x + radius * 0.46, y, radius * 0.25), fill: 'none', stroke: '#ffffff', 'stroke-width': radius * 0.06, 'stroke-linecap': 'round' }],
  ]];
}
export function burstArt(price) {
  return draw(picture('cat-burst-art', [120, 120]), [burst(60, 60, 54, price)]);
}

// The Snow machine as a cartoon: red drum with white bands on a swivel, its fan, control box and heaps
function snowMachine(defs) {
  const [drum, steel] = [uniqueId('drum'), uniqueId('steel')];
  defs.append(gradient(drum, [[0, '#e8584a'], [0.45, '#c93328'], [1, '#7f1a14']]), gradient(steel, [[0, '#a9b3bc'], [1, '#5c6670']]));
  const heap = (x, y, size) => ['g', {}, [['path', { d: `M${x - size} ${y}Q${x - size} ${y - size * 0.8} ${x - size * 0.3} ${y - size}Q${x + size * 0.2} ${y - size * 1.2} ${x + size * 0.5} ${y - size * 0.8}Q${x + size} ${y - size * 0.6} ${x + size} ${y}Z`, fill: '#ffffff', ...outlined(2) }], ['path', { d: `M${x - size * 0.6} ${y - size * 0.25}Q${x} ${y - size * 0.1} ${x + size * 0.7} ${y - size * 0.35}`, fill: 'none', stroke: '#b8d6e8', 'stroke-width': 2.4, 'stroke-linecap': 'round' }]]];
  const bolts = Array.from({ length: 10 }, (unused, index) => {
    const angle = (index / 10) * Math.PI * 2;
    return ['circle', { cx: (64 + Math.cos(angle) * 15).toFixed(1), cy: (Math.sin(angle) * 47).toFixed(1), r: 3.4, fill: index % 2 ? '#f4fbff' : '#2f6fa8', stroke: LINE, 'stroke-width': 1 }];
  });
  return [
    // Plinth step and top
    ['path', { d: 'M132 458L352 458L372 478L372 500L118 500L118 474Z', fill: '#a39c8d', ...outlined() }],
    ['path', { d: 'M150 420H346V462H150Z', fill: '#c9c2b2', ...outlined() }],
    ['path', { d: 'M150 420L170 404H362L346 420Z', fill: '#e2dccd', ...outlined() }],
    ['path', { d: 'M346 420L362 404V446L346 462Z', fill: '#8f8879', ...outlined() }],
    ['path', { d: 'M162 434h34M162 441h34M162 448h34', fill: 'none', stroke: LINE, 'stroke-width': 2.4 }],
    // Control box
    ['path', { d: 'M298 384H340V412H298Z', fill: '#59636c', ...outlined() }],
    ['path', { d: 'M294 384L302 374H346L340 384Z', fill: '#ffffff', ...outlined() }],
    ['path', { d: 'M304 390h12v12h-12z', fill: '#2f8fd0', stroke: LINE, 'stroke-width': 1.4 }], ['path', { d: 'M322 393h9v6h-9z', fill: '#f0b429', stroke: LINE, 'stroke-width': 1.4 }],
    // Swivel
    ['ellipse', { cx: 236, cy: 410, rx: 42, ry: 11, fill: '#8d8778', ...outlined() }],
    ['path', { d: 'M220 408L226 362H248L254 408Q237 416 220 408Z', fill: `url(#${steel})`, ...outlined() }],
    ['g', { transform: 'translate(226 322) rotate(-24)' }, [
      ['path', { d: 'M-62 -44Q-80 0 -62 44H64V-44Z', fill: `url(#${drum})`, ...outlined(3) }],
      ['path', { d: 'M-40 -44Q-56 0 -40 44H-26Q-42 0 -26 -44ZM22 -44Q6 0 22 44H36Q20 0 36 -44Z', fill: '#ffffff', ...outlined(1.6) }],
      ['path', { d: 'M-66 -44Q-84 0 -66 44H-54Q-70 0 -54 -44Z', fill: '#59636c', ...outlined(2) }],
      ['path', { d: 'M-52 -34Q0 -40 58 -35', fill: 'none', stroke: '#ffd9d2', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.7 }],
      ['ellipse', { cx: 64, cy: 0, rx: 19, ry: 53, fill: '#66717b', ...outlined(3) }],
      ['ellipse', { cx: 66, cy: 0, rx: 12, ry: 40, fill: '#8f211a', ...outlined(2) }],
      ['path', { d: 'M66 0L62 -36M66 0L74 -26M66 0L76 18M66 0L64 37M66 0L56 20M66 0L56 -18', fill: 'none', stroke: '#c3ccd3', 'stroke-width': 5, 'stroke-linecap': 'round' }],
      ['ellipse', { cx: 66, cy: 0, rx: 5, ry: 9, fill: '#9aa6b0', ...outlined(1.6) }],
      ...bolts,
    ]],
    ['path', { d: 'M196 372Q188 336 214 330L226 336L222 372Z', fill: `url(#${steel})`, ...outlined() }],
    ['circle', { cx: 216, cy: 334, r: 11, fill: '#8d8778', ...outlined() }],
    heap(138, 500, 17), heap(178, 504, 26), heap(228, 507, 34), heap(282, 503, 24), heap(318, 499, 15),
  ];
}

// The cover: masthead, the machine throwing an arc of snow, cover lines with their pages, a price burst
// pages: {headline, specials}; prices: {machine, least}
export function exchangeCoverArt({ pages, prices }) {
  const svg = picture('exchange-cover', COVER, { preserveAspectRatio: 'xMidYMid meet' });
  const [sky, ground, defs] = [uniqueId('cover-sky'), uniqueId('cover-ground'), svgNode('defs')];
  defs.append(gradient(sky, [[0, '#a9d5ee'], [0.7, '#e2f2fa'], [1, '#f7fcff']]), gradient(ground, [[0, '#ffffff'], [1, '#d3e7f3']]));
  svg.append(defs);
  const lines = COPY.exchangeCoverLines.map((entry) => entry.map((text) => fill(text, { headline: pages.headline, specials: pages.specials })));
  let y = 192;
  const words = lines.flatMap(([first, second], index) => {
    const at = y;
    y += LINE_STEP;
    return [
      ['text', { x: 24, y: at, class: 'cover-line' }, first],
      ['text', { x: 24, y: at + 17, class: 'cover-line is-second' }, index === lines.length - 1 ? fill(second, { price: prices.least }) : second],
      ...(index === lines.length - 1 ? [['path', { d: snowflakePath(24 + 6.5 * second.replace('{price}', prices.least).length + 8, at + 12, 5.6), fill: 'none', stroke: '#b3261d', 'stroke-width': 2, 'stroke-linecap': 'round' }]] : []),
      ['path', { d: `M24 ${at + 26}H52`, stroke: '#b3261d', 'stroke-width': 3 }],
    ];
  });
  return draw(svg, [
    ['rect', { x: 0, y: 0, width: COVER[0], height: COVER[1], fill: `url(#${sky})` }],
    ['path', { d: 'M0 404Q90 356 200 392T400 368V540H0Z', fill: '#c5e0ef' }],
    ['path', { d: 'M0 440Q120 412 230 436T400 424V540H0Z', fill: `url(#${ground})` }],
    ...snowfall(COVER, 34),
    // The arc of snow out of the drum
    ['path', { d: 'M274 262C304 196 352 160 400 168V262C360 246 322 268 300 322Z', fill: '#ffffff', opacity: 0.75 }],
    ['path', { d: 'M282 268C312 214 356 184 400 190V232C362 222 324 244 296 308Z', fill: '#ffffff' }],
    ...Array.from({ length: 22 }, (unused, index) => {
      const along = (index * SCATTER[0]) % 1;
      return ['circle', { cx: (290 + along * 108).toFixed(1), cy: (276 - Math.sin(along * 1.7) * 92 + (((index * SCATTER[1]) % 1) - 0.5) * 78).toFixed(1), r: 2 + (index % 4), fill: '#ffffff', stroke: '#a9cfe5', 'stroke-width': 0.8 }];
    }),
    ...snowMachine(defs),
    ['text', { x: 200, y: 92, class: 'cover-masthead', 'text-anchor': 'middle', textLength: 364, lengthAdjust: 'spacingAndGlyphs' }, COPY.frostExchangeTitle.toUpperCase()],
    ['path', { d: 'M18 106H382', stroke: LINE, 'stroke-width': 2.4 }],
    ['text', { x: 200, y: 124, class: 'cover-strap', 'text-anchor': 'middle' }, COPY.exchangeCover],
    ['path', { d: 'M18 134H382', stroke: LINE, 'stroke-width': 1 }],
    ...words,
    burst(338, 456, 52, prices.machine),
    // Fold and paper light
    ['path', { d: 'M0 0H14V540H0Z', fill: '#0c2238', opacity: 0.16 }],
    ['path', { d: 'M14 0V540', stroke: '#ffffff', 'stroke-width': 1.5, opacity: 0.6 }],
  ]);
}

// A snowy corner of an Arcology behind the headline picture
export function snowyCornerArt() {
  const svg = picture('cat-corner', CORNER, { preserveAspectRatio: 'xMidYMid slice' });
  const [sky, defs] = [uniqueId('corner-sky'), svgNode('defs')];
  defs.append(gradient(sky, [[0, '#6ea9cd'], [0.6, '#cfe6f2'], [1, '#f2f9fd']]));
  svg.append(defs);
  // A concrete block with snow on top and a grid of lit or dark windows
  const block = (x, top, width, foot, tone, [columns, rows]) => {
    const windows = [];
    const [stepX, stepY] = [width / (columns + 0.4), (foot - top - 24) / rows];
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) windows.push(['rect', { x: x + stepX * (column + 0.4), y: top + 20 + stepY * row, width: stepX * 0.6, height: stepY * 0.5, fill: (row * 3 + column * 5) % 4 === 0 ? '#ffd98f' : '#3f5263' }]);
    return ['g', {}, [
      ['path', { d: `M${x + width} ${top}l26 -14V${foot - 14}L${x + width} ${foot}Z`, fill: '#6f7a83' }],
      ['rect', { x, y: top, width, height: foot - top, fill: tone }], ...windows,
      ['path', { d: `M${x - 4} ${top + 7}Q${x + width * 0.2} ${top + 14} ${x + width * 0.4} ${top + 6}T${x + width} ${top + 8}L${x + width + 28} ${top - 9}V${top - 18}L${x + 22} ${top - 18}L${x - 4} ${top - 2}Z`, fill: '#ffffff' }],
    ]];
  };
  return draw(svg, [
    ['rect', { x: 0, y: 0, width: 520, height: 560, fill: `url(#${sky})` }],
    block(28, 96, 92, 400, '#a3abb0', [3, 6]), block(150, 168, 118, 400, '#b8bcbb', [4, 4]), block(384, 66, 104, 400, '#98a2a9', [3, 7]), block(300, 210, 74, 400, '#aeb4b6', [2, 3]),
    ['path', { d: 'M150 236h-30v16h30M384 250h-10v14h10', fill: '#8c959c' }], ['path', { d: 'M118 236q16 -8 34 0', fill: 'none', stroke: '#ffffff', 'stroke-width': 7, 'stroke-linecap': 'round' }],
    ['path', { d: 'M-20 392Q130 352 280 376T540 362V560H-20Z', fill: '#ffffff' }],
    ['path', { d: 'M-20 424Q150 392 300 410T540 396', fill: 'none', stroke: '#cfe4f0', 'stroke-width': 5 }],
    ['ellipse', { cx: 262, cy: 440, rx: 170, ry: 32, fill: '#9fc3d8', opacity: 0.5 }],
    ...snowfall(CORNER, 46),
  ]);
}

// One festive street over both pages; the tags are buttons laid on top (js/ui/catalogue.js)
export function streetArt() {
  const svg = picture('cat-street', STREET, { preserveAspectRatio: 'none' });
  const [sky, glow, defs] = [uniqueId('street-sky'), uniqueId('street-glow'), svgNode('defs')];
  defs.append(gradient(sky, [[0, '#16304f'], [0.55, '#3f6a92'], [1, '#a9c9dd']]), gradient(glow, [[0, '#ffe7ac'], [1, '#ffbf57']]));
  svg.append(defs);
  const ink = { stroke: '#0f2033', 'stroke-width': 2, 'stroke-linejoin': 'round' };
  const snowCap = (x, y, width, drop = 7) => ['path', { d: `M${x} ${y}Q${x + width * 0.12} ${y - 9} ${x + width * 0.3} ${y - 8}H${x + width * 0.75}Q${x + width * 0.95} ${y - 9} ${x + width} ${y}Q${x + width * 0.86} ${y + drop} ${x + width * 0.7} ${y + 1}T${x + width * 0.4} ${y + 3}T${x} ${y}Z`, fill: '#ffffff', ...ink, 'stroke-width': 1.4 }];
  const pane = (x, y, width, height) => ['g', {}, [['rect', { x, y, width, height, fill: `url(#${glow})`, ...ink }], ['path', { d: `M${x + width / 2} ${y}V${y + height}M${x} ${y + height / 2}H${x + width}`, stroke: '#0f2033', 'stroke-width': 1.6 }]]];
  const person = (x, y, coat, hat) => ['g', {}, [['path', { d: `M${x - 9} ${y}Q${x - 10} ${y - 30} ${x} ${y - 32}Q${x + 10} ${y - 30} ${x + 9} ${y}Z`, fill: coat, ...ink, 'stroke-width': 1.5 }], ['circle', { cx: x, cy: y - 39, r: 7.5, fill: '#efc9a2', ...ink, 'stroke-width': 1.5 }], ['path', { d: `M${x - 8} ${y - 41}Q${x} ${y - 58} ${x + 8} ${y - 41}Z`, fill: hat, ...ink, 'stroke-width': 1.5 }], ['circle', { cx: x, cy: y - 51, r: 2.8, fill: '#ffffff' }]]];
  const tier = (cx, top, half, foot) => ['path', { d: `M${cx} ${top}L${cx + half} ${foot}Q${cx + half * 0.5} ${foot - 7} ${cx + half * 0.3} ${foot + 3}Q${cx} ${foot - 5} ${cx - half * 0.3} ${foot + 3}Q${cx - half * 0.5} ${foot - 7} ${cx - half} ${foot}Z`, fill: '#2f7a4d', ...ink }];
  const balls = [[628, 268, '#d0453a'], [656, 292, '#ffc64a'], [612, 322, '#4aa8ff'], [650, 338, '#d0453a'], [678, 352, '#ffc64a'], [598, 376, '#d0453a'], [638, 384, '#ffc64a'], [684, 392, '#4aa8ff']];
  draw(svg, [
    ['rect', { x: 0, y: 0, width: 1040, height: 560, fill: `url(#${sky})` }],
    ['path', { d: 'M0 330V210H70V170H132V240H230V190H300V262H420V150H468V230H560V196H610V250H730V160H800V222H900V180H964V236H1040V330Z', fill: '#23405f' }],
    ['path', { d: 'M88 192h8v10h-8zM250 214h8v10h-8zM436 176h8v10h-8zM756 184h8v10h-8zM916 204h8v10h-8z', fill: '#ffd98f', opacity: 0.8 }],
    // Toy store
    ['rect', { x: 34, y: 236, width: 158, height: 204, fill: '#8d3a31', ...ink }],
    ['path', { d: 'M46 250H180V276H46Z', fill: '#f6ead0', ...ink }], ['text', { x: 113, y: 269, class: 'street-sign', 'text-anchor': 'middle' }, COPY.exchangeStreetSigns.toystore],
    ['path', { d: 'M40 300H186L196 326H30Z', fill: '#ffffff', ...ink }], ['path', { d: 'M61 300h21l1 26H56ZM103 300h21l2 26H100ZM145 300h21l7 26H144Z', fill: '#c23a2e' }],
    ['rect', { x: 46, y: 338, width: 84, height: 74, fill: `url(#${glow})`, ...ink }], ['rect', { x: 142, y: 338, width: 38, height: 102, fill: '#2f5a4a', ...ink }], ['circle', { cx: 173, cy: 392, r: 2.6, fill: '#ffd34d' }],
    ['path', { d: 'M56 412v-18h18v18zM80 412l10 -26l10 26z', fill: '#2f6fa8', ...ink, 'stroke-width': 1.4 }], ['circle', { cx: 114, cy: 401, r: 10, fill: '#d0453a', ...ink, 'stroke-width': 1.4 }],
    snowCap(28, 238, 170),
    // Hot cocoa stand
    ['path', { d: 'M222 384H306V440H222Z', fill: '#a9713d', ...ink }], ['path', { d: 'M226 346V384M302 346V384', stroke: '#0f2033', 'stroke-width': 4 }],
    ['path', { d: 'M212 326Q264 304 316 326L308 350H220Z', fill: '#2f7a5d', ...ink }], ['path', { d: 'M238 319L234 350H252L254 315ZM276 315L278 350H296L292 319Z', fill: '#f6ead0' }],
    ['path', { d: 'M250 366h20v16h-20z', fill: '#ffffff', ...ink, 'stroke-width': 1.5 }], ['path', { d: 'M270 370q8 4 0 8M255 360q-4 -7 2 -11M265 360q-4 -7 2 -11', fill: 'none', stroke: '#ffffff', 'stroke-width': 2.4 }],
    ['path', { d: 'M232 396H296V420H232Z', fill: '#f6ead0', ...ink, 'stroke-width': 1.4 }], ['text', { x: 264, y: 413, class: 'street-sign is-small', 'text-anchor': 'middle' }, COPY.exchangeStreetSigns.cocoastand], snowCap(210, 326, 108, 5),
    // Hearth
    ['path', { d: 'M356 440V352L378 330V268H416V330L438 352V440Z', fill: '#a5563c', ...ink }], ['path', { d: 'M360 366h74M360 384h16M418 384h16M360 402h14M420 402h14M360 420h14M420 420h14M380 290h34M380 310h34', stroke: '#6d3320', 'stroke-width': 1.6 }],
    ['path', { d: 'M374 440V396Q397 372 420 396V440Z', fill: '#2a1712', ...ink }], ['path', { d: 'M380 438Q374 416 390 404Q388 418 398 396Q402 414 408 408Q420 424 414 438Z', fill: '#ff8a2a' }], ['path', { d: 'M388 438Q386 424 396 414Q398 424 404 420Q410 430 406 438Z', fill: '#ffe07a' }],
    ['path', { d: 'M398 254q-12 -14 2 -28t0 -28', fill: 'none', stroke: '#dbe8f0', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.6 }], snowCap(372, 268, 50, 4),
    // Christmas tree plaza
    ['path', { d: 'M556 440L572 424H712L728 440Z', fill: '#c9c4b8', ...ink }], ['path', { d: 'M630 424V398H654V424Z', fill: '#6b4326', ...ink }],
    tier(642, 300, 74, 408), tier(642, 258, 58, 358), tier(642, 220, 42, 306),
    ['path', { d: 'M576 398Q640 384 704 404M590 350Q644 338 694 352M606 300Q642 290 678 302', fill: 'none', stroke: '#ffe9a8', 'stroke-width': 2.6, 'stroke-dasharray': '1 7', 'stroke-linecap': 'round' }],
    ...balls.map(([cx, cy, colour]) => ['circle', { cx, cy, r: 6, fill: colour, ...ink, 'stroke-width': 1.2 }]),
    ['path', { d: 'M642 198l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z', fill: '#ffd34d', ...ink, 'stroke-width': 1.5 }],
    // Gingerbread house
    ['rect', { x: 758, y: 330, width: 112, height: 110, fill: '#b8743a', ...ink }], ['path', { d: 'M744 340L814 262L884 340L870 350L814 288L758 350Z', fill: '#fbf7ef', ...ink }], ['path', { d: 'M766 344L814 291L862 344Z', fill: '#c98549' }],
    ['path', { d: 'M800 440V398Q814 382 828 398V440Z', fill: '#7a3f1c', stroke: '#fbf7ef', 'stroke-width': 3 }], pane(770, 362, 22, 24), pane(836, 362, 22, 24), ...[[778, 410, '#58a868'], [790, 418, '#d0453a'], [850, 410, '#d0453a'], [839, 418, '#ffc64a'], [814, 324, '#d0453a']].map(([cx, cy, colour]) => ['circle', { cx, cy, r: 5, fill: colour, ...ink, 'stroke-width': 1.2 }]),
    // Post office
    ['rect', { x: 902, y: 270, width: 116, height: 170, fill: '#3f6a92', ...ink }], ['path', { d: 'M912 284H1008V310H912Z', fill: '#f6ead0', ...ink }], ['text', { x: 960, y: 303, class: 'street-sign', 'text-anchor': 'middle' }, COPY.exchangeStreetSigns.postoffice],
    pane(914, 326, 34, 40), ['rect', { x: 964, y: 326, width: 42, height: 114, fill: '#23405f', ...ink }], ['path', { d: 'M914 384h34v30h-34zM914 384l17 14l17 -14', fill: '#d0453a', ...ink, 'stroke-width': 1.5 }], snowCap(896, 272, 128),
    // Snowy ground
    ['path', { d: 'M0 436Q260 424 520 438T1040 434V560H0Z', fill: '#f2f9fd' }], ['path', { d: 'M0 486Q260 470 540 488T1040 478V560H0Z', fill: '#d6e8f3' }],
    // Lamp posts for the string
    ['path', { d: 'M206 446V196M494 446V196M744 446V196', stroke: '#0f2033', 'stroke-width': 5, 'stroke-linecap': 'round' }],
    person(330, 474, '#2f6fa8', '#d0453a'), person(352, 476, '#c23a2e', '#2f7a5d'), person(586, 478, '#7a4a8c', '#ffc64a'), person(894, 476, '#2f7a5d', '#d0453a'),
    // A snowman by the fold
    ['circle', { cx: 462, cy: 462, r: 20, fill: '#ffffff', ...ink }], ['circle', { cx: 462, cy: 433, r: 14, fill: '#ffffff', ...ink }], ['path', { d: 'M448 422H476V418H470V402H454V418H448Z', fill: '#2a2a2c' }], ['path', { d: 'M462 434l12 3l-12 2z', fill: '#e0782a' }], ['circle', { cx: 457, cy: 430, r: 1.7, fill: '#1c1c1e' }], ['circle', { cx: 466, cy: 430, r: 1.7, fill: '#1c1c1e' }],
    ...snowfall(STREET, 70),
  ]);
  const lights = lightString([[10, 214, 206, 198, 13, 8], [206, 198, 494, 198, 18, 11], [494, 198, 744, 198, 15, 10], [744, 198, 1030, 214, 16, 11]], 11, 'is-on');
  svg.append(lights);
  return svg;
}
