import { COPY } from './copy.js';

// Small drawn pictures for Handbook sections, by name
const SVG = 'http://www.w3.org/2000/svg';
const SIZE = [300, 170]; // drawing size, px
const CELL = 40; // one cell in the drawing, px
const GROUND = 150; // ground line, px
const LEFT = 70; // left edge of the building, px
const WINDOW = [12, 14, 16, 12]; // window left, top, width, height in a cell

function shape(tag, className, attributes) {
  const element = document.createElementNS(SVG, tag);
  element.setAttribute('class', className);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

// One floor seen from the front, column and floor counted from the building's foot
function floorAt(column, floor, className = 'help-picture-wall') {
  const x = LEFT + column * CELL;
  const y = GROUND - (floor + 1) * CELL;
  return [
    shape('rect', className, { x, y, width: CELL, height: CELL }),
    shape('rect', 'help-picture-window', { x: x + WINDOW[0], y: y + WINDOW[1], width: WINDOW[2], height: WINDOW[3] }),
  ];
}

// A three-floor building whose top floor steps out on a bracket
function bracketPicture() {
  const x = LEFT + 2 * CELL;
  const y = GROUND - 2 * CELL;
  const walls = [0, 1, 2].flatMap((floor) => [0, 1].flatMap((column) => floorAt(column, floor)));
  return [
    shape('line', 'help-picture-ground', { x1: 20, y1: GROUND, x2: SIZE[0] - 20, y2: GROUND }),
    ...walls,
    ...floorAt(2, 2, 'help-picture-carried'),
    shape('polygon', 'help-picture-bracket', { points: `${x},${y} ${x + CELL - 4},${y} ${x + CELL - 4},${y + 9} ${x + 8},${y + CELL} ${x},${y + CELL}` }),
  ];
}

// Cut view: a line up through a raised plaza's floor, and one through a courtyard wall
function servicePicture() {
  const block = (x, y, className = 'help-picture-wall') => shape('rect', className, { x, y, width: CELL, height: CELL });
  const base = GROUND - CELL;
  const plaza = base - CELL;
  const floorHigh = 14; // service floor thickness in the picture
  const gap = shape('rect', 'help-picture-window', { x: 74, y: plaza, width: 12, height: floorHigh });
  const hole = shape('rect', 'help-picture-window', { x: 190, y: GROUND - 18, width: CELL, height: 12 });
  return [
    shape('line', 'help-picture-ground', { x1: 10, y1: GROUND, x2: SIZE[0] - 10, y2: GROUND }),
    block(20, base), block(20, plaza), block(100, base), block(100, plaza),
    shape('rect', 'help-picture-carried', { x: 60, y: plaza, width: CELL, height: floorHigh }), gap,
    block(190, base, 'help-picture-carried'), hole,
    block(250, base),
    shape('polyline', 'help-picture-pipe', { points: `66,${GROUND - 4} 80,${GROUND - 4} 80,${plaza - 6} 104,${plaza - 6}` }),
    shape('polyline', 'help-picture-cable', { points: `150,${GROUND - 12} 246,${GROUND - 12}` }),
  ];
}

const PICTURES = { bracket: bracketPicture, service: servicePicture };

export function helpPicture(name) {
  const figure = document.createElement('figure');
  figure.className = 'help-picture';
  const drawing = shape('svg', 'help-picture-art', { viewBox: `0 0 ${SIZE[0]} ${SIZE[1]}`, role: 'img', 'aria-label': COPY.helpPictures[name] });
  drawing.append(...PICTURES[name]());
  figure.append(drawing);
  const caption = document.createElement('figcaption');
  caption.className = 'help-picture-caption';
  caption.textContent = COPY.helpPictures[name];
  figure.append(caption);
  return figure;
}
