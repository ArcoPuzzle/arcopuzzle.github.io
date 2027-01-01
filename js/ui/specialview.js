import { FROST_SPECIALS, SPECIAL_NEAR_CELLS, SPECIAL_KIND_CELLS, SPECIAL_CROWD, SPECIAL_BONUS, SPECIAL_EFFECTS, SANTA_VISIT, ELVES_AT_WORK, HOLIDAY_SPIRIT, EVENT_WARM_CELLS, WINTER_CROSS_CELLS, FESTIVE_RESIDENTS } from '../config.js';
import { COPY } from './copy.js';
import { pickCounts, withArticles } from './plural.js';
import { traitIcon } from './residentview.js';

// Frost Line special modules (Run E3): level and each need in the inspector, and in short on the tray card, with a hover that lights what meets or misses it

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// Filled copy with count words and a or an
const fill = (template, values) => withArticles(pickCounts(template, (name) => values[name]).replace(/\{(\w+)\}/g, (match, name) => String(values[name])));

const percentOf = (share) => Math.round(share * 100);

// Cells each need reads, for its line
const NEED_CELLS = { snow: WINTER_CROSS_CELLS, nolights: EVENT_WARM_CELLS, near: SPECIAL_NEAR_CELLS, crowd: SPECIAL_CROWD.cells, kind: SPECIAL_KIND_CELLS, planted: SPECIAL_NEAR_CELLS };

// One need as words
export function needText(need) {
  const kind = need.kind && FESTIVE_RESIDENTS[need.kind] ? COPY.festiveKindRunning[need.kind] || FESTIVE_RESIDENTS[need.kind].label.toLowerCase() : '';
  const named = !!kind && COPY.festiveKindNamed.includes(need.kind);
  const crop = need.crop && COPY.crops[need.crop] ? COPY.crops[need.crop].name : need.crop || '';
  const piece = need.fv || need.or ? COPY.festiveModuleNames[need.fv || need.or] || need.fv || need.or : '';
  const template = (need.or && COPY.specialNeeds[`${need.id}Or`]) || (named && COPY.specialNeeds[`${need.id}Named`]) || COPY.specialNeeds[need.id] || need.id;
  const text = fill(template, { cells: need.cells || NEED_CELLS[need.id] || 0, floor: need.floor, piece, count: SPECIAL_CROWD.count, kind, crop });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// The bonus a level gives, as words
export function bonusText(fv, level) {
  const bonus = SPECIAL_BONUS[level];
  if (!bonus) return '';
  return fill(COPY.specialBonus, { level: COPY.specialLevels[level], reach: bonus.reach, happy: bonus.happy, serves: bonus.serves, group: COPY.specialGroups[FROST_SPECIALS[fv].serves] || FROST_SPECIALS[fv].serves });
}

// One effect row as words; rows: the level's rows, so the festive one can say it replaces the general one
export function effectText(row, rows = [row]) {
  const all = row.id === 'happy' && (row.festive || row.kinds || row.floor) ? rows.find((other) => other.id === 'happy' && other !== row && !other.festive && !other.kinds && !other.floor) : null;
  if (row.id === 'visit') return fill(COPY.specialEffects.visit, { who: COPY.festiveKindRunning[row.kind], chance: SANTA_VISIT.workshop.running });
  const who = row.kinds ? row.kinds.map((kind) => COPY.festiveKindPlurals[kind] || kind).join(COPY.needsAnd) : row.festive ? COPY.effectFestive : row.floor ? fill(COPY.effectHigh, { floor: row.floor }) : COPY.effectEvery;
  const template = COPY.specialEffects[row.id === 'perResident' && row.per > 1 ? 'perResidents' : row.id === 'floors' && row.per > 1 ? 'floorsPer' : row.id] || row.id;
  const text = fill(template, { ...row, who, most: row.upTo * row.value, groups: (row.groups || []).map((group) => COPY.effectGroups[group] || group).join(COPY.needsAnd), near: SPECIAL_NEAR_CELLS, spirit: percentOf(HOLIDAY_SPIRIT) });
  return all ? `${text} ${fill(COPY.effectInstead, { value: all.value })}` : text;
}

// What a special gives in the Arcology at Running and at Full, the level now marked (Run B1)
export function effectsBlock(fv, level = null) {
  const box = node('div', 'special-effects');
  for (const step of ['running', 'full']) {
    const rows = SPECIAL_EFFECTS[fv][step];
    const part = node('div', `special-step${level === step ? ' is-now' : ''}`);
    const head = node('p', 'special-needs-title', fill(COPY.effectsAt, { level: COPY.specialLevels[step] }));
    if (level === step) head.append(node('span', 'special-now', COPY.effectsNow));
    const list = node('ul', 'piece-traits');
    for (const row of rows) {
      const item = node('li', 'piece-trait');
      item.append(node('strong', 'piece-trait-name', COPY.effectNames[row.id] || row.id), node('p', 'piece-trait-effect', effectText(row, rows)));
      list.append(item);
    }
    part.append(head, list);
    box.append(part);
  }
  return box;
}

// The pieces and residents a need's hover lights: what meets it, or what stands in its way; the special itself when nothing else
export function needFocus(need, specialId) {
  const modules = need.modules && need.modules.length > 0 ? [...need.modules] : need.residents && need.residents.length > 0 ? [] : [specialId];
  return { modules, residents: [...(need.residents || [])], level: null, rings: [], lines: [], shapes: [], tone: need.met ? 'want' : 'hate' };
}

// Hovering or focusing a need lights what meets or misses it
function hoverNeed(line, need, specialId, hover) {
  if (!hover) return;
  line.tabIndex = 0;
  const on = () => hover(needFocus(need, specialId));
  const off = () => hover(null);
  line.addEventListener('pointerenter', on);
  line.addEventListener('focus', on);
  line.addEventListener('pointerleave', off);
  line.addEventListener('blur', off);
}

// One need line: words and a Met or Missing chip; needs of a piece not placed show the words alone
function needLine(need, specialId, hover) {
  const line = node('li', `special-need${need.met === undefined ? '' : need.met ? ' is-met' : ' is-missing'}`);
  line.append(node('span', 'special-need-text', needText(need)));
  if (need.met !== undefined) line.append(node('span', `chip ${need.met ? 'chip-full' : 'chip-dry'}`, need.met ? COPY.specialMet : COPY.specialMissing));
  if (need.met !== undefined) hoverNeed(line, need, specialId, hover);
  return line;
}

// One need in a word or two, for the tray card
export function needShort(need) {
  const kind = need.kind ? COPY.festiveKindRunning[need.kind] || need.kind : '';
  const named = need.kind && COPY.festiveKindNamed.includes(need.kind) ? COPY.specialNeedsShort.named : '';
  const text = fill(named || COPY.specialNeedsShort[need.id] || need.id, { floor: need.floor, piece: need.fv ? COPY.festiveModuleNames[need.fv] || need.fv : '', count: SPECIAL_CROWD.count, kind, crop: need.crop && COPY.crops[need.crop] ? COPY.crops[need.crop].name : need.crop || '' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// A festive piece's one line on its tray card: not placed, placed, or a special's needs met and missing
export function trayNeeds(special, { placed = false, hover = null } = {}) {
  if (special.level === undefined) return node('span', 'card-placing', placed ? COPY.specialLevels.placed : COPY.specialNotPlaced);
  const list = node('ul', 'card-needs trait-list');
  for (const need of [...special.running, ...special.full]) {
    const words = `${needText(need)}: ${need.met ? COPY.specialMet : COPY.specialMissing}`;
    const line = node('li', `trait-line${need.met ? ' is-met' : ' is-missing'}`);
    line.title = words;
    line.append(traitIcon('want', need.met, words), node('span', 'trait-label', needShort(need)));
    hoverNeed(line, need, special.id, hover);
    list.append(line);
  }
  return list;
}

// The level and both need lists; special: a judged special, or {fv} for one not placed
// arcology: its own effects as rows; a puzzle keeps the shared bonus lines
export function specialBlock(special, { hover = null, arcology = false } = {}) {
  const rule = FROST_SPECIALS[special.fv];
  const box = node('div', 'special-block');
  const placed = special.level !== undefined;
  const head = node('p', 'special-level');
  const level = node('span', `special-chip${placed ? ` is-${special.level}` : ''}`, placed ? COPY.specialLevels[special.level] : COPY.specialNotPlaced);
  if (placed) level.title = COPY.specialLevelTips[special.level];
  head.append(level);
  box.append(head);
  for (const [title, list] of [[COPY.specialRunningNeeds, special.running || rule.running], [COPY.specialFullNeeds, special.full || rule.full]]) {
    box.append(node('p', 'special-needs-title', title));
    const lines = node('ul', 'special-needs');
    for (const need of list) lines.append(needLine(need, special.id, hover));
    box.append(lines);
  }
  // Elves living in the Workshop or its companions, and what they add
  if (arcology && special.fv === 'workshop') {
    if (special.elves > 0) box.append(node('p', 'special-bonus is-now special-elves', fill(COPY.elvesAtWork, { count: special.elves, percent: percentOf(special.elves * ELVES_AT_WORK.each) })));
    box.append(node('p', 'special-bonus', fill(COPY.elvesAtWorkNote, { each: percentOf(ELVES_AT_WORK.each), most: ELVES_AT_WORK.most })));
  }
  if (arcology) box.append(effectsBlock(special.fv, special.level));
  else for (const step of ['running', 'full']) box.append(node('p', `special-bonus${placed && special.level === step ? ' is-now' : ''}`, bonusText(special.fv, step)));
  if (arcology && special.counted === false) box.append(node('p', 'special-bonus', COPY.specialSpare));
  return box;
}
