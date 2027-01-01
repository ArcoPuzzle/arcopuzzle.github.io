import { COPY } from './copy.js';
import { LADDER, SPECIAL_RUNG, WEATHER_RULES } from '../config.js';
import { wholePool, rungStates, indexPath, rungPath, rungFlakes } from '../core/ladder.js';
import { parsePuzzle } from '../core/daily.js';
import { weatherOf } from '../core/weather.js';
import { openNoteSheet } from './notesheet.js';
import { openHelp } from './helpwiki.js';

// The Ladder in the browser (Frost Line, Run E2): the clipboard's rows, rung files, the weather card and submits
const DATE_PARTS = { month: 'short', day: 'numeric', timeZone: 'UTC' }; // Jan 4

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => (values[name] === undefined ? match : String(values[name])));
const shortDate = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', DATE_PARTS);

// A card's rule lines with its numbers from config
// special: a Special build rung's module id (Run E3)
export function weatherLines(card, special = null) {
  const rule = WEATHER_RULES[card] || {};
  return (COPY.weatherRules[card] || []).map((line) => fill(line, { above: rule.above, shelter: rule.shelter, floor: rule.floor, special: special ? COPY.festiveModuleNames[special] || special : undefined }));
}

// The paper weather card a rung opens with; onStart when it closes
export function openWeatherCard(card, { onStart = null, opener = null, special = null } = {}) {
  const sheet = openNoteSheet({
    title: COPY.weatherNames[card] || card,
    lines: weatherLines(card, special),
    link: { label: COPY.weatherCardHandbook, onClick: () => openHelp(`ladder#${card}`) },
    close: COPY.weatherCardStart,
    opener,
    onClose: onStart,
  });
  sheet.element.classList.add('is-weather');
  sheet.element.dataset.weather = card;
  const box = sheet.element.querySelector('.note-sheet-box');
  const kicker = document.createElement('p');
  kicker.className = 'note-sheet-kicker';
  kicker.textContent = COPY.weatherCardKicker;
  box.prepend(kicker);
  return sheet;
}

const heldText = () => fill(COPY.ladderHeld, { count: SPECIAL_RUNG.needs });

// Clipboard rows from the ladder's states: number, weather name, state and its line
// closed: after the event, results only, nothing to play
export function clipboardRows(states, closed = false) {
  return states.map((entry) => {
    const number = entry.position + 1;
    // Later days keep their weather to themselves
    const card = entry.state === 'locked' ? null : entry.weather;
    const weather = COPY.weatherNames[card] || '';
    const line = entry.state === 'done' ? fill(COPY.ladderDone, { points: entry.result.points, percent: entry.result.percent })
      : entry.state === 'locked' ? fill(COPY.ladderLocked, { date: shortDate(entry.opens) })
        : entry.state === 'held' ? heldText() : entry.state === 'waiting' ? COPY.ladderWaiting : '';
    const action = closed ? null : entry.state === 'open' ? COPY.ladderPlay : entry.state === 'done' ? COPY.ladderReplay : null;
    return { id: entry.id, number, title: fill(COPY.ladderRung, { number }), weather, card, state: entry.state, line, action, ...(entry.state === 'held' ? { mark: heldText() } : entry.next ? { mark: COPY.ladderTomorrow } : {}), flakes: entry.result ? entry.result.flakes || 0 : 0 };
  });
}

// readText(path): a file under puzzles/ as text, or null; api: the account calls; test: the event test page
export function createLadder({ api, readText, today, test = false }) {
  let pool = null;
  // The test page keeps finished rungs until a refresh, nothing more
  const testDone = {};

  async function poolOf() {
    if (pool) return pool;
    const text = await readText(indexPath());
    const index = text ? JSON.parse(text) : null;
    if (!index || !Array.isArray(index.rungs)) return null;
    pool = { ids: index.rungs.map((rung) => rung.id), weather: Object.fromEntries(index.rungs.map((rung) => [rung.id, rung.weather])) };
    return pool;
  }

  // The clipboard's view: states with weather, the snowflakes (null on the test page), or why there is none
  async function load() {
    if (test) {
      const known = await poolOf().catch(() => null);
      if (!known) return { error: 'failed' };
      const order = wholePool(LADDER.testAccount, known.ids);
      return { test: true, states: rungStates(order, testDone, today(), { all: true }).map((entry) => ({ ...entry, weather: known.weather[entry.id] })), snowflakes: null };
    }
    if (!api.user()) return { signedOut: true };
    const result = await api.ladder();
    if (!result.ok) return { error: result.error === 'event-closed' ? 'closed' : 'failed' };
    return { states: result.data.states, snowflakes: result.data.snowflakes, ...(result.data.visit ? { visit: result.data.visit } : {}), ...(result.data.closed ? { closed: true } : {}) };
  }

  // A rung's puzzle, checked, or null
  async function rung(id) {
    const text = await readText(rungPath(id));
    const puzzle = text ? parsePuzzle(text) : null;
    return puzzle && weatherOf(puzzle) && puzzle.ladder && puzzle.ladder.rung === id ? puzzle : null;
  }

  // A finished rung: the test page only notes it; an account sends the browser's fresh score
  async function submit(game, entry) {
    if (test) {
      const before = testDone[game.rung];
      testDone[game.rung] = before && before.points >= entry.points ? before : { points: entry.points, percent: entry.percent, flakes: before ? before.flakes : rungFlakes(game.puzzle, entry.points) };
      return { ok: true, test: true, data: { first: !before, points: entry.points, percent: entry.percent, flakes: testDone[game.rung].flakes } };
    }
    return api.ladderSubmit({ rung: game.rung, layout: entry.layout, points: entry.points, percent: entry.percent, happiness: entry.happiness });
  }

  return { load, rung, submit, test };
}
