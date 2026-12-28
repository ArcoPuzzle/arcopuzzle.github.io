import { SITE_URL, MOVED_NOTE_UNTIL } from '../config.js';
import { easternDate } from '../core/daily.js';

// The move to the new address: who gets the "Arco has moved" line
export const MOVED_PARAM = 'moved'; // added by the old address for a browser that was signed in there
export const MOVED_KEY = 'arco.moved'; // kept until that browser signs in here

// Keeps the old address's mark and takes it out of the link
export function noteArrival(storage, place = location, past = history) {
  const search = new URLSearchParams(place.search);
  if (!search.has(MOVED_PARAM)) return;
  search.delete(MOVED_PARAM);
  const rest = search.toString();
  past.replaceState(null, '', `${place.pathname}${rest ? `?${rest}` : ''}${place.hash}`);
  try {
    storage.setItem(MOVED_KEY, '1');
  } catch {
    // storage blocked: the line stays away
  }
}

// This browser was signed in at the old address and not yet here
export function returningVisitor(storage) {
  try {
    return storage.getItem(MOVED_KEY) !== null;
  } catch {
    return false;
  }
}

export function forgetMove(storage) {
  try {
    storage.removeItem(MOVED_KEY);
  } catch {
    // storage blocked: nothing was kept
  }
}

// The sign-in form at the new address says it too for a while, for anyone who came without the mark
export const signInNote = (host = globalThis.location?.hostname, today = easternDate()) => host === new URL(SITE_URL).hostname && today < MOVED_NOTE_UNTIL;
