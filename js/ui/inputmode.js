// The input the player last used: touch, or mouse and keyboard
const TOUCH_KINDS = ['touch', 'pen']; // pointers with no hover and no second button
export const isTouch = (event) => TOUCH_KINDS.includes(event.pointerType);

// first: whether the device is touch first, until something is pressed
export function createInputMode({ target = window, first = false } = {}) {
  const listeners = [];
  let touch = !!first;
  const set = (next) => {
    if (next === touch) return;
    touch = next;
    for (const listener of listeners) listener(touch);
  };
  target.addEventListener('pointerdown', (event) => set(isTouch(event)), true);
  target.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) set(false);
  }, true);
  // On-screen buttons send made-up keys, which say nothing about the input
  target.addEventListener('keydown', (event) => {
    if (event.isTrusted) set(false);
  }, true);
  return { touch: () => touch, onChange: (listener) => listeners.push(listener) };
}
