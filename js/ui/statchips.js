import { FIRST_FLOOR, ARCOLOGY_MAIN_LIFT, HEAD_PER_STORY_UP, PUMP_KINDS, ARCOLOGY_HIGH_SUPPLY, ARCOLOGY_SOURCE_LINES, JOINED_MAIN_BENDS } from '../config.js';
import { residentCapacity } from '../core/catalog.js';
import { serviceOutput } from '../core/output.js';
import { tierLines, tierHead, rainRises, arcologyHeightShare, isBasicTank, isBasicPump, pumpHead } from '../core/fx.js';
import { joinedLift } from '../core/mainjoin.js';
import { COPY } from './copy.js';

// What a piece gives, as small chips: rent, housing, power, water and the like
const PERCENT = 100; // shares shown as percents
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));
const tidy = (value) => Number(value.toFixed(2));
export const rentChip = (count) => (count === 1 ? COPY.amenityRentOne : fill(COPY.amenityRentMany, { count }));

// Entries {text, title, tone}, only what applies; units(value, need) formats a supply
// rent: Bricks it brings now or null; upTo: an unplaced amenity's text; closed: why an amenity earns nothing; housed: residents living here or null; light: cells; serves: category tags {category, text, title}
export function statEntries(variant, { flows = null, arcology = false, units, rent = null, upTo = '', closed = '', housed = null, light = 0, serves = [] }) {
  const words = COPY.statChips;
  const out = [];
  const add = (text, title = '', tone = '') => out.push({ text, title, tone });
  if (rent !== null) add(rentChip(rent), closed, closed ? 'dry' : '');
  if (upTo) add(upTo);
  out.push(...serves);
  const homes = residentCapacity(variant);
  if (homes > 0) add(fill(words.houses, { count: housed === null ? homes : `${housed}/${homes}` }));
  const { power, water, relay } = serviceOutput(variant, flows);
  const tier = arcology ? tierLines(variant) : null;
  const inUse = (need) => {
    const table = arcology && variant.id !== undefined && flows && flows.services && flows.services[need];
    const source = table && table.sources && table.sources[variant.id];
    if (source) add(fill(words.inUse, { sent: units(source.sent, need), supply: units(source.supply, need), need: COPY[need].toLowerCase() }));
  };
  if (power) {
    add(fill(words.power, { value: units(power.supply, 'power') }));
    inUse('power');
    // The Arcology's height bonus is a share of the piece's own output
    if (power.height && arcology) add(fill(words.height, { floor: power.height.floor, value: `+${Math.round(arcologyHeightShare(variant) * PERCENT)}%` }), words.heightTitle);
    else if (power.height && power.height.delta !== 0) add(fill(words.height, { floor: power.height.floor, value: `${power.height.delta > 0 ? '+' : ''}${units(power.height.delta, 'power')}` }), words.heightTitle);
    if (tier) add(fill(COPY.outputWireReach, { cells: tier.wire, bends: tier.wireBends }));
  }
  if (water) {
    if (water.supply > 0) add(fill(words.water, { value: units(water.supply, 'water') }));
    inUse('water');
    // A rain catcher's bonus raises its water and its head
    if (arcology && variant.id !== undefined && rainRises(variant)) add(fill(words.height, { floor: variant.z + FIRST_FLOOR, value: `+${Math.round(arcologyHeightShare(variant) * PERCENT)}%` }), words.heightTitle);
    if (water.head !== null) add(fill(words.head, { value: water.head }));
    if (tier) add(fill(COPY.outputPipeReach, { head: tierHead(variant), bends: tier.pipeBends }));
    if (arcology && isBasicTank(variant)) add(fill(words.lift, { floors: ARCOLOGY_MAIN_LIFT }), fill(COPY.outputBuiltInLift, { floors: ARCOLOGY_MAIN_LIFT }));
    // A pump joined to a Water main lifts with both (Run M13)
    if (arcology && isBasicPump(variant) && Array.isArray(variant.mj)) {
      const floors = joinedLift(ARCOLOGY_MAIN_LIFT, water.head === null ? pumpHead(variant, PUMP_KINDS[variant.family]) : water.head, HEAD_PER_STORY_UP);
      add(fill(words.lift, { floors }), fill(COPY.outputJoinedMain, { water: units(ARCOLOGY_HIGH_SUPPLY, 'water'), bends: ARCOLOGY_SOURCE_LINES.high.pipeBends + JOINED_MAIN_BENDS, floors }));
    }
  }
  if (relay) add(fill(COPY.outputRelay, { reach: relay.reach, carries: relay.carries }));
  if (light > 0) add(fill(words.light, { cells: tidy(light) }));
  return out;
}

// The chips in one wrapping row, or null
export function statRow(entries) {
  if (entries.length === 0) return null;
  const row = document.createElement('div');
  row.className = 'stat-chips';
  for (const { text, title, tone, category } of entries) {
    const chip = document.createElement('span');
    chip.className = category ? 'card-cat' : `chip${tone ? ` chip-${tone}` : ''}`;
    if (category) chip.dataset.category = category;
    chip.textContent = text;
    if (title) chip.title = title;
    row.append(chip);
  }
  return row;
}
