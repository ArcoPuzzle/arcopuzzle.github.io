import { cleanEventState, offState, testState } from '../core/frostline.js';

// The event state this page plays under; off until the Worker says otherwise
let state = offState();
const listeners = [];

export const frostState = () => state;
export const onFrostChange = (listener) => listeners.push(listener);

function setState(next) {
  state = next;
  for (const listener of listeners) listener(state);
}

// Asks the Worker once; any failure keeps the event off
export async function loadFrostState(api) {
  if (state.test) return state;
  try {
    const result = await api.event();
    setState(result && result.ok ? cleanEventState(result.data) : offState());
  } catch {
    setState(offState());
  }
  return state;
}

// The test page: the event on, nothing asked of the Worker
export const useFrostTest = () => setState(testState());
