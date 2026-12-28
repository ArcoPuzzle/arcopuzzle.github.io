import { COPY } from './copy.js';

// Once per device, on the first touch in a play screen: on-screen controls exist (Run L1B)
export const TOUCH_TIP_KEY = 'arco.touchTip'; // on this device: the tip was shown

export function noteTipShown(storage) {
  try {
    storage.setItem(TOUCH_TIP_KEY, '1');
  } catch {
    // storage blocked: once per page
  }
}

function tipShown(storage) {
  try {
    return storage.getItem(TOUCH_TIP_KEY) !== null;
  } catch {
    return false;
  }
}

// controls: the on-screen controls setting; ready(): a play screen is up with nothing over it
export function setupTouchTip({ storage, controls, ready, target = window }) {
  let done = tipShown(storage);
  let tip = null;
  const close = () => {
    if (tip) tip.remove();
    tip = null;
  };
  function show() {
    const button = (className, label, action) => {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = className;
      element.textContent = label;
      element.addEventListener('click', action);
      return element;
    };
    const line = (text) => {
      const element = document.createElement('p');
      element.textContent = text;
      return element;
    };
    tip = document.createElement('aside');
    tip.className = 'touch-tip';
    tip.setAttribute('role', 'status');
    const row = document.createElement('div');
    row.className = 'touch-tip-row';
    row.append(button('primary touch-tip-on', COPY.touchTipOn, () => {
      controls.set(true);
      close();
    }), button('plain touch-tip-close', COPY.touchTipClose, close));
    tip.append(line(COPY.touchTipText), line(COPY.touchTipWhere), row);
    document.body.append(tip);
  }
  target.addEventListener('pointerdown', (event) => {
    if (done || event.pointerType !== 'touch' || !ready()) return;
    done = true;
    noteTipShown(storage);
    if (!controls.on()) show();
  }, true);
  return { isShown: () => !!tip, close };
}
