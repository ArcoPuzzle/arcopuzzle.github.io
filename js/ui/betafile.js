import { COPY } from './copy.js';
import { node, pressButton } from './svgkit.js';

// The Beta file, open: a timeline, two live counts and Ken's note (Run FL2)
// stats: {players, dailies} or null when the Worker did not answer
export function betaPage(stats, onBack) {
  const page = node('div', 'beta-page');
  const sheet = node('article', 'beta-sheet');
  const past = node('section', 'beta-timeline');
  const list = node('ol', 'beta-milestones');
  for (const [date, text] of COPY.betaMilestones) {
    const entry = node('li', 'beta-milestone');
    entry.append(node('span', 'beta-date', date), node('span', 'beta-text', text));
    list.append(entry);
  }
  past.append(node('h3', 'beta-heading', COPY.betaTimeline), list);
  const side = node('div', 'beta-side');
  const counts = node('section', 'beta-stats');
  counts.append(node('h3', 'beta-heading', COPY.betaStats));
  if (stats) {
    const row = node('div', 'beta-counts');
    for (const [value, label] of [[stats.players, COPY.betaPlayers], [stats.dailies, COPY.betaDailies]]) {
      const count = node('p', 'beta-count');
      count.append(node('strong', 'beta-number', Number(value).toLocaleString('en-US')), node('span', 'beta-count-label', label));
      row.append(count);
    }
    counts.append(row);
  } else counts.append(node('p', 'beta-text', COPY.betaStatsNone));
  const letter = node('section', 'beta-letter');
  letter.append(node('h3', 'beta-heading', COPY.betaNoteTitle), ...COPY.betaNote.map((line) => node('p', 'beta-line', line)), node('p', 'beta-sign', COPY.betaNoteSign));
  side.append(counts, letter);
  sheet.append(node('h2', 'beta-title', COPY.betaTitle), past, side);
  page.append(sheet, pressButton('room-button room-back', COPY.shelfBack, onBack));
  return page;
}
