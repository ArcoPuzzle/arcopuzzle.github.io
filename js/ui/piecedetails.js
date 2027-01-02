import { PERK_AMENITY_GROUPS, PIECE_TRAITS, TRAIT_LEAST_DEMAND, SIGNATURE_CALM, FROST_TAG, FESTIVE_MODULES, FESTIVE_FAVOURITES, FESTIVE_FAVOURITE_HAPPY, FARM_FAMILIES, STRUCTURE_FAMILIES, SERVICE_NEEDS, WORKSHOP_COMPANIONS, FROST_SPECIALS, SPECIAL_NEAR_CELLS } from '../config.js';
import { INDUSTRY_FAMILIES } from '../core/residents.js';
import { residentCapacity } from '../core/catalog.js';
import { serviceCategory, functionValue } from '../core/modfunctions.js';
import { isBuffed } from '../core/piecetraits.js';
import { hasReach, MODULE_HAPPY } from '../core/piecereach.js';
import { needsOf } from '../core/piecefacts.js';
import { festiveModule, isCleanFestive, warmthOf } from '../core/festive.js';
import { COPY } from './copy.js';
import { warmthText, pieceAbout } from './cards.js';
import { traitSummary } from './traitsummary.js';
import { pickCounts } from './plural.js';

// Every detail of an owned piece as panel lines (Run P1): what it is, size, needs, rent, traits, Frost Line tag
const fill = (template, values) => pickCounts(template, (name) => values[name]).replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));

// A row as a Service core on the same piece widens it, else as it was
export const buffedRow = (row, traits, values) => (row && isBuffed(row.id, traits) ? { ...row, name: fill(COPY.traitBuffed, { name: row.name }), effect: fill(COPY.traitBuffedLine, { effect: fill(COPY.traitLinesBuffed[row.id], values) }) } : row);

// One trait's name and effect with its numbers; traits: every trait of the piece
export const traitInfo = (id, traits = []) => buffedRow({ id, name: COPY.traitNames[id], effect: fill(COPY.traitLines[id], { ...PIECE_TRAITS[id], least: TRAIT_LEAST_DEMAND }) }, traits, PIECE_TRAITS[id]);

// A special piece's own trait
export const specialInfo = (special) => (special && COPY.specialNames[special] ? { id: special, name: COPY.specialNames[special], effect: COPY.specialLines[special] } : null);

// What the piece does beside its output chips, in a sentence or two
export function roleLines(variant, fn = null) {
  const own = festiveModule(variant.fv);
  const lines = [];
  if (own && COPY.exchangeNotes[variant.fv]) lines.push(fill(COPY.exchangeNotes[variant.fv], own));
  const kind = Object.keys(FESTIVE_FAVOURITES).find((id) => FESTIVE_FAVOURITES[id].includes(variant.fv));
  if (kind) lines.push(fill(COPY.roleFavourite, { kind: COPY.roleFavouriteKinds[kind], happy: FESTIVE_FAVOURITE_HAPPY }));
  if (pieceAbout(variant)) lines.push(pieceAbout(variant));
  if (FARM_FAMILIES.includes(variant.family)) lines.push(COPY.roleFarm);
  if (INDUSTRY_FAMILIES.includes(variant.family) && !isCleanFestive(variant) && !SIGNATURE_CALM.includes(fn)) lines.push(COPY.roleIndustry);
  if (STRUCTURE_FAMILIES.includes(variant.family)) lines.push(COPY.roleStructure);
  return lines;
}

// How it moves the rent; an amenity's own block says so already
export function rentLine(variant, traits = [], fn = null) {
  if (serviceCategory(variant.family)) return '';
  if (residentCapacity(variant) > 0) return COPY.rentHome;
  return fn === 'billboard' || traits.some((id) => PIECE_TRAITS[id].rent || PIECE_TRAITS[id].perResident) ? COPY.rentTraits : '';
}

// The Frost Line tag and what it gives, or that it sleeps until next winter; live: the event is open
export const frostTagLine = (live) => (live ? fill(COPY.frostTagModule, { bonus: FROST_TAG.moduleDelivery, most: FROST_TAG.most }) : COPY.frostTagDormant);

const SERVES_CATEGORY = { food: 'food', social: 'social', leisure: 'leisure', park: 'leisure', lookout: 'leisure', culture: 'learning' }; // tag shown for what a trait stands in for; company has its own
// Category tags for amenities its traits stand in for, each once, never its own category; the tooltip names the traits
export function servesTags(variant, traits = [], fn = null) {
  const rows = [...(fn === 'landmarkview' ? [{ groups: ['lookout'], name: COPY.moduleFunctionNames[fn] }] : []), ...traits.map((id) => ({ groups: PIECE_TRAITS[id].serves || [], name: traitInfo(id).name }))];
  const found = new Map();
  for (const { groups, name } of rows) for (const group of groups) {
    const category = SERVES_CATEGORY[group];
    // A food place is company already
    if (group === 'social' && PERK_AMENITY_GROUPS.social.includes(variant.family)) continue;
    if (category && category !== serviceCategory(variant.family)) found.set(category, new Set([...(found.get(category) || []), name]));
  }
  return [...found].map(([category, names]) => ({ category, text: COPY.serviceCategoryNames[category], title: [...names].join(', ') }));
}

const NEED_WORDS = { water: 'water', power: 'power' }; // needs to copy keys

const TIER_ORDER = ['top', 'strong', 'common', 'festive']; // trait rows, best first
const listLine = (text) => ({ text });

// A Workshop companion's row: what a Full Santa's Workshop adds to it (Run B1)
export const companionRow = (fv) => (WORKSHOP_COMPANIONS[fv] ? { id: 'companion', name: COPY.companionTitle, effect: fill(COPY.companionLines[fv], { ...WORKSHOP_COMPANIONS[fv], near: SPECIAL_NEAR_CELLS }), tier: 'festive' } : null);

// Panel parts of a piece, in order: head, needs, an amenity's own block, traits
// own: its function, boost, special and range rows; boost: {share, stat}; placed: the inspector shows its facts and needs live
export function detailLines({ variant, traits = [], own = [], fn = null, rarity = 'common', mod = null, boost = null, live = false, level = null, size = '', cost = '', from = '', amenity = null, placed = false }) {
  const festive = festiveModule(variant.fv);
  const needs = needsOf(variant).map((need) => COPY[NEED_WORDS[need]].toLowerCase());
  const warmth = warmthOf(variant);
  const rent = rentLine(variant, traits, fn);
  const beside = companionRow(variant.fv);
  const widened = own.map((row) => buffedRow(row, traits, { cut: functionValue(fn, 'cut', rarity) }));
  const rows = [...widened, ...(beside ? [beside] : []), ...traits.map((id) => ({ ...traitInfo(id, traits), tier: PIECE_TRAITS[id].tier }))].map((row) => ({ ...row, range: hasReach(row.id, variant) })).sort((first, second) => TIER_ORDER.indexOf(first.tier) - TIER_ORDER.indexOf(second.tier));
  const draws = [...new Set([...needsOf(variant), ...(SERVICE_NEEDS[variant.family] || []).filter((need) => NEED_WORDS[need])])];
  const head = {
    variant,
    serves: servesTags(variant, traits, fn),
    rent: rows.reduce((sum, row) => sum + (row.id === 'billboard' ? functionValue('billboard', 'rent', rarity) : (PIECE_TRAITS[row.id] || {}).rent || 0), 0), // Bricks it earns on its own
    facts: placed ? '' : [size, cost && fill(COPY.placeCost, { bricks: cost })].filter(Boolean).join(' · '),
    lines: [
      // A festive module's note says how far its happiness goes
      ...roleLines(variant, fn).map((text, index) => (index === 0 && hasReach(MODULE_HAPPY, variant) && COPY.exchangeNotes[variant.fv] ? { text, range: MODULE_HAPPY } : listLine(text))),
      ...(warmth > 0 ? [{ text: warmthText(warmth), warm: variant.fv || variant.family }] : []),
      ...(rent && rent !== COPY.rentTraits ? [listLine(rent)] : []),
      ...(from ? [listLine(from)] : []),
      ...(festive && !FESTIVE_MODULES[variant.fv].daily ? [{ text: frostTagLine(live), frost: true }] : []),
    ],
  };
  return [
    { head },
    ...(!placed ? [{ needs: (amenity && amenity.needs) || (needs.length > 0 ? fill(COPY.pieceNeeds, { list: needs.join(COPY.needsAnd) }) : COPY.needsNothing) }] : []),
    // A special's effects by level; once placed its own block shows them
    ...(!placed && FROST_SPECIALS[variant.fv] ? [{ special: { fv: variant.fv, level } }] : []),
    // Its function and range rows sit with the traits
    ...(amenity ? [{ amenity: { ...amenity, fn: null, mod: null, needs: '' } }] : []),
    ...(rows.length > 0 ? [{ traits: { rows, summary: traitSummary({ rows, fn, rarity, mod, boost, needs: draws }), note: rent === COPY.rentTraits ? rent : '' } }] : []),
  ];
}
