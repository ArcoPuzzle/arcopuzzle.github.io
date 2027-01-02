import { ARCOLOGY_BASIC, SANDBOX_PLAIN } from '../config.js';
import { AMENITY_IDS, ARCOLOGY_ONLY_FAMILIES, FAMILIES, normalizeVariant } from './catalog.js';
import { basicPieces, basicByKey, ownedGroups } from './arcology.js';
import { stampLook, stampMiddle } from './basiclooks.js';
import { variantWithLamp } from './piecefacts.js';
import { trayLook } from './homelooks.js';
import { lightReaches } from './modfunctions.js';
import { stampPorts } from './mounts.js';
import { variantKey } from './grid.js';

const FULL_FACADE = 15; // mask with every side a facade
export const SANDBOX_TABS = ['basic', 'decor', 'amenities', 'owned']; // tray tabs of the Sandbox
const LATER = ARCOLOGY_BASIC.filter((entry) => entry.later || entry.arcologyOnly).map((entry) => entry.id); // pieces nobody can build yet, or only in the Arcology
const kindOf = (variant) => (AMENITY_IDS.includes(variant.family) ? 'amenities' : 'owned');

// Every Arcology Basic and Decor piece out now, and the plain balcony
export const sandboxPieces = () => [
  ...basicPieces().filter((entry) => !LATER.includes(entry.id)).map(({ key, variant, tab }) => ({ key, variant, tab })),
  ...SANDBOX_PLAIN.map((entry) => normalizeVariant({ ...entry, mask: FULL_FACADE, roof: false })).map((variant) => ({ key: variantKey(variant), variant, tab: 'basic' })),
];

// Owned pieces as the Sandbox places them: the look of their traits, none of their ports or effects
function ownedEntries(groups) {
  return groups.map((group) => {
    const { sv, ...variant } = group.variant;
    const reaches = lightReaches([{ id: 0 }], () => group.fn, () => group.traits || [], () => group.rarity);
    return { key: group.key, variant, tab: kindOf(variant), rarity: group.rarity, look: variantWithLamp(variant, reaches.size > 0), ...(reaches.size > 0 ? { lamp: reaches.get(0) } : {}) };
  });
}

// The whole tray: owned: pieces from the account; saved: Collection designs. Each piece once, without limit
export function sandboxTray({ owned = [], saved = [] } = {}) {
  const list = [
    ...sandboxPieces().map((entry) => ({ ...entry, look: trayLook(entry.variant) })),
    ...ownedEntries(ownedGroups(owned)),
    ...saved.map(({ key, variant }) => ({ key, variant, tab: kindOf(variant), look: variant, saved: true })),
  ];
  const seen = new Set();
  return list.filter((entry) => {
    if (seen.has(entry.key) || FAMILIES[entry.variant.family].disabled || ARCOLOGY_ONLY_FAMILIES.includes(entry.variant.family)) return false;
    seen.add(entry.key);
    return true;
  }).map((entry) => ({ ...entry, count: Infinity, module: true, sized: true, rarity: entry.rarity || null }));
}

// Lamps drawn on placed owned pieces, by module id: how far each glows. They light nothing for a resident
export const drawnLamps = (modules, tray) => {
  const lamps = new Map(tray.filter((entry) => entry.lamp).map((entry) => [entry.key, entry.lamp]));
  return Object.fromEntries(modules.filter((instance) => lamps.has(variantKey(instance))).map((instance) => [instance.id, lamps.get(variantKey(instance))]));
};

// What a piece locks in when placed: a basic piece its look and ports, and it or an owned one its made faces
export const sandboxStamp = (ownedKeys) => (instance) => {
  const basic = !!basicByKey(variantKey(instance));
  return { ...stampLook(instance), ...stampPorts(instance), ...stampMiddle(instance), ...(basic || ownedKeys().has(variantKey(instance)) ? { km: 1 } : {}) };
};
