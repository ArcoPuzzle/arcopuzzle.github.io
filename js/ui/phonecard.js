import { COPY } from './copy.js';
import { PHONE_SHORT_SIDE_UNDER } from '../config.js';
import { openPaperPop } from './paperpop.js';
import { noteTipShown } from './touchtip.js';

// The first visit on a phone or tablet (Run L1B): one friendly note, kept away once closed
export const DEVICE_NOTE_KEY = 'arco.deviceNote'; // on this device: the note was closed

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

const LAPTOP_SYSTEM = /Windows NT|CrOS/; // a touchscreen laptop can report touch first

// 'phone', 'tablet' or null for a computer: touch first, told apart by the screen's shorter side
export function deviceKind({ coarse, width, height, agent = '' }) {
  if (!coarse || LAPTOP_SYSTEM.test(agent)) return null;
  return Math.min(width, height) < PHONE_SHORT_SIDE_UNDER ? 'phone' : 'tablet';
}

const readKey = (storage, key) => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

// Shows the note once per device; onClosed runs when it goes
// hooks: storage, controls (the on-screen controls setting), link, share(data) or null, copy(text)
export function openDeviceNote(kind, { storage, controls, link, share = null, copy, onClosed = () => {} }) {
  if (!kind || readKey(storage, DEVICE_NOTE_KEY)) return null;
  const phone = kind === 'phone';
  const pop = openPaperPop({ className: `device-note is-${kind}`, kicker: COPY.deviceNoteKicker, closable: false, onClose() {
    try {
      storage.setItem(DEVICE_NOTE_KEY, kind);
    } catch {
      // storage blocked: the note comes back next visit
    }
    if (!phone) noteTipShown(storage);
    onClosed();
  } });
  const button = (className, label, action) => {
    const element = node('button', className, label);
    element.type = 'button';
    element.addEventListener('click', action);
    return element;
  };
  const status = node('p', 'sheet-status device-note-status');
  status.setAttribute('role', 'status');
  const title = node('h2', 'paper-pop-title', phone ? COPY.phoneNoteTitle : COPY.tabletNoteTitle);
  const actions = node('div', 'device-note-actions');
  if (phone) {
    actions.append(button('primary device-copy', COPY.phoneCopyLink, async () => {
      status.textContent = (await copy(link)) ? COPY.phoneLinkCopied : link;
    }));
    // The phone's own share sheet, where there is one
    if (share) actions.append(button('plain device-share', COPY.phoneShareLink, () => Promise.resolve(share({ title: COPY.wordmark, url: link })).catch(() => {})));
    pop.body.append(title, node('p', 'paper-pop-text', COPY.phoneNoteText), actions, status, button('phone-anyway device-continue', COPY.phoneContinue, pop.close));
  } else {
    pop.body.append(title);
    if (!controls.on()) {
      const turnOn = button('plain device-controls', COPY.touchTipOn, () => {
        controls.set(true);
        turnOn.disabled = true;
        turnOn.textContent = COPY.touchTipDone;
      });
      pop.body.append(node('p', 'paper-pop-text', COPY.touchTipText), node('p', 'paper-pop-text', COPY.touchTipWhere));
      actions.append(turnOn);
    }
    actions.append(button('primary device-continue', COPY.tabletContinue, pop.close));
    pop.body.append(actions);
  }
  pop.body.querySelector('.primary').focus();
  return pop;
}
