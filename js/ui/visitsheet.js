import { COPY } from './copy.js';
import { SANTA_VISIT } from '../config.js';
import { visitTasks } from '../core/santavisit.js';
import { node, pressButton, fill } from './svgkit.js';
import { percentText } from './rewardsheet.js';

// Santa's tag on the Ladder's clip and the sheet behind it, or the Humbug's after him
const PERCENT = 100; // rows are in percent

// A row's value as signed percent
const rowValue = (row) => `${row.value < 0 ? '-' : row.id === 'base' ? '' : '+'}${percentText(Math.abs(row.value) / PERCENT)}`;
const rowName = (row) => `${COPY.visitRows[row.id]}${row.count === undefined ? '' : ` (${row.count})`}${row.level ? `, ${COPY.specialLevels[row.level]}` : ''}`;

// The paper tag tied to the clip
export function visitTag(visit, onOpen) {
  const words = { name: COPY.visitNames[visit.kind], value: percentText(visit.chance) };
  const tag = pressButton('clip-tag', undefined, () => onOpen(tag));
  tag.setAttribute('aria-label', fill(COPY.visitTagLabel, words));
  tag.append(node('span', 'clip-tag-paper', fill(COPY.visitTag, words)));
  return tag;
}

// One thing to do, ticked once it is done
function taskLine(task) {
  const text = task.id === 'workshop' ? COPY.visitWorkshop[task.level || 'none'] : fill(COPY.visitTasks[task.id], { ...task, hate: SANTA_VISIT.hate });
  const line = node('li', `visit-task${task.done ? ' is-done' : ''}`);
  const tick = node('span', 'visit-tick', task.done ? '✓' : '');
  if (task.done) {
    tick.setAttribute('role', 'img');
    tick.setAttribute('aria-label', COPY.visitDone);
  }
  line.append(tick, node('span', '', text));
  if (task.id === 'perks') line.append(node('span', 'visit-note', fill(COPY.visitTasks.perksNote, SANTA_VISIT.perk)));
  return line;
}

// Every row, the chance, what raises it and the one rule
export function visitSheet(visit) {
  const sheet = node('div', 'visit-sheet');
  const rows = node('dl', 'visit-rows');
  for (const row of visit.rows) rows.append(node('dt', '', rowName(row)), node('dd', '', rowValue(row)));
  rows.append(node('dt', 'is-total', COPY.visitTotal), node('dd', 'is-total', percentText(visit.chance)));
  const tasks = node('ul', 'visit-tasks');
  tasks.append(...visitTasks(visit).map(taskLine));
  sheet.append(node('p', 'visit-from', COPY.visitFrom), rows, node('h4', 'visit-how', COPY.visitHow), tasks, node('p', 'visit-rule', COPY.visitRule));
  return sheet;
}
