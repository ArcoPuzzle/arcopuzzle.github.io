import { BUDGET_HARD_CAP, SANDBOX_SAVE_BYTES, SANDBOX_SAVE_RESIDENTS } from '../config.js';
import { FAMILIES, normalizeVariant } from './catalog.js';
import { FOOTPRINTS } from './grid.js';
import { parseResident } from './roster.js';
import { emptyWiring, mapWiring, parseWiring } from './wiring.js';

// A Sandbox build as one saved record: modules, drawn lines, stream and residents
export const SAVE_VERSION = 1; // saved record format
const LOOK_NUMBERS = ['ws', 'wm', 'lg', 'look', 'hp', 'pe', 'km', 'lk', 'le']; // whole number look fields kept with a piece
const LOOK_TEXTS = ['skin', 'ek']; // named look fields
const LOOK_TEXT_MAX = 200; // longest named look
const LOOK_LISTS = ['wd', 'mj']; // small lists kept with a piece
const LOOK_LIST_MAX = 200; // longest list, as JSON characters
const STREAM_CELLS_MAX = 2000; // most cells a stream may hold
const HEIGHT_MAX = 20; // tallest module, stories

const { isInteger } = Number;
const listOk = (value) => Array.isArray(value) && JSON.stringify(value).length <= LOOK_LIST_MAX;

// One checked module, or null when this version cannot build it
function moduleFrom(raw) {
  if (!raw || typeof raw !== 'object' || !Object.hasOwn(FAMILIES, raw.family) || !Object.hasOwn(FOOTPRINTS, raw.fp)) return null;
  if (![raw.id, raw.x, raw.y, raw.z, raw.rot, raw.h, raw.seed, raw.mask].every(isInteger) || raw.id < 1 || raw.z < 0 || raw.h < 1 || raw.h > HEIGHT_MAX) return null;
  const extra = {};
  for (const field of LOOK_NUMBERS) if (isInteger(raw[field])) extra[field] = raw[field];
  for (const field of LOOK_TEXTS) if (typeof raw[field] === 'string' && raw[field].length <= LOOK_TEXT_MAX) extra[field] = raw[field];
  for (const field of LOOK_LISTS) if (listOk(raw[field])) extra[field] = raw[field];
  return { ...normalizeVariant(raw), ...extra, id: raw.id, x: raw.x, y: raw.y, z: raw.z, rot: raw.rot & 3 };
}

const streamOk = (stream) => !!stream && typeof stream === 'object' && Array.isArray(stream.cells) && stream.cells.length <= STREAM_CELLS_MAX && stream.cells.every((cell) => Array.isArray(cell) && cell.length >= 2 && cell.every(Number.isFinite));

export function packSave({ modules, wiring = null, stream = null, residents = [] }) {
  return { v: SAVE_VERSION, modules: modules.map(({ fx, ...instance }) => instance), wiring: wiring || emptyWiring(), stream: stream ? { ...stream, keys: undefined } : null, residents };
}

// A saved record as a build, or null; dropped: modules this version cannot build
export function readSave(data) {
  if (!data || data.v !== SAVE_VERSION || !Array.isArray(data.modules) || data.modules.length > BUDGET_HARD_CAP) return null;
  const modules = data.modules.map(moduleFrom).filter(Boolean);
  const ids = new Set(modules.map((instance) => instance.id));
  if (modules.length === 0 || ids.size !== modules.length) return null;
  const wiring = mapWiring(parseWiring(data.wiring) || emptyWiring(), (id) => (ids.has(id) ? id : null));
  const residents = (Array.isArray(data.residents) ? data.residents : []).slice(0, SANDBOX_SAVE_RESIDENTS).map(parseResident).filter(Boolean).map((record) => (record.home === null || ids.has(record.home) ? record : { ...record, home: null }));
  return { modules, wiring, stream: streamOk(data.stream) ? data.stream : null, residents, dropped: data.modules.length - modules.length };
}

// What the server checks before it stores one: shape and size, never the pieces
export function saveProblem(data) {
  if (!data || typeof data !== 'object' || data.v !== SAVE_VERSION || !Array.isArray(data.modules) || data.modules.length === 0) return 'bad-build';
  if (data.modules.length > BUDGET_HARD_CAP || JSON.stringify(data).length > SANDBOX_SAVE_BYTES) return 'too-large';
  return null;
}
