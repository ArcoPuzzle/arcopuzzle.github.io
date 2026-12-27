import { FROST_SPECIALS, SPECIAL_NEAR_CELLS, SPECIAL_KIND_CELLS, SPECIAL_CROWD, SPECIAL_BONUS, EVENT_WARM_CELLS, WINTER_CROSS_CELLS, FESTIVE_RESIDENTS } from '../config.js';
import { COPY } from './copy.js';
import { pickCounts, withArticles } from './plural.js';

// Frost Line special modules (Run E3): level and each need on the tray card and in the inspector, with a hover that lights what meets or misses it

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// Filled copy with count words and a or an
const fill = (template, values) => withArticles(pickCounts(template, (name) => values[name]).replace(/\{(\w+)\}/g, (match, name) => String(values[name])));

// Cells each need reads, for its line
const NEED_CELLS = { snow: WINTER_CROSS_CELLS, nolights: EVENT_WARM_CELLS, near: SPECIAL_NEAR_CELLS, crowd: SPECIAL_CROWD.cells, kind: SPECIAL_KIND_CELLS, planted: SPECIAL_NEAR_CELLS };

// One need as words
export function needText(need) {
  const kind = need.kind && FESTIVE_RESIDENTS[need.kind] ? COPY.festiveKindRunning[need.kind] || FESTIVE_RESIDENTS[need.kind].label.toLowerCase() : '';
  const named = !!kind && COPY.festiveKindNamed.includes(need.kind);
  const crop = need.crop && COPY.crops[need.crop] ? COPY.crops[need.crop].name : need.crop || '';
  const piece = need.fv ? COPY.festiveModuleNames[need.fv] || need.fv : '';
  const template = (named && COPY.specialNeeds[`${need.id}Named`]) || COPY.specialNeeds[need.id] || need.id;
  const text = fill(template, { cells: NEED_CELLS[need.id] || 0, floor: need.floor, piece, count: SPECIAL_CROWD.count, kind, crop });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// The bonus a level gives, as words
export function bonusText(fv, level) {
  const bonus = SPECIAL_BONUS[level];
  if (!bonus) return '';
  return fill(COPY.specialBonus, { level: COPY.specialLevels[level], reach: bonus.reach, happy: bonus.happy, serves: bonus.serves, group: COPY.specialGroups[FROST_SPECIALS[fv].serves] || FROST_SPECIALS[fv].serves });
}

// The pieces and residents a need's hover lights: what meets it, or what stands in its way; the special itself when nothing else
export function needFocus(need, specialId) {
  const modules = need.modules && need.modules.length > 0 ? [...need.modules] : need.residents && need.residents.length > 0 ? [] : [specialId];
  return { modules, residents: [...(need.residents || [])], level: null, rings: [], lines: [], shapes: [], tone: need.met ? 'want' : 'hate' };
}

// One need line: words and a Met or Missing chip; needs of a piece not placed show the words alone
function needLine(need, specialId, hover) {
  const line = node('li', `special-need${need.met === undefined ? '' : need.met ? ' is-met' : ' is-missing'}`);
  line.append(node('span', 'special-need-text', needText(need)));
  if (need.met !== undefined) line.append(node('span', `chip ${need.met ? 'chip-full' : 'chip-dry'}`, need.met ? COPY.specialMet : COPY.specialMissing));
  if (hover && need.met !== undefined) {
    line.tabIndex = 0;
    const on = () => hover(needFocus(need, specialId));
    const off = () => hover(null);
    line.addEventListener('pointerenter', on);
    line.addEventListener('focus', on);
    line.addEventListener('pointerleave', off);
    line.addEventListener('blur', off);
  }
  return line;
}

// The level and both need lists; special: a judged special, or {fv} for one not placed; compact for the tray card
export function specialBlock(special, { hover = null, compact = false } = {}) {
  const rule = FROST_SPECIALS[special.fv];
  const box = node('div', `special-block${compact ? ' is-compact' : ''}`);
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
  if (!compact) for (const step of ['running', 'full']) box.append(node('p', `special-bonus${placed && special.level === step ? ' is-now' : ''}`, bonusText(special.fv, step)));
  return box;
}
