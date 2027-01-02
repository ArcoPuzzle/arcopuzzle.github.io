import { basicByKey } from './arcology.js';
import { variantKey } from './grid.js';
import { makeRng, mixSeed, hashString } from './rng.js';
import { LOOK_ERA, LOOK_SPAN, MIDDLE_PORTS_SHARE } from '../config.js';
import { MAKEOVER_ERA, MIDDLE_SHAPE, madeOverMark, madeOverShown, hasMiddlePorts, isBasicHome } from './homelooks.js';
import { VARIED_SHAPE } from './homevariety.js';
import { isInfill } from './infill.js';
import { isServicePiece } from './catalog.js';
import { SERVICE_SKINS, serviceSeed } from './servicepieces.js';

const MIDDLE_SALT = 0x6d6964; // middle port rolls, apart from every other roll
const SERVICE_SALT = 0x737663; // service piece look rolls, apart from every other roll
const LOOK_SALT = 0x6c6f6f6b; // basic piece look seeds, apart from every other roll

// Look seed of a basic piece at its cell; its key, price and ports stay the plain piece's
export const lookSeed = (instance) => mixSeed(instance.seed >>> 0, LOOK_SALT + hashString(`${instance.x},${instance.y},${instance.z}`)) >>> 0;

// Look a basic piece locks in where it is first placed, with today's look era; moving it keeps this
// era 0: an older piece locking the look its cell always gave it
export const stampLook = (instance, era = LOOK_ERA) => (basicByKey(variantKey(instance)) ? { look: era * LOOK_SPAN + lookSeed(instance) } : {});

// Middle ports stamp of a newly placed Home or Studio, rolled from its cell like its look; older pieces never get one
export const stampMiddle = (instance) => (isBasicHome(instance) && makeRng(mixSeed(lookSeed(instance), MIDDLE_SALT)).chance(MIDDLE_PORTS_SHARE) ? { hp: 1 } : {});

// Look of a newly placed service piece, rolled from its cell: the default or one of its skins
export const stampService = (instance) => (isServicePiece(instance) && basicByKey(variantKey(instance)) ? { lg: makeRng(mixSeed(lookSeed(instance), SERVICE_SALT)).int(0, SERVICE_SKINS[instance.family].length) } : {});

// A stored look as its seed and look era; looks stored before eras are era 0
export const lookParts = (look) => ({ lk: look % LOOK_SPAN, le: Math.floor(look / LOOK_SPAN) });

// A piece wearing a skin shows that design (ws: its seed, wm: its faces); basic pieces else their locked look, or one from their cell
export function withLooks(modules) {
  return modules.map((instance) => {
    if (instance.lk !== undefined) return instance;
    if (Number.isInteger(instance.ws)) return { ...instance, lk: instance.ws >>> 0, ...(Number.isInteger(instance.wm) ? { mask: instance.wm } : {}), ...(madeOverMark(instance.skin) ? { le: MAKEOVER_ERA, lg: 0, ms: madeOverMark(instance.skin) } : {}) };
    if (!basicByKey(variantKey(instance))) return instance;
    return Number.isInteger(instance.look) ? { ...instance, ...lookParts(instance.look) } : { ...instance, lk: lookSeed(instance) };
  });
}

// The skin a placed piece wears, for another copy of it; null on its own look
const SKIN_FIELDS = ['skin', 'ws', 'wm', 'wd', 'lg', 'look', 'hp', 'ek'];
export function wornSkin(instance) {
  if (!instance.skin && !instance.ek && !(Number.isInteger(instance.lg) && instance.lg > 0)) return null;
  return Object.fromEntries(SKIN_FIELDS.filter((field) => instance[field] !== undefined).map((field) => [field, instance[field]]));
}

// What Save skin keeps from a placed piece: the look it shows, as the design's seed
// An infill block stays itself, since another seed would be another piece
export function savedLook(instance) {
  if (isInfill(instance) && !Number.isInteger(instance.ws)) return instance;
  // A service piece's design seed names its skin
  if (isServicePiece(instance)) return { ...instance, seed: serviceSeed(instance) };
  const [shown] = withLooks([instance]);
  return shown.lk !== undefined ? { ...instance, seed: shown.lk >>> 0, mask: shown.mask, ...(madeOverShown(shown) ? { mo: shownShape(shown) } : {}) } : instance;
}

// The made-over shape a shown piece wears: a worn design's own, else the varied look
function shownShape(shown) {
  if (Array.isArray(shown.wd) && shown.wd[3]) return shown.wd[3];
  return shown.ms || (hasMiddlePorts(shown) ? MIDDLE_SHAPE : VARIED_SHAPE);
}
