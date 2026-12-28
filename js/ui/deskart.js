import { COPY } from './copy.js';
import { svgNode, draw, gradient, uniqueId } from './svgkit.js';
import { snowflakePath, snowflakeIcon } from './snowflake.js';

// Drawings on the Frost Line desk (Run FL2): lettering, clip, wraps, envelopes, cut-outs, magazine, tin, weather marks
const TORN = [51, 47, 53, 48, 54, 46, 52, 47, 53, 49]; // where the paper tears, percent across, top to bottom
const GLYPHS = {
  lightsnow: 'M8 2v12M2.8 5l10.4 6M13.2 5L2.8 11',
  snowstorm: 'M3 3l3 3M8 2l5 5M2 8l6 6M10 10l3 3M4 13l1 1',
  coldsnap: 'M8 2a1.6 1.6 0 0 1 1.6 1.6V9a3 3 0 1 1 -3.2 0V3.6A1.6 1.6 0 0 1 8 2zM12 3h2M12 6h2',
  longnight: 'M12.4 10.4A5.6 5.6 0 0 1 5.8 3.4 5.6 5.6 0 1 0 12.4 10.4z',
  blizzard: 'M1.5 5h8a2 2 0 1 0 -2-2M1.5 8h11a2 2 0 1 1 -2 2.4M1.5 11h5.5a1.6 1.6 0 1 1 -1.6 1.8',
  thaw: 'M8 2C5 6.4 3.8 8.4 3.8 10.2a4.2 4.2 0 0 0 8.4 0C12.2 8.4 11 6.4 8 2zM6 10.4a2 2 0 0 0 2 2',
  special: 'M8 1.6l1.9 4 4.4 .5-3.2 3 .9 4.3L8 11.2l-4 2.2 .9-4.3-3.2-3 4.4-.5z',
}; // weather marks on a 16 unit box

const picture = (className, width, height) => svgNode('svg', { class: className, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });

export function weatherGlyph(card, size = 14) {
  const svg = picture('weather-glyph', 16, 16);
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  return draw(svg, [['path', { d: GLYPHS[card] || '', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]]);
}

// A row of snowflakes earned, the rest faint
export function flakeRow(count, total = 3, size = 11) {
  const row = document.createElement('span');
  row.className = 'flake-row';
  for (let index = 0; index < total; index++) row.append(snowflakeIcon(size, index < count ? 'is-earned' : 'is-missing'));
  return row;
}

// The desk's title in the badge's lettering: pale enamel, navy edge, frost on the caps
export function deskTitleArt() {
  const svg = picture('desk-title-art', 620, 104);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${COPY.frostDeskTitle}, ${COPY.frostFileEdition}`);
  svg.removeAttribute('aria-hidden');
  const [face, defs] = [uniqueId('title-face'), svgNode('defs')];
  defs.append(gradient(face, [[0, '#ffffff'], [0.45, '#d5ebf8'], [0.52, '#9cc7e2'], [1, '#e8f5fc']]));
  svg.append(defs);
  return draw(svg, [
    ['text', { x: 310, y: 67, class: 'desk-title-word is-shadow', 'text-anchor': 'middle' }, COPY.frostDeskTitle.toUpperCase()],
    ['text', { x: 310, y: 62, class: 'desk-title-word', 'text-anchor': 'middle', style: `fill:url(#${face})` }, COPY.frostDeskTitle.toUpperCase()],
    ['path', { d: 'M150 86H246M374 86H470', stroke: '#9cc7e2', 'stroke-width': 1.4, opacity: 0.7 }],
    ['path', { d: `${snowflakePath(136, 86, 8)}${snowflakePath(484, 86, 8)}`, stroke: '#cfe8f7', 'stroke-width': 1.5, 'stroke-linecap': 'round', fill: 'none' }],
    ['text', { x: 310, y: 92, class: 'desk-title-edition', 'text-anchor': 'middle' }, COPY.frostFileEdition.toUpperCase()],
  ]);
}

// Steel clip at the head of the clipboard
export function clipArt() {
  const svg = picture('clip-art', 150, 52);
  const [steel, defs] = [uniqueId('clip'), svgNode('defs')];
  defs.append(gradient(steel, [[0, '#f3f5f6'], [0.3, '#a9b0b5'], [0.55, '#d9dee1'], [1, '#6d757b']]));
  svg.append(defs);
  return draw(svg, [
    ['path', { d: 'M8 50V34Q8 26 18 26H52Q56 4 75 4T98 26H132Q142 26 142 34V50Z', fill: `url(#${steel})`, stroke: '#3b4146', 'stroke-width': 1.4 }],
    ['circle', { cx: 75, cy: 19, r: 6, fill: '#3a2a1d', stroke: '#3b4146', 'stroke-width': 1.4 }],
    ['path', { d: 'M14 40H136', stroke: '#ffffff', 'stroke-width': 1.2, opacity: 0.7 }],
  ]);
}

// One torn half of a present's paper as a clip path
export const tornHalf = (left) => `polygon(${[...TORN.map((x, index) => `${x}% ${((index / (TORN.length - 1)) * 100).toFixed(1)}%`), ...(left ? ['0% 100%', '0% 0%'] : ['100% 100%', '100% 0%'])].join(', ')})`;

// Twine bow with loose ends and a paper tag
export function bowArt() {
  const svg = picture('bow-art', 120, 90);
  const twine = { fill: 'none', stroke: '#e9d9b4', 'stroke-width': 3.2, 'stroke-linecap': 'round' };
  return draw(svg, [
    ['g', { transform: 'translate(1 3)', opacity: 0.45 }, [['path', { ...twine, stroke: '#2a1a0c', d: 'M60 40C40 10 14 18 24 34S52 42 60 40C80 10 106 18 96 34S68 42 60 40C54 58 44 66 36 76M60 40C64 58 78 64 82 78' }]]],
    ['path', { ...twine, d: 'M60 40C40 10 14 18 24 34S52 42 60 40C80 10 106 18 96 34S68 42 60 40C54 58 44 66 36 76M60 40C64 58 78 64 82 78' }],
    ['path', { ...twine, stroke: '#a88f5f', 'stroke-width': 1, 'stroke-dasharray': '2 3', d: 'M60 40C40 10 14 18 24 34S52 42 60 40C80 10 106 18 96 34S68 42 60 40C54 58 44 66 36 76M60 40C64 58 78 64 82 78' }],
    ['ellipse', { cx: 60, cy: 40, rx: 6.4, ry: 5, fill: '#e9d9b4', stroke: '#a88f5f', 'stroke-width': 1 }],
    ['g', { transform: 'rotate(18 84 80)' }, [
      ['path', { d: 'M74 70L80 64H106V84H80L74 78Z', fill: '#f8f3e4', stroke: '#8a7a5c', 'stroke-width': 0.9 }],
      ['circle', { cx: 79, cy: 74, r: 1.6, fill: '#8a7a5c' }],
      ['path', { d: snowflakePath(93, 74, 6.4), fill: 'none', stroke: '#2f6fa8', 'stroke-width': 1.1, 'stroke-linecap': 'round' }],
    ]],
  ]);
}

// Rough paper cut-outs: a pale paper edge round a simple shape
const cutout = (d) => [['path', { d, class: 'cutout-shadow', transform: 'translate(2 4)' }], ['path', { d, class: 'cutout-paper' }]];

export function elfCutout() {
  const svg = picture('cutout-art', 100, 150);
  return draw(svg, [
    ...cutout('M50 3L62 10L74 36L88 46L84 58L76 62L79 78L92 92L86 104L76 101L78 148H23L25 102L13 105L8 92L21 78L25 62L14 57L13 45L27 36L38 12Z'),
    ['path', { d: 'M50 10Q66 18 72 42H28Q33 20 50 10Z', fill: '#3f8f5a', stroke: '#1d3b28', 'stroke-width': 1.4 }],
    ['circle', { cx: 50, cy: 11, r: 5, fill: '#d9a400', stroke: '#5a4300', 'stroke-width': 1.2 }],
    ['path', { d: 'M27 44L15 50Q19 58 29 57ZM73 44L85 50Q81 58 71 57Z', fill: '#efc9a2', stroke: '#6b4a2e', 'stroke-width': 1.3 }],
    ['path', { d: 'M28 42H72V56Q70 72 50 73Q30 72 28 56Z', fill: '#f2cfaa', stroke: '#6b4a2e', 'stroke-width': 1.4 }],
    ['path', { d: 'M25 38H75V46H25Z', fill: '#f6f4ee', stroke: '#6d6a60', 'stroke-width': 1.2 }],
    ['path', { d: 'M41 54v3M59 54v3', stroke: '#2a2018', 'stroke-width': 3, 'stroke-linecap': 'round' }],
    ['path', { d: 'M43 64Q50 69 57 64', fill: 'none', stroke: '#8a3a2a', 'stroke-width': 1.8, 'stroke-linecap': 'round' }],
    ['circle', { cx: 37, cy: 62, r: 3, fill: '#e58a7a', opacity: 0.7 }],
    ['circle', { cx: 63, cy: 62, r: 3, fill: '#e58a7a', opacity: 0.7 }],
    ['path', { d: 'M32 76H68L73 144H27Z', fill: '#c23a2e', stroke: '#4f140f', 'stroke-width': 1.5 }],
    ['path', { d: 'M32 76L38 86L44 77L50 87L56 77L62 86L68 76Z', fill: '#3f8f5a', stroke: '#1d3b28', 'stroke-width': 1.2 }],
    ['path', { d: 'M33 80L17 93L23 99L35 92M67 80L83 93L77 99L65 92', fill: '#c23a2e', stroke: '#4f140f', 'stroke-width': 1.4 }],
    ['path', { d: 'M29 112H71V120H28.5Z', fill: '#2a2a2c' }],
    ['rect', { x: 44, y: 110, width: 12, height: 12, fill: '#d9a400', stroke: '#5a4300', 'stroke-width': 1.2 }],
  ]);
}

export function houseCutout() {
  const svg = picture('cutout-art', 120, 150);
  return draw(svg, [
    ...cutout('M60 6L74 12L82 24L84 10H98V34L113 52L110 62L101 63L104 148H17L20 63L9 62L7 50L46 12Z'),
    ['path', { d: 'M86 16h9v24h-9z', fill: '#8f5128', stroke: '#4a2611', 'stroke-width': 1.3 }],
    ['path', { d: 'M26 56H95V146H26Z', fill: '#b8743a', stroke: '#4a2611', 'stroke-width': 1.5 }],
    ['path', { d: 'M60 12L107 55L98 62L60 28L22 62L13 54Z', fill: '#fbf7ef', stroke: '#6d6a60', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M24 62q4 8 8 0q4 8 8 0q4 8 8 0q4 8 8 0q4 8 8 0q4 8 8 0q4 8 8 0q4 8 8 0', fill: '#fbf7ef', stroke: '#6d6a60', 'stroke-width': 1 }],
    ['path', { d: 'M50 146V108Q60 96 71 108V146Z', fill: '#7a3f1c', stroke: '#fbf7ef', 'stroke-width': 2.4 }],
    ['circle', { cx: 66, cy: 126, r: 1.8, fill: '#ffd34d' }],
    ['path', { d: 'M32 78h13v15h-13zM76 78h13v15h-13z', fill: '#ffd98f', stroke: '#fbf7ef', 'stroke-width': 2.2 }],
    ['path', { d: 'M38.5 78v15M32 85.5h13M82.5 78v15M76 85.5h13', stroke: '#fbf7ef', 'stroke-width': 1.6 }],
    ['circle', { cx: 60, cy: 48, r: 6.5, fill: '#c23a2e', stroke: '#fbf7ef', 'stroke-width': 1.8 }],
    ...[[34, 108, '#58a868'], [34, 124, '#d0453a'], [87, 108, '#d0453a'], [87, 124, '#58a868'], [60, 84, '#4a90c8']].map(([cx, cy, fill]) => ['circle', { cx, cy, r: 4.2, fill, stroke: '#4a2611', 'stroke-width': 1 }]),
  ]);
}

// The Exchange magazine, closed: a Snow machine at work under the masthead
export function exchangeCoverArt() {
  const svg = picture('exchange-cover', 250, 176);
  const [sky, defs] = [uniqueId('exchange-sky'), svgNode('defs')];
  defs.append(gradient(sky, [[0, '#10294a'], [0.55, '#2c628f'], [1, '#8fc0de']]));
  svg.append(defs);
  const flakes = [[40, 78, 5], [66, 60, 3.5], [206, 66, 6], [224, 96, 4], [150, 56, 4], [28, 108, 4], [186, 92, 3.5], [94, 82, 3]];
  return draw(svg, [
    ['path', { d: 'M4 8L246 4L249 172L8 175Z', fill: '#d9d4c6', transform: 'translate(2 1)' }],
    ['path', { d: 'M3 4H245V170H3Z', fill: `url(#${sky})`, stroke: '#0c1d33', 'stroke-width': 1.2 }],
    ['text', { x: 124, y: 38, class: 'exchange-masthead', 'text-anchor': 'middle' }, COPY.frostExchangeTitle.toUpperCase()],
    ['text', { x: 124, y: 50, class: 'exchange-strap', 'text-anchor': 'middle' }, COPY.exchangeCover.toUpperCase()],
    ['path', { d: 'M3 146Q60 128 120 142T245 136V170H3Z', fill: '#f1f8fc' }],
    ['path', { d: 'M88 140V104H160V140Z', fill: '#c9ccd0', stroke: '#0c1d33', 'stroke-width': 1.6 }],
    ['path', { d: 'M94 110H122V134H94ZM128 112h26M128 118h26M128 124h26M128 130h26', fill: '#8fa3b2', stroke: '#0c1d33', 'stroke-width': 1.2 }],
    ['circle', { cx: 108, cy: 122, r: 8.5, fill: '#e9f3f9', stroke: '#0c1d33', 'stroke-width': 1.2 }],
    ['path', { d: snowflakePath(108, 122, 6.5), fill: 'none', stroke: '#2f6fa8', 'stroke-width': 1.2, 'stroke-linecap': 'round' }],
    ['path', { d: 'M116 104V92L106 78H142L132 92V104Z', fill: '#d0453a', stroke: '#0c1d33', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M104 78Q124 58 144 78Z', fill: '#ffffff', stroke: '#0c1d33', 'stroke-width': 1.2 }],
    ...flakes.map(([x, y, r]) => ['path', { d: snowflakePath(x, y, r), fill: 'none', stroke: '#eaf6fd', 'stroke-width': 1, 'stroke-linecap': 'round' }]),
    ['path', { d: 'M3 4H12V170H3Z', fill: '#000000', opacity: 0.22 }],
    ['path', { d: 'M30 4L96 4L20 170H3V110Z', fill: '#ffffff', opacity: 0.07 }],
  ]);
}

// Photo envelope with prints sliding out
export function photoEnvelopeArt() {
  const svg = picture('envelope-photos', 250, 170);
  const print = (x, y, turn, fill, inside) => ['g', { transform: `rotate(${turn} ${x + 34} ${y + 38})` }, [
    ['rect', { x: x + 2, y: y + 4, width: 68, height: 78, fill: '#000000', opacity: 0.3 }],
    ['rect', { x, y, width: 68, height: 78, fill: '#f8f6ef', stroke: '#b9b4a6', 'stroke-width': 0.8 }],
    ['rect', { x: x + 6, y: y + 6, width: 56, height: 54, fill }],
    ...inside,
  ]];
  const [back, defs] = [uniqueId('packet-back'), svgNode('defs')];
  defs.append(gradient(back, [[0, '#b8925a'], [0.45, '#8a6737'], [1, '#6d4f28']]));
  svg.append(defs);
  return draw(svg, [
    // Back panel and side folds of the packet, the prints stand in front of them
    ['path', { d: 'M12 64L22 30H228L238 64V164H12Z', fill: '#000000', opacity: 0.3, transform: 'translate(3 5)' }],
    ['path', { d: 'M22 30Q22 24 28 24H222Q228 24 228 30V150H22Z', fill: `url(#${back})`, stroke: '#6b4f28', 'stroke-width': 1.2 }],
    ['path', { d: 'M27 29H223', stroke: '#e3c48e', 'stroke-width': 1.4, opacity: 0.8 }],
    ['path', { d: 'M12 64L22 30V150L12 164Z', fill: '#a9834b', stroke: '#6b4f28', 'stroke-width': 1 }],
    ['path', { d: 'M238 64L228 30V150L238 164Z', fill: '#7d5c30', stroke: '#6b4f28', 'stroke-width': 1 }],
    print(28, 12, -11, '#7fa9c6', [['circle', { cx: 62, cy: 36, r: 9, fill: '#ffffff' }], ['circle', { cx: 62, cy: 56, r: 14, fill: '#ffffff' }], ['path', { d: 'M62 37l9 2l-9 2z', fill: '#e0782a' }], ['path', { d: 'M52 28h20v-3h-5v-9h-10v9h-5z', fill: '#2a2a2c' }]]),
    print(94, 4, 3, '#2c4f73', [['path', { d: 'M108 62V44L128 28L148 44V62Z', fill: '#b8743a' }], ['path', { d: 'M103 46L128 24L153 46L148 49L128 32L108 49Z', fill: '#ffffff' }], ['path', { d: 'M123 62V50h10v12z', fill: '#ffd98f' }]]),
    print(158, 14, 12, '#8d3a31', [['circle', { cx: 192, cy: 42, r: 10, fill: '#efc9a2' }], ['path', { d: 'M181 38Q188 18 203 38Z', fill: '#3f8f5a' }], ['path', { d: 'M178 74Q180 53 192 53T206 74Z', fill: '#3f8f5a' }]]),
    ['path', { d: 'M12 64H238V164H12Z', fill: '#000000', opacity: 0.35, transform: 'translate(3 5)' }],
    ['path', { d: 'M12 64Q125 84 238 64V164H12Z', fill: '#c9a469', stroke: '#8a6a38', 'stroke-width': 1.2 }],
    ['path', { d: 'M12 164L92 112M238 164L158 112', stroke: '#8a6a38', 'stroke-width': 1, opacity: 0.6 }],
    ['rect', { x: 58, y: 98, width: 134, height: 40, fill: '#f8f3e4', stroke: '#8a6a38', 'stroke-width': 1 }],
    ['text', { x: 125, y: 123, class: 'envelope-label', 'text-anchor': 'middle' }, COPY.frostContactTitle],
  ]);
}

// The closed mint tin
export function tinLidArt() {
  const svg = picture('tin-lid', 250, 150);
  const [lid, rim, defs] = [uniqueId('tin-lid'), uniqueId('tin-rim'), svgNode('defs')];
  defs.append(gradient(lid, [[0, '#e9f7f0'], [0.35, '#a9d9c6'], [0.7, '#7dbda6'], [1, '#5a9a84']], { x2: 0.6 }), gradient(rim, [[0, '#f4f7f6'], [0.5, '#8f9c98'], [1, '#4f5b57']]));
  svg.append(defs);
  return draw(svg, [
    ['rect', { x: 13, y: 18, width: 226, height: 126, rx: 24, fill: '#000000', opacity: 0.4 }],
    ['rect', { x: 10, y: 12, width: 230, height: 126, rx: 24, fill: `url(#${rim})`, stroke: '#3d4a45', 'stroke-width': 1.2 }],
    ['rect', { x: 15, y: 14, width: 220, height: 117, rx: 21, fill: `url(#${lid})`, stroke: '#3d6b5b', 'stroke-width': 1 }],
    ['rect', { x: 25, y: 24, width: 200, height: 97, rx: 14, fill: 'none', stroke: '#f3fbf7', 'stroke-width': 1.6 }],
    ['path', { d: 'M34 98C52 92 58 78 60 62M60 62C46 62 40 70 39 80C50 80 57 73 60 62ZM60 70C72 68 76 60 77 50C66 52 60 59 60 70Z', fill: '#2f7a5d', stroke: '#1f5a43', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M216 98C198 92 192 78 190 62C204 62 210 70 211 80C200 80 193 73 190 62ZM190 70C178 68 174 60 173 50C184 52 190 59 190 70Z', fill: '#2f7a5d', stroke: '#1f5a43', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }],
    ['circle', { cx: 186, cy: 98, r: 4.5, fill: '#d0453a' }], ['circle', { cx: 64, cy: 98, r: 4.5, fill: '#d0453a' }],
    ['text', { x: 125, y: 70, class: 'tin-word', 'text-anchor': 'middle' }, COPY.frostSeedTitle.split(' ')[0].toUpperCase()],
    ['text', { x: 125, y: 97, class: 'tin-word', 'text-anchor': 'middle' }, COPY.frostSeedTitle.split(' ').slice(1).join(' ').toUpperCase()],
    ['path', { d: 'M28 20Q90 14 150 20L70 128H34Q18 124 18 108V36Q18 24 28 20Z', fill: '#ffffff', opacity: 0.16 }],
  ]);
}

// A gift as a small wrapped present, for the Collection and its pop-up
export function presentArt() {
  const svg = picture('present-art', 120, 104);
  return draw(svg, [
    ['ellipse', { cx: 62, cy: 97, rx: 50, ry: 6, fill: '#000000', opacity: 0.18 }],
    ['path', { d: 'M14 42L60 54V98L14 84Z', fill: '#b98c56', stroke: '#5f4526', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M106 42L60 54V98L106 84Z', fill: '#9a7143', stroke: '#5f4526', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M14 42L60 30L106 42L60 54Z', fill: '#d6ab73', stroke: '#5f4526', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M36 36.5L82 48V92M84 36.5L38 48V91.5', fill: 'none', stroke: '#c23a2e', 'stroke-width': 5 }],
    ['path', { d: 'M60 40C46 14 24 18 34 30S54 42 60 40C74 14 96 18 86 30S66 42 60 40Z', fill: '#c23a2e', stroke: '#6b1912', 'stroke-width': 1.4 }],
    ['circle', { cx: 60, cy: 39, r: 5, fill: '#d85a4d', stroke: '#6b1912', 'stroke-width': 1.4 }],
  ]);
}
