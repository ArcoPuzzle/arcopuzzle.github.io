// Small element builders shared by the menu, shelf and desk
const SVG_NS = 'http://www.w3.org/2000/svg';
let made = 0; // counter behind unique gradient ids

export function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function svgNode(tag, attributes = {}, text) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

// Appends shapes given as [tag, attributes, text or children]
export function draw(parent, shapes) {
  for (const [tag, attributes, inside] of shapes) {
    const element = svgNode(tag, attributes, typeof inside === 'string' ? inside : undefined);
    if (Array.isArray(inside)) draw(element, inside);
    parent.append(element);
  }
  return parent;
}

export function pressButton(className, text, onClick) {
  const press = node('button', className, text);
  press.type = 'button';
  press.addEventListener('click', onClick);
  return press;
}

export const uniqueId = (name) => `${name}-${++made}`;
export const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));

// Linear gradient from [offset, colour, opacity] stops
export function gradient(id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  return draw(svgNode('linearGradient', { id, x1, y1, x2, y2 }), stops.map(([offset, colour, opacity = 1]) => ['stop', { offset, 'stop-color': colour, 'stop-opacity': opacity }]));
}
