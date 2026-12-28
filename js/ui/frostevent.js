import { cleanEventState, offState, testState } from '../core/frostline.js';
import { easternDate, easternMidnightAfter } from '../core/daily.js';

const AFTER_MIDNIGHT_MS = 5000; // wait past midnight before asking again
const ASK_AGAIN_MS = 60000; // wait while the Worker's day is still behind, or it did not answer
const ASK_AGAIN_MOST = 10; // asks in a row before waiting for the next midnight

// The event state this page plays under; off until the Worker says otherwise
let state = offState();
let ready = Promise.resolve(state); // the newest answer from the Worker
let source = null; // the client asked
const listeners = [];

export const frostState = () => state;
export const onFrostChange = (listener) => listeners.push(listener);

function setState(next) {
  state = next;
  for (const listener of listeners) listener(state);
}

// The answer is from an earlier day than this browser's
const behind = () => !!state.day && state.day < easternDate();

// Asks the Worker; no answer leaves things as they were, off at first
export function loadFrostState(api) {
  if (state.test) return ready;
  source = api;
  ready = (async () => {
    try {
      const result = await api.event();
      if (result && result.ok) setState(cleanEventState(result.data));
    } catch {
      // no answer: asked again later
    }
    return state;
  })();
  return ready;
}

// Asks again just after each Eastern midnight, so an open page follows the start and the end
export function watchFrostDay(api, wait = setTimeout) {
  let asks = 0;
  const next = () => {
    const again = (!state.day || behind()) && asks < ASK_AGAIN_MOST;
    asks = again ? asks + 1 : 0;
    wait(async () => {
      await loadFrostState(api);
      next();
    }, again ? ASK_AGAIN_MS : easternMidnightAfter(new Date()) - Date.now() + AFTER_MIDNIGHT_MS);
  };
  ready.then(next);
  // A laptop woken on a later day asks at once
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && behind()) loadFrostState(api);
  });
}

// Settles once today's answer is in, for a Daily that must know before its tray is set
export const frostReady = () => (source && behind() ? loadFrostState(source) : ready);
// The switch for a Daily's festive piece: on, or the test page
export const frostDailyOn = (current = state) => !!current && (current.on || current.test);

// The test page: the event on, nothing asked of the Worker
export function useFrostTest() {
  setState(testState());
  ready = Promise.resolve(state);
}
