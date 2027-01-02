import { NEW_YEAR } from '../config.js';
import { COPY } from './copy.js';
import { barSegments } from '../core/modfunctions.js';
import { bindDrawer } from './drawers.js';
import { FUNCTION_SYMBOLS, MODIFIER_SYMBOLS, symbolIcon } from './fnsymbols.js';

const TRAITS_KEY = 'arco.inspector.traits'; // stored open or closed, every piece alike
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name]));

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// Serving bar: one segment per place, filled per served resident, the count beside it
// bar: {category, parts, served: [{name, home}] | null, rent, reason}; hover(homeId | null)
export function serveBar(bar, hover = () => {}) {
  const wrap = node('div', 'serve-bar');
  wrap.dataset.category = bar.category;
  const served = bar.served || [];
  const off = !!bar.reason;
  if (off) wrap.classList.add('is-off');
  const row = node('div', 'serve-row');
  const segments = node('span', 'serve-segs');
  const cells = barSegments(bar.parts, off ? 0 : served.length);
  for (const cell of cells) {
    const segment = node('span', `serve-seg is-${cell.kind}${cell.filled ? ' is-filled' : ''}`);
    segment.title = COPY.serveSegTips[cell.kind];
    segments.append(segment);
  }
  const live = cells.filter((cell) => cell.kind !== 'removed').length;
  segments.setAttribute('role', 'img');
  segments.setAttribute('aria-label', fill(COPY.serveBarLabel, { served: off ? 0 : served.length, capacity: live }));
  row.append(segments, node('span', 'serve-count', fill(COPY.amenityServed, { served: off ? 0 : served.length, capacity: live })));
  wrap.append(row);
  // Who's served: closed by default, a name lights its home while hovered
  if (!off && served.length > 0) {
    const who = node('details', 'serve-who');
    who.append(node('summary', '', fill(COPY.whoServed, { count: served.length })));
    const list = node('ul', 'serve-names');
    for (const person of served) {
      const item = node('li', '', person.name);
      item.addEventListener('mouseenter', () => hover(person.home));
      item.addEventListener('mouseleave', () => hover(null));
      list.append(item);
    }
    who.append(list);
    wrap.append(who);
  }
  return wrap;
}

// A titled inspector section, like the inspector's own
function section(title) {
  const box = node('section', 'inspector-section amenity-section');
  box.append(node('p', 'inspector-section-title', title));
  return box;
}

// A placed piece's line that shows its range in the scene while hovered or focused
function markRange(element, trait, id) {
  element.dataset.trait = trait;
  element.dataset.traitOf = String(id);
  element.tabIndex = 0;
}

// What a piece does, as short muted lines under its facts; warmId: the placed piece its warmth line lights
export function roleList(lines, warmId = null) {
  const list = node('ul', 'piece-roles');
  for (const line of lines) {
    const item = node('li', line.frost ? 'frost-mark' : line.event === NEW_YEAR.id ? 'newyear-mark' : '', line.text);
    if (line.warm && warmId !== null) item.dataset.warmthId = String(warmId);
    else if (line.warm) item.dataset.warmthKind = line.warm;
    if (line.range && warmId !== null) markRange(item, line.range, warmId);
    list.append(item);
  }
  return list;
}

// Traits: folded to a count and what they add up to; open, one row each with its tier tag
// placedId: the piece on the plinth whose ranges the rows show
export function traitsBlock({ rows, summary, note }, placedId = null) {
  const box = node('details', 'piece-section');
  const head = node('summary', 'piece-traits-head');
  const line = node('span', 'piece-trait-sum', summary);
  line.title = summary;
  head.append(node('span', 'inspector-section-title', fill(COPY.traitsTitle, { count: rows.length })), line);
  const list = node('ul', 'piece-traits');
  for (const row of rows) {
    const item = node('li', 'piece-trait');
    const tag = node('span', 'rarity-tag trait-tier', COPY.traitTiers[row.tier]);
    tag.dataset.tier = row.tier;
    item.append(tag, node('strong', 'piece-trait-name', row.name), node('p', 'piece-trait-effect', row.effect));
    if (row.range && placedId !== null) markRange(item, row.id, placedId);
    list.append(item);
  }
  box.append(head, list);
  if (note) box.append(node('p', 'piece-trait-effect', note));
  bindDrawer(box, TRAITS_KEY);
  return box;
}

// What a piece needs before it is placed; nothing needed is one line without a title
export function needsBlock(text) {
  const box = [COPY.needsNothing, COPY.checking].includes(text) ? node('section', 'inspector-section') : section(COPY.amenitySections.needs);
  box.append(node('p', 'amenity-effect', text));
  return box;
}

// An amenity's Service, Function (and Needs before placing) sections from amenityInfo; its rent is a chip in the header
// rangeHover(cells or null): shows the range shape in the world while Range is hovered
export function amenityBlock(info, hover = () => {}, rangeHover = null) {
  const block = node('div', 'amenity-block');
  const service = section(COPY.amenitySections.service);
  const head = node('div', 'amenity-service');
  const chip = node('span', 'card-cat', info.categoryName);
  chip.dataset.category = info.category;
  const range = node('span', 'amenity-range', info.range);
  if (rangeHover && info.rangeCells) {
    range.classList.add('has-range');
    range.tabIndex = 0;
    const on = () => rangeHover(info.rangeCells);
    const off = () => rangeHover(null);
    range.addEventListener('mouseenter', on);
    range.addEventListener('focus', on);
    range.addEventListener('mouseleave', off);
    range.addEventListener('blur', off);
  }
  head.append(chip, range);
  service.append(head, serveBar(info.bar, hover));
  block.append(service);
  if (info.fn || info.mod) {
    const fn = section(COPY.amenitySections.fn);
    // The function, then a range modifier with its small symbol
    for (const [item, symbols, className] of [[info.fn, FUNCTION_SYMBOLS, 'fn-symbol amenity-fn-symbol'], [info.mod, MODIFIER_SYMBOLS, 'fn-symbol mod-symbol amenity-fn-symbol']]) {
      if (!item) continue;
      const name = node('p', 'amenity-fn-name');
      if (symbols[item.id]) name.append(symbolIcon(symbols[item.id], item.name, className));
      name.append(node('span', '', item.name));
      fn.append(name, node('p', 'amenity-effect', item.effect));
    }
    block.append(fn);
  }
  if (info.needs) block.append(needsBlock(info.needs));
  return block;
}
