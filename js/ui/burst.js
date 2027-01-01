import { svgNode } from './svgkit.js';

// A small firework burst: one drawing for the New Year card mark and stamp
const RAYS = 10; // rays round the centre
const LONG = [0.34, 0.8]; // long ray, from and to, share of the radius
const SHORT = [0.3, 0.58]; // short ray, from and to, share of the radius
const DOT_AT = 0.97; // end dots on the long rays, share of the radius
const DOT_R = 0.085; // end dot radius, share of the radius
const ICON_BOX = 24; // icon drawing box
const ICON_REACH = 11; // ray reach in the box
const ICON_LINE = 1.7; // icon line width
const two = (value) => Number(value.toFixed(2));

// Rays as one path, end dots as centres
export function burstShape(cx, cy, radius) {
  const dots = [];
  let d = '';
  for (let ray = 0; ray < RAYS; ray++) {
    const angle = (ray / RAYS) * Math.PI * 2 - Math.PI / 2;
    const point = (share) => [two(cx + Math.cos(angle) * radius * share), two(cy + Math.sin(angle) * radius * share)];
    const [from, to] = ray % 2 === 0 ? LONG : SHORT;
    d += `M${point(from).join(' ')}L${point(to).join(' ')}`;
    if (ray % 2 === 0) dots.push(point(DOT_AT));
  }
  return { d, dots, r: two(radius * DOT_R) };
}

// The burst as an inline icon in the current colour
export function burstIcon(size = 14, className = '') {
  const svg = svgNode('svg', { class: `burst${className ? ` ${className}` : ''}`, viewBox: `0 0 ${ICON_BOX} ${ICON_BOX}`, width: size, height: size, 'aria-hidden': 'true' });
  const { d, dots, r } = burstShape(ICON_BOX / 2, ICON_BOX / 2, ICON_REACH);
  svg.append(svgNode('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': ICON_LINE, 'stroke-linecap': 'round' }));
  for (const [x, y] of dots) svg.append(svgNode('circle', { cx: x, cy: y, r, fill: 'currentColor' }));
  return svg;
}
