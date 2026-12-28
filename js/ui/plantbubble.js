import { COPY } from './copy.js';
import { confirmAt } from './confirm.js';

// Touch: a small bubble beside a tapped plant with Remove plant
const GAP_PX = 14; // bubble stands this far off the finger
const EDGE_PX = 8; // kept this far inside the window

let open = null;

export function closePlantBubble() {
  if (open) open();
}

const inside = (start, size, room) => Math.max(EDGE_PX, Math.min(room - size - EDGE_PX, start));

// point: {x, y} on screen; name: what grows there; remove: takes the plant out once confirmed
export function openPlantBubble(point, name, remove) {
  closePlantBubble();
  const bubble = document.createElement('div');
  bubble.className = 'plant-bubble';
  bubble.setAttribute('role', 'group');
  bubble.setAttribute('aria-label', name);
  const label = document.createElement('span');
  label.className = 'plant-bubble-name';
  label.textContent = name;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = COPY.gardenRemove;
  bubble.append(label, button);
  document.body.append(bubble);
  const right = point.x + GAP_PX + bubble.offsetWidth + EDGE_PX <= window.innerWidth;
  bubble.classList.add(right ? 'is-right' : 'is-left');
  bubble.style.left = `${inside(right ? point.x + GAP_PX : point.x - GAP_PX - bubble.offsetWidth, bubble.offsetWidth, window.innerWidth)}px`;
  bubble.style.top = `${inside(point.y - bubble.offsetHeight / 2, bubble.offsetHeight, window.innerHeight)}px`;
  const away = (event) => {
    if (!bubble.contains(event.target)) close();
  };
  function close() {
    open = null;
    bubble.remove();
    document.removeEventListener('pointerdown', away, true);
  }
  open = close;
  button.addEventListener('click', async () => {
    close();
    if (await confirmAt(point, COPY.gardenRemoveAsk.replace('{name}', name), COPY.gardenRemoveYes)) remove();
  });
  document.addEventListener('pointerdown', away, true);
  return bubble;
}
