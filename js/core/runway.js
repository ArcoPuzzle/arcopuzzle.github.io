import { dailyPath, datesFrom, easternDate } from './daily.js';
import { DAILY_RUNWAY_PROBE, DAILY_RUNWAY_MAX } from '../config.js';

// How far ahead Dailies are generated (Run FL2): asks for each day's file until one is missing
// has(path): settles to true when the site serves the file
export async function dailyRunway(has, now = new Date()) {
  const days = datesFrom(easternDate(now), DAILY_RUNWAY_MAX + 1).slice(1);
  let count = 0;
  while (count < days.length) {
    const block = days.slice(count, count + DAILY_RUNWAY_PROBE);
    const found = await Promise.all(block.map((date) => has(dailyPath(date))));
    const gap = found.indexOf(false);
    count += gap < 0 ? block.length : gap;
    if (gap >= 0) break;
  }
  return { days: count, until: count > 0 ? days[count - 1] : null };
}
