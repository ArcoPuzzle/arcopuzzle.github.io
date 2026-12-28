import { FEEDBACK_URL, VERSION } from '../config.js';

const PLAYER_SLOT = '=PLAYER'; // filled with the player's id
const VERSION_SLOT = '=VERSION'; // filled with the game version
const SIGNED_OUT = 'signed out'; // sent as the player when nobody is signed in

// The feedback form with the player's id and the game version filled in
export const feedbackLink = (user, link = FEEDBACK_URL) => link
  .replace(PLAYER_SLOT, () => `=${encodeURIComponent(user ? user.playerId : SIGNED_OUT)}`)
  .replace(VERSION_SLOT, () => `=${encodeURIComponent(VERSION)}`);

// Opens the form in a new tab
export const openFeedback = (user) => window.open(feedbackLink(user), '_blank', 'noopener');
