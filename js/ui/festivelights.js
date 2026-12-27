import { svgNode, draw } from './svgkit.js';

// A string of Christmas lights drawn in SVG; css/frost.css lights the bulbs
const BULB_COLOURS = ['#ff5a4a', '#ffc64a', '#58d26e', '#4aa8ff', '#ff7ad1']; // bulb glass, in turn
const BLINK_STEP_S = 0.37; // twinkle offset from bulb to bulb
const SWING_DEG = 14; // bulbs hang a little unevenly

// swags: [[x0, y0, x1, y1, sag, bulbs]] in the drawing's own units; size: bulb length
export function lightString(swags, size = 8, className = '') {
  const group = svgNode('g', { class: `lights${className ? ` ${className}` : ''}`, 'aria-hidden': 'true' });
  let index = 0;
  for (const [x0, y0, x1, y1, sag, bulbs] of swags) {
    const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2 + sag * 2];
    const d = `M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`;
    draw(group, [
      ['path', { class: 'lights-shadow', d, 'stroke-width': size * 0.34, transform: `translate(0 ${size * 0.3})` }],
      ['path', { class: 'lights-wire', d, 'stroke-width': size * 0.2 }],
    ]);
    for (let bulb = 0; bulb < bulbs; bulb++) {
      const t = (bulb + 0.5) / bulbs;
      const x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1;
      const turn = ((index * 47) % 5) / 2 - 1;
      const holder = svgNode('g', { class: 'bulb', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(turn * SWING_DEG).toFixed(1)})`, style: `--bulb:${BULB_COLOURS[index % BULB_COLOURS.length]};--blink:${(-(index % 7) * BLINK_STEP_S).toFixed(2)}s` });
      const half = size * 0.36;
      draw(holder, [
        ['circle', { class: 'bulb-halo is-wide', cx: 0, cy: size * 0.7, r: size * 2.1 }],
        ['circle', { class: 'bulb-halo', cx: 0, cy: size * 0.7, r: size * 1.2 }],
        ['rect', { class: 'bulb-cap', x: -half * 0.6, y: -size * 0.08, width: half * 1.2, height: size * 0.34, rx: size * 0.06 }],
        ['path', { class: 'bulb-glass', d: `M${-half * 0.6} ${size * 0.26}C${-half * 1.3} ${size * 0.7} ${-half * 0.5} ${size * 1.05} 0 ${size * 1.3}C${half * 0.5} ${size * 1.05} ${half * 1.3} ${size * 0.7} ${half * 0.6} ${size * 0.26}Z` }],
        ['path', { class: 'bulb-shine', d: `M${-half * 0.35} ${size * 0.45}Q${-half * 0.6} ${size * 0.7} ${-half * 0.2} ${size * 0.9}`, 'stroke-width': size * 0.09 }],
      ]);
      group.append(holder);
      index++;
    }
  }
  return group;
}
