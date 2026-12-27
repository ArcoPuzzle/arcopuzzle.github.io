import { FROST_LINE, FROST_LINE_ON } from '../config.js';

// Event phases: off, live (the event runs), grace (a week to finish things), ended (the shelf stays, read only)
export const PHASES = { off: 'off', live: 'live', grace: 'grace', ended: 'ended' };

// The Worker setting read as the switch: only 'on' is on
export const frostSwitch = (value) => String(value ?? '').trim().toLowerCase() === FROST_LINE_ON;

// Phase on an Eastern date with the switch as given
export function frostPhase(date, on, event = FROST_LINE) {
  if (!on || typeof date !== 'string') return PHASES.off;
  if (date < event.start) return PHASES.off;
  if (date <= event.end) return PHASES.live;
  if (date <= event.grace) return PHASES.grace;
  return PHASES.ended;
}

// What the browser is told: the switch, the phase and the dates
export const eventView = (on, date, event = FROST_LINE) => ({ id: event.id, on: !!on, phase: frostPhase(date, on, event), start: event.start, end: event.end, grace: event.grace });

// A state from the Worker's answer, off when anything is missing
export function cleanEventState(raw) {
  if (!raw || typeof raw !== 'object' || !Object.values(PHASES).includes(raw.phase)) return offState();
  return { id: FROST_LINE.id, on: !!raw.on, phase: raw.phase, test: !!raw.test, ...(raw.tookPart ? { tookPart: true } : {}) };
}

export const offState = () => ({ id: FROST_LINE.id, on: false, phase: PHASES.off, test: false });
// The test page: on, live, never saved or sent
export const testState = () => ({ id: FROST_LINE.id, on: true, phase: PHASES.live, test: true });

// Event pieces count and roll while live
export const frostLive = (state) => !!state && state.phase === PHASES.live;
// The shelf, desk and unfinished things stay open through the grace week
export const frostOpen = (state) => !!state && (state.phase === PHASES.live || state.phase === PHASES.grace);
// The shelf on the menu: while open, and after the event for anyone who took part
export const frostShelfShown = (state) => frostOpen(state) || (!!state && state.phase === PHASES.ended && !!state.tookPart);
