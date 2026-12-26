import { cleanEventState, offState, testState } from '../core/frostline.js';

// The event state this page plays under; off until the Worker says otherwise
let state = offState();
let ready = Promise.resolve(state); // the first answer from the Worker
const listeners = [];

export const frostState = () => state;
export const onFrostChange = (listener) => listeners.push(listener);

function setState(next) {
  state = next;
  for (const listener of listeners) listener(state);
}

// Asks the Worker once; any failure keeps the event off
export function loadFrostState(api) {
  if (state.test) return ready;
  ready = (async () => {
    try {
      const result = await api.event();
      setState(result && result.ok ? cleanEventState(result.data) : offState());
    } catch {
      setState(offState());
    }
    return state;
  })();
  return ready;
}

// Settles once the first answer is in, for a Daily that must know before its tray is set
export const frostReady = () => ready;
// The switch for a Daily's festive piece: on, or the test page
export const frostDailyOn = (current = state) => !!current && (current.on || current.test);

// The test page: the event on, nothing asked of the Worker
export function useFrostTest() {
  setState(testState());
  ready = Promise.resolve(state);
}
