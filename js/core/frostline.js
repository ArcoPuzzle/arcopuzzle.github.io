import { FROST_LINE, FROST_LINE_ON, FROST_LINE_AUTO } from '../config.js';

// Event phases: off, live (the event runs), grace (a week to finish things), ended (the shelf stays, read only)
export const PHASES = { off: 'off', live: 'live', grace: 'grace', ended: 'ended' };

// The Worker setting read loosely, as a piped value arrives: on, auto, or off for anything else
export function frostMode(value) {
  const text = String(value ?? '').trim().toLowerCase();
  return [FROST_LINE_ON, FROST_LINE_AUTO].includes(text) ? text : PHASES.off;
}

// An auto setting has reached its day: the event's start, Eastern
export const frostStarted = (date, event = FROST_LINE) => typeof date === 'string' && date >= event.start;

// The setting as the switch: on, or auto from the start day
export const frostSwitch = (value, date, event = FROST_LINE) => frostMode(value) === FROST_LINE_ON || (frostMode(value) === FROST_LINE_AUTO && frostStarted(date, event));

// Time left as hours and minutes, a started minute counted whole
export function hoursAndMinutes(ms) {
  const minutes = Math.max(0, Math.ceil(ms / 60000));
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

// Phase on an Eastern date with the switch as given
export function frostPhase(date, on, event = FROST_LINE) {
  if (!on || typeof date !== 'string') return PHASES.off;
  if (date < event.start) return PHASES.off;
  if (date <= event.end) return PHASES.live;
  if (date <= event.grace) return PHASES.grace;
  return PHASES.ended;
}

// What the browser is told: the switch, the phase, the Worker's day and the dates
export const eventView = (on, date, event = FROST_LINE) => ({ id: event.id, on: !!on, phase: frostPhase(date, on, event), date, start: event.start, end: event.end, grace: event.grace });

// A state from the Worker's answer, off when anything is missing
export function cleanEventState(raw) {
  if (!raw || typeof raw !== 'object' || !Object.values(PHASES).includes(raw.phase)) return offState();
  return { id: FROST_LINE.id, on: !!raw.on, phase: raw.phase, test: !!raw.test, ...(typeof raw.date === 'string' ? { day: raw.date } : {}), ...(raw.tookPart ? { tookPart: true } : {}), ...(raw.preview ? { preview: true } : {}) };
}

export const offState = () => ({ id: FROST_LINE.id, on: false, phase: PHASES.off, test: false });
// The test page: on, live, never saved or sent
export const testState = () => ({ id: FROST_LINE.id, on: true, phase: PHASES.live, test: true });

// Event pieces count and roll while live
export const frostLive = (state) => !!state && state.phase === PHASES.live;
// The shelf, desk and unfinished things stay open through the grace week
export const frostOpen = (state) => !!state && (state.phase === PHASES.live || state.phase === PHASES.grace);
// Wrapped gifts can be opened from the event's start on, after its end too
export const giftsKept = (state) => frostOpen(state) || (!!state && (!!state.test || frostStarted(state.day)));
// The shelf on the menu: while open, and after the event for anyone who took part
export const frostShelfShown = (state) => frostOpen(state) || (!!state && state.phase === PHASES.ended && !!state.tookPart);
