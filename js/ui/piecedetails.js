import { PIECE_TRAITS, FROST_TAG, FESTIVE_MODULES, FESTIVE_FAVOURITES, FESTIVE_FAVOURITE_HAPPY, FARM_FAMILIES, STRUCTURE_FAMILIES, MODULE_UTILITY_FAMILIES, LIGHT_RADIUS_CELLS } from '../config.js';
import { INDUSTRY_FAMILIES } from '../core/residents.js';
import { residentCapacity } from '../core/catalog.js';
import { serviceCategory } from '../core/modfunctions.js';
import { needsOf } from '../core/piecefacts.js';
import { festiveModule, isCleanFestive } from '../core/festive.js';
import { COPY } from './copy.js';
import { pickCounts } from './plural.js';

// Every detail of an owned piece as panel lines (Run P1): what it is, size, needs, rent, traits, Frost Line tag
const fill = (template, values) => pickCounts(template, (name) => values[name]).replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));

// One trait's name and effect with its numbers
export const traitInfo = (id) => ({ id, name: COPY.traitNames[id], effect: fill(COPY.traitLines[id], PIECE_TRAITS[id]) });

// A special piece's own trait
export const specialInfo = (special) => (special && COPY.specialNames[special] ? { id: special, name: COPY.specialNames[special], effect: COPY.specialLines[special] } : null);

// What the piece is and does, in a sentence or two
export function roleLines(variant) {
  const own = festiveModule(variant.fv);
  const homes = residentCapacity(variant);
  const lines = [];
  if (own && COPY.exchangeNotes[variant.fv]) lines.push(fill(COPY.exchangeNotes[variant.fv], own));
  if (homes > 0) lines.push(fill(COPY.roleHome, { count: homes }));
  const kind = Object.keys(FESTIVE_FAVOURITES).find((id) => FESTIVE_FAVOURITES[id].includes(variant.fv));
  if (kind) lines.push(fill(COPY.roleFavourite, { kind: COPY.roleFavouriteKinds[kind], happy: FESTIVE_FAVOURITE_HAPPY }));
  if (own && own.light && variant.family !== 'lamppost') lines.push(fill(COPY.roleLight, { cells: own.light }));
  if (!own && LIGHT_RADIUS_CELLS[variant.family]) lines.push(fill(COPY.roleLight, { cells: LIGHT_RADIUS_CELLS[variant.family] }));
  else if (MODULE_UTILITY_FAMILIES.includes(variant.family) && COPY.roleSupply[variant.family]) lines.push(COPY.roleSupply[variant.family]);
  if (FARM_FAMILIES.includes(variant.family)) lines.push(COPY.roleFarm);
  if (INDUSTRY_FAMILIES.includes(variant.family) && !isCleanFestive(variant)) lines.push(COPY.roleIndustry);
  if (STRUCTURE_FAMILIES.includes(variant.family)) lines.push(COPY.roleStructure);
  return lines.length > 0 || serviceCategory(variant.family) ? lines : [COPY.roleDecor];
}

// How it moves the rent; an amenity's own block says so already
export function rentLine(variant, traits = [], fn = null) {
  if (serviceCategory(variant.family)) return '';
  if (residentCapacity(variant) > 0) return COPY.rentHome;
  return fn === 'billboard' || traits.some((id) => PIECE_TRAITS[id].rent || PIECE_TRAITS[id].perResident) ? COPY.rentTraits : COPY.rentNone;
}

// The Frost Line tag and what it gives, or that it sleeps until next winter; live: the event runs
export const frostTagLine = (live) => (live ? fill(COPY.frostTagModule, { bonus: FROST_TAG.moduleDelivery, most: FROST_TAG.most }) : COPY.frostTagDormant);

const NEED_WORDS = { water: 'water', power: 'power' }; // needs to copy keys

// Lines above and below a piece's function: {before, after}
// placed: the inspector already shows its cost and supply
export function detailLines({ variant, traits = [], fn = null, special = null, live = false, size = '', cost = '', placed = false }) {
  const own = festiveModule(variant.fv);
  const needs = needsOf(variant).map((need) => COPY[NEED_WORDS[need]].toLowerCase());
  const facts = placed ? '' : [size, cost].filter(Boolean).join(' · ');
  const before = [
    ...(facts ? [{ text: facts }] : []),
    ...roleLines(variant).map((text) => ({ text })),
    ...(!placed && !serviceCategory(variant.family) ? [{ text: needs.length > 0 ? fill(COPY.pieceNeeds, { list: needs.join(COPY.needsAnd) }) : COPY.needsNothing }] : []),
    ...(rentLine(variant, traits, fn) ? [{ text: rentLine(variant, traits, fn) }] : []),
  ];
  const after = [
    ...(specialInfo(special) ? [{ fn: specialInfo(special) }] : []),
    ...traits.map((id) => ({ fn: traitInfo(id) })),
    ...(own && !FESTIVE_MODULES[variant.fv].daily ? [{ text: frostTagLine(live), frost: true }] : []),
  ];
  return { before, after };
}
