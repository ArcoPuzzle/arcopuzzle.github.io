import { COPY } from './copy.js';

// The What's new card (Run L1B): once per browser, on the main menu, while the event is open
export const WHATS_NEW_KEY = 'arco.whatsNew'; // on this device: the event last announced

// onOpen(button) opens the events shelf; onGone() after either button
export function whatsNewCard({ onOpen, onGone = () => {} }) {
  const card = document.createElement('aside');
  card.className = 'whats-new';
  card.setAttribute('aria-label', COPY.whatsNewKicker);
  const line = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
  const button = (className, text, action) => {
    const element = line('button', className, text);
    element.type = 'button';
    element.addEventListener('click', () => {
      card.remove();
      onGone();
      if (action) action();
    });
    return element;
  };
  const row = line('div', 'whats-new-row', '');
  row.append(button('primary whats-new-open', COPY.whatsNewOpen, onOpen), button('plain whats-new-close', COPY.whatsNewClose, null));
  card.append(line('p', 'whats-new-kicker', COPY.whatsNewKicker), line('h2', 'whats-new-title', COPY.whatsNewTitle), line('p', 'whats-new-text', COPY.whatsNewText), row);
  return card;
}

// Whether to announce an event; asking marks it announced
export function announceOnce(storage, id) {
  try {
    if (storage.getItem(WHATS_NEW_KEY) === id) return false;
    storage.setItem(WHATS_NEW_KEY, id);
    return true;
  } catch {
    return false;
  }
}
