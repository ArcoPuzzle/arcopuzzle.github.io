import { MODULE_FUNCTIONS, MODULE_PREMIUM_BRICKS, PIECE_TRAITS, RANGE_MODIFIERS } from '../config.js';
import { functionValue } from '../core/modfunctions.js';
import { COPY } from './copy.js';

// One line for a piece's traits together: numbers that add up first, then the names of the rest
const MINUS = '\u2212'; // true minus sign
const ROUNDING = 100; // sums keep two decimals
const SERVES = ['community', 'flagship', 'nightclinic', 'hotspring']; // functions that always change the places served
const PERCENT = 100; // shares shown as percents

const tidy = (value) => Math.round(value * ROUNDING) / ROUNDING;
const signed = (value) => `${tidy(value) < 0 ? MINUS : '+'}${Math.abs(tidy(value))}`;
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));

// rows: trait rows in shown order; needs: utilities the piece draws; boost: {percent, stat} of a utility
export function traitSummary({ rows, fn = null, rarity = 'common', mod = null, boost = null, needs = [] }) {
  const words = COPY.traitSums;
  const sums = {};
  const names = [];
  const add = (key, value) => { sums[key] = (sums[key] || 0) + value; };
  let price = '';
  const own = (key) => functionValue(fn, key, rarity);

  // Each reader says whether it covered the whole trait
  function readFunction() {
    const { cost } = MODULE_FUNCTIONS[fn];
    if (cost === 'free' || cost === 'bargain') price = words[cost];
    if (cost === 'premium') add('bricks', MODULE_PREMIUM_BRICKS);
    if (SERVES.includes(fn)) add('serves', own('capacity'));
    if (['hotspring', 'bathsteam'].includes(fn)) add('water', own('water'));
    if (fn === 'billboard') add('rent', own('rent'));
    if (fn === 'express') add('range', own('range'));
    if (fn === 'overdrive') add('makes', own('power'));
    if (fn === 'booster') {
      add('head', own('head'));
      add('power', own('power'));
    }
    return ['community', 'flagship', 'bargain', 'hotspring', 'express', 'booster'].includes(fn);
  }
  function readTrait(id) {
    const trait = PIECE_TRAITS[id];
    if (['smalllet', 'fairlet', 'primelet'].includes(id)) add('rent', trait.rent);
    else if (['easybuild', 'quickbuild', 'bargainbuild'].includes(id)) add('bricks', -trait.cut);
    else if (['lowdraw', 'leanbuild'].includes(id) && needs.length > 0) for (const need of needs) add(need, -trait.less);
    else if (id === 'neatlines' || id === 'cabletray') add('bends', trait.bends);
    else if (['pleasant', 'courtyard', 'grandsquare'].includes(id)) add('happy', trait.happy);
    else if (['doorstep', 'goodaddress', 'finestaddress'].includes(id)) add('rentEach', trait.perResident);
    else if (id === 'cookout') {
      add('happy', trait.happy);
      return false;
    } else if (id === 'servicecore') {
      add('bends', trait.bends);
      return false;
    } else return false;
    return true;
  }
  for (const row of rows) {
    let covered = false;
    if (row.id === 'boost') covered = !!boost;
    else if (row.id === fn && MODULE_FUNCTIONS[fn]) covered = readFunction();
    else if (row.id === mod && RANGE_MODIFIERS[mod]) {
      add('range', RANGE_MODIFIERS[mod].range);
      if (RANGE_MODIFIERS[mod].capacity) add('serves', RANGE_MODIFIERS[mod].capacity);
      covered = !RANGE_MODIFIERS[mod].power;
    } else if (PIECE_TRAITS[row.id]) covered = readTrait(row.id);
    if (!covered) names.push(row.name);
  }
  const line = (key) => {
    const sum = sums[key === 'brick' ? 'bricks' : key];
    return sum === undefined ? [] : [fill(words[key], { value: signed(sum) })];
  };
  const draws = sums.water !== undefined && sums.water === sums.power ? [fill(words.both, { value: signed(sums.water) })] : [...line('water'), ...line('power')];
  return [
    ...line('serves'), ...line('range'), ...draws,
    ...(boost ? [fill(words.boost, { value: signed(boost.share * PERCENT), stat: boost.stat })] : []),
    ...line('makes'), ...line('head'), ...line('rent'), ...line('rentEach'), ...line('happy'), ...line('bends'),
    ...(price ? [price] : []),
    ...(price !== words.free ? line(Math.abs(sums.bricks) === 1 ? 'brick' : 'bricks') : []),
    ...names,
  ].join(' · ');
}
