import { COPY } from './copy.js';
import { node, pressButton } from './svgkit.js';
import { badgeSvg } from './badgeart.js';
import { FROST_LINE } from '../config.js';

const SEAL_BADGE = { id: 'groundbreaker', art: 'groundbreaker', style: 'seal', colour: '#6e1b24' }; // the wax seal on the note
const SEAL_PX = 104; // seal size

// The event's first day, as the timeline writes its dates
const startDay = () => new Date(`${FROST_LINE.start}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// The Beta file, open: a timeline, live counts and Ken's note (Run FL2)
// stats: {players, dailies, best} or null when the Worker did not answer
// frost: the event is open, so its milestone may show
export function betaPage(stats, onBack, { frost = false } = {}) {
  const page = node('div', 'beta-page');
  const sheet = node('article', 'beta-sheet');
  const past = node('section', 'beta-timeline');
  const list = node('ol', 'beta-milestones');
  for (const [date, text, event] of COPY.betaMilestones) {
    if (event && !frost) continue;
    const entry = node('li', 'beta-milestone');
    entry.append(node('span', 'beta-date', date || startDay()), node('span', 'beta-text', text));
    list.append(entry);
  }
  past.append(node('h3', 'beta-heading', COPY.betaTimeline), list);
  const side = node('div', 'beta-side');
  const counts = node('section', 'beta-stats');
  counts.append(node('h3', 'beta-heading', COPY.betaStats));
  if (stats) {
    const row = node('div', 'beta-counts');
    const shown = [[stats.players, COPY.betaPlayers], [stats.dailies, COPY.betaDailies]];
    // No best before the first ranked Daily
    if (Number.isFinite(stats.best)) shown.push([stats.best, COPY.betaBest, '%']);
    for (const [value, label, unit = ''] of shown) {
      const count = node('p', 'beta-count');
      count.append(node('strong', 'beta-number', `${Number(value).toLocaleString('en-US')}${unit}`), node('span', 'beta-count-label', label));
      row.append(count);
    }
    counts.append(row);
  } else counts.append(node('p', 'beta-text', COPY.betaStatsNone));
  const letter = node('section', 'beta-letter');
  letter.append(node('h3', 'beta-heading', COPY.betaNoteTitle), ...COPY.betaNote.map((line) => node('p', 'beta-line', line)), node('p', 'beta-sign', COPY.betaNoteSign));
  const seal = node('span', 'beta-seal');
  seal.append(badgeSvg(SEAL_BADGE, { size: SEAL_PX, key: 'beta' }));
  letter.append(seal);
  side.append(counts, letter);
  sheet.append(node('h2', 'beta-title', COPY.betaTitle), past, side);
  page.append(sheet, pressButton('room-button room-back', COPY.shelfBack, onBack));
  return page;
}
