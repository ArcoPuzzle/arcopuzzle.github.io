import { COPY } from './copy.js';
import { node, pressButton, fill } from './svgkit.js';
import { presentArt } from './deskart.js';

// The Collection's greeting for a gift that waits unopened (Run FL2); once per gift per visit
export function createGiftGreeting({ onShow = () => {} } = {}) {
  const greeted = new Set();
  let card = null;
  function close() {
    if (card) card.remove();
    card = null;
  }
  // gifts: unopened gifts, newest last
  function greet(gifts) {
    const fresh = gifts.filter((gift) => !greeted.has(gift.id));
    if (fresh.length === 0) return null;
    for (const gift of fresh) greeted.add(gift.id);
    close();
    const gift = fresh.at(-1);
    card = node('aside', 'gift-greeting');
    card.setAttribute('role', 'status');
    const words = node('div', 'gift-greeting-words');
    const actions = node('div', 'gift-greeting-actions');
    actions.append(pressButton('primary', COPY.giftGreetingShow, () => {
      close();
      onShow(gift);
    }), pressButton('plain', COPY.giftGreetingLater, close));
    words.append(node('strong', 'gift-greeting-title', fill(COPY.giftGreeting, { sender: gift.from || gift.fromId })), node('p', 'gift-greeting-line', COPY.giftGreetingLine), actions);
    card.append(presentArt(), words);
    document.body.append(card);
    return card;
  }
  return { greet, close };
}
