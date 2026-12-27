// The Frost Line's snowflake: six branched arms, one drawing for every place it shows
const SVG_NS = 'http://www.w3.org/2000/svg';
const ARMS = 6; // arms round the centre
const BRANCHES = [[0.42, 0.34], [0.7, 0.24]]; // branch pairs: share along the arm, length share
const BRANCH_TURN = Math.PI / 3.4; // how far a branch leans off its arm
const HUB = 0.2; // small hexagon at the centre, share of the radius
const ICON_BOX = 24; // icon drawing box
const ICON_REACH = 10.6; // arm length in the box
const ICON_LINE = 1.7; // icon line width

const at = (value) => value.toFixed(2);

// Path of a snowflake; plain leaves the outer branches off for tiny sizes
export function snowflakePath(cx, cy, radius, { plain = false } = {}) {
  const point = (angle, reach, from = [cx, cy]) => [from[0] + Math.cos(angle) * reach, from[1] + Math.sin(angle) * reach];
  const line = (from, to) => `M${at(from[0])} ${at(from[1])}L${at(to[0])} ${at(to[1])}`;
  const hub = [];
  let path = '';
  for (let arm = 0; arm < ARMS; arm++) {
    const angle = (arm / ARMS) * Math.PI * 2 - Math.PI / 2;
    path += line([cx, cy], point(angle, radius));
    hub.push(point(angle + Math.PI / ARMS, radius * HUB));
    for (const [share, length] of plain ? BRANCHES.slice(0, 1) : BRANCHES) {
      const joint = point(angle, radius * share);
      for (const side of [-1, 1]) path += line(joint, point(angle + side * BRANCH_TURN, radius * length, joint));
    }
  }
  return plain ? path : `${path}M${hub.map(([x, y]) => `${at(x)} ${at(y)}`).join('L')}Z`;
}

// The snowflake as an inline icon in the current colour
export function snowflakeIcon(size = 14, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  for (const [name, value] of Object.entries({ class: `snowflake${className ? ` ${className}` : ''}`, viewBox: `0 0 ${ICON_BOX} ${ICON_BOX}`, width: size, height: size, 'aria-hidden': 'true' })) svg.setAttribute(name, String(value));
  const path = document.createElementNS(SVG_NS, 'path');
  for (const [name, value] of Object.entries({ d: snowflakePath(ICON_BOX / 2, ICON_BOX / 2, ICON_REACH), fill: 'none', stroke: 'currentColor', 'stroke-width': ICON_LINE, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) path.setAttribute(name, String(value));
  svg.append(path);
  return svg;
}
