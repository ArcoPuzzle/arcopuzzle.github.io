import { COPY } from './copy.js';
import { isTouch } from './inputmode.js';

// Touch never skips a reward sequence: a button does (the mouse still skips with a press)
let touchOn = () => false; // touch controls on, or touch used last
export const useTouchState = (read) => { touchOn = read; };

// skip(): lands the sequence at its end
export function createSkipButton(skip) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'plain skip-button';
  button.textContent = COPY.skipAnimation;
  button.hidden = !touchOn();
  button.addEventListener('click', () => skip());
  return {
    button,
    // True for a finger or pen press, which skips nothing but brings the button
    touched(event) {
      if (!isTouch(event)) return false;
      button.hidden = false;
      return true;
    },
    done: () => button.remove(),
  };
}
