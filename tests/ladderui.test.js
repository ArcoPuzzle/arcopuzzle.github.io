import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';
import { WEATHER_CARDS, WEATHER_RULES, WEATHER_PARTICLES, LADDER } from '../js/config.js';
import { rungId, ladderLength, ladderOrder } from '../js/core/ladder.js';
import { cropById } from '../js/core/crops.js';

installFakeDom();
const { clipboardRows, weatherLines, createLadder } = await import('../js/ui/ladderplay.js');
const { clipboardList, orderLines } = await import('../js/ui/frostdesk.js');
const { shownPages, showEventPages, searchHelp } = await import('../js/ui/helpwiki.js');
const { introLines } = await import('../js/ui/puzzleintro.js');
const { shareTitle } = await import('../js/ui/results.js');
const { rungRewards } = await import('../js/ui/rungrewards.js');

const PUZZLES = new URL('../puzzles/', import.meta.url);
const readText = async (path) => readFileSync(new URL(path, PUZZLES), 'utf8');
const state = (id, position, kind, extra = {}) => ({ id, position, state: kind, opens: '2027-01-0' + (position + 1), result: null, weather: 'blizzard', ...extra });
const texts = (elements) => elements.map((element) => element.textContent);

test('every card has a name, rule lines with their numbers filled, a Handbook section and particles', () => {
  for (const card of WEATHER_CARDS) {
    assert.ok(COPY.weatherNames[card], card);
    const lines = weatherLines(card);
    assert.ok(lines.length > 0);
    for (const line of lines) assert.ok(!/\{\w+\}/.test(line) && !/[\u2013\u2014]/.test(line), line);
    assert.ok(WEATHER_PARTICLES[card], card);
  }
  assert.ok(weatherLines('blizzard')[0].includes(String(WEATHER_RULES.blizzard.above)));
  showEventPages(true);
  const ladder = shownPages().find((page) => page.id === 'ladder');
  assert.ok(ladder);
  for (const card of WEATHER_CARDS) assert.ok(ladder.sections.some((section) => section.id === card), card);
  showEventPages(false);
});

test('the Ladder page shows in the Handbook only while the event is open', () => {
  showEventPages(false);
  assert.ok(!shownPages().some((page) => page.id === 'ladder'));
  assert.deepEqual(searchHelp('blizzard'), []);
  showEventPages(true);
  assert.ok(searchHelp('blizzard').some((hit) => hit.page === 'ladder'));
  showEventPages(false);
});

test('clipboard rows: done with score and par percent, open to play, waiting, locked with its date', () => {
  const rows = clipboardRows([
    state('r05', 0, 'done', { result: { points: 140, percent: 118, flakes: 1 } }),
    state('r11', 1, 'open'),
    state('r02', 2, 'waiting'),
    state('r30', 3, 'locked', { opens: '2027-01-04' }),
  ]);
  assert.deepEqual(rows.map((row) => row.title), ['Rung 1', 'Rung 2', 'Rung 3', 'Rung 4']);
  assert.equal(rows[0].line, '140 pts · 118% of par');
  assert.equal(rows[0].action, COPY.ladderReplay);
  assert.equal(rows[1].action, COPY.ladderPlay);
  assert.equal(rows[2].line, COPY.ladderWaiting);
  assert.equal(rows[2].action, null);
  assert.equal(rows[3].line, 'Opens on Jan 4');
  assert.equal(rows[3].action, null);
  assert.equal(rows[1].weather, 'Blizzard');
});

test('clipboard: every rung a tile, the open one picked; only open and finished rungs play; signed out asks to sign in', () => {
  const played = [];
  const list = document.createElement('div');
  list.append(...clipboardList({ states: [state('r05', 0, 'done', { result: { points: 1, percent: 100, flakes: 2 } }), state('r11', 1, 'open'), state('r02', 2, 'locked')] }, (row) => played.push(row.id)));
  const tiles = list.querySelectorAll('.rung-tile');
  assert.equal(tiles.length, 3);
  assert.equal(list.querySelector('.rung-title').textContent, 'Rung 2', 'the open rung first');
  assert.equal(tiles[0].querySelectorAll('.is-earned').length, 2, 'snowflakes earned on a finished rung');
  for (const tile of tiles) {
    tile.click();
    const play = list.querySelector('.rung-play');
    if (play) play.click();
  }
  assert.deepEqual(played, ['r05', 'r11']);
  assert.equal(clipboardList({ signedOut: true }, () => {})[0].textContent, COPY.ladderSignIn);
  assert.deepEqual(texts(clipboardList({ error: 'closed' }, () => {})), [COPY.ladderClosed]);
});

test('clipboard weeks: 35 rungs a page, later days show only a number, tomorrow and a held Special build say so', () => {
  const list = document.createElement('div');
  const states = Array.from({ length: 37 }, (unused, position) => state(position < 4 ? `r0${position + 1}` : null, position, position < 2 ? 'done' : position === 2 ? 'open' : position === 3 ? 'held' : 'locked', { opens: '2027-01-08', result: position < 2 ? { points: 120, percent: 110, flakes: 1 } : null, weather: position < 4 ? 'thaw' : 'blizzard', ...(position === 4 ? { next: true } : {}) }));
  list.append(...clipboardList({ states }, () => {}));
  let tiles = list.querySelectorAll('.rung-tile');
  assert.equal(tiles.length, 35);
  assert.equal(tiles[3].querySelector('.rung-words-small').textContent, 'Finish 3 rungs to unlock');
  assert.equal(tiles[4].querySelector('.rung-words-small').textContent, 'Tomorrow');
  for (const tile of tiles.slice(5)) {
    assert.equal(tile.textContent, tile.querySelector('.rung-number').textContent);
    assert.equal(tile.querySelector('.weather-glyph'), null, 'no weather given away');
    assert.doesNotMatch(tile.getAttribute('aria-label'), /Blizzard/);
  }
  tiles[8].click();
  assert.doesNotMatch(list.querySelector('.rung-card').textContent, /Blizzard/);
  assert.equal(list.querySelector('.rung-page.is-back'), null, 'nothing before the first page');
  list.querySelector('.rung-page.is-on').click();
  tiles = list.querySelectorAll('.rung-tile');
  assert.equal(tiles.length, 2);
  assert.equal(list.querySelector('.rung-page.is-on'), null);
  list.querySelector('.rung-page.is-back').click();
  assert.equal(list.querySelectorAll('.rung-tile').length, 35);
});

test('clipboard notes: snowflakes in shares of a rung par, and the weather has no schedule', () => {
  const list = document.createElement('div');
  list.append(...clipboardList({ states: [state('r11', 0, 'open')] }, () => {}));
  assert.deepEqual(texts(list.querySelectorAll('.rung-flakes')), ['111% of par', '139% of par', '167% of par']);
  assert.equal(list.querySelector('.rung-schedule').textContent, "The weather doesn't follow a schedule: a gentle first day can be followed by the storm of the season. Rungs stay open until the Frost Line ends, so if one doesn't feel right today, come back to it.");
});

test('clipboard after the event: finished rungs with their scores, nothing to play', () => {
  const list = document.createElement('div');
  list.append(...clipboardList({ closed: true, states: [state('r05', 0, 'done', { result: { points: 120, percent: 110 } })] }, () => assert.fail('nothing plays')));
  assert.equal(list.children[0].textContent, COPY.ladderEnded);
  assert.equal(list.querySelector('.rung-play'), null);
  assert.ok(list.querySelector('.rung-line').textContent.includes('120 pts'));
  assert.equal(clipboardList({ closed: true, states: [] }, () => {})[0].textContent, COPY.ladderEndedNone);
});

test('snowflakes show only on the order form, with the explainer the first time', () => {
  const first = orderLines({ states: [], snowflakes: 4 }, true);
  assert.equal(first[0].textContent, COPY.snowflakesExplainer);
  assert.equal(COPY.snowflakesExplainer, 'Snowflakes are earned on the Ladder and melt when the Frost Line ends. They are only for the Exchange.');
  assert.ok(first.some((element) => element.textContent === `${COPY.snowflakesLabel}4`));
  const later = orderLines({ states: [], snowflakes: 4 }, false);
  assert.ok(!later.some((element) => element.textContent === COPY.snowflakesExplainer));
  assert.ok(orderLines({ test: true, states: [] }, false).some((element) => element.textContent.includes(COPY.snowflakesTest)));
  // No other screen names snowflakes
  for (const file of ['../js/ui/results.js', '../js/ui/puzzle.js', '../js/ui/scoretab.js', '../index.html']) {
    assert.ok(!/snowflake/i.test(readFileSync(new URL(file, import.meta.url), 'utf8')), file);
  }
});

test('a finished rung: snowflakes earned, and a seed packet with its plant, rarity and place', () => {
  const box = document.createElement('div');
  box.append(...rungRewards({ flakes: 2, seed: 'poinsettia' }));
  assert.equal(box.querySelectorAll('.is-earned').length, 2);
  assert.equal(box.querySelectorAll('.is-missing').length, 1);
  assert.equal(box.querySelector('.tin-name').textContent, COPY.crops.poinsettia.name);
  assert.equal(box.querySelector('.tin-state').textContent, COPY.tinTiers[cropById('poinsettia').tier]);
  assert.equal(box.querySelector('.tin-about').textContent, COPY.rungSeedNew);
  const known = document.createElement('div');
  known.append(...rungRewards({ flakes: 1, seed: 'poinsettia', known: true }));
  assert.equal(known.querySelector('.tin-about').textContent, COPY.rungSeedKnown);
  assert.ok(known.textContent.includes(COPY.rungFlakeOne));
  const none = document.createElement('div');
  none.append(...rungRewards({ flakes: 0 }));
  assert.equal(none.querySelector('.rung-packet'), null, 'no packet, no card');
  assert.equal(none.querySelectorAll('.is-earned').length, 0);
});

test('the test page: every rung open, a finish noted in memory only, nothing sent', async () => {
  const calls = [];
  const api = new Proxy({}, { get: (target, name) => () => calls.push(name) });
  const ladder = createLadder({ api, readText, today: () => '2026-12-01', test: true });
  const view = await ladder.load();
  assert.ok(view.test);
  assert.equal(view.snowflakes, null);
  assert.ok(view.states.every((entry) => entry.state === 'open'));
  const ids = JSON.parse(await readText(`${LADDER.folder}/${LADDER.index}.json`)).rungs.map((rung) => rung.id);
  assert.deepEqual(view.states.slice(0, ladderLength()).map((entry) => entry.id), ladderOrder(LADDER.testAccount, ids));
  assert.deepEqual(view.states.map((entry) => entry.id).sort(), [...ids].sort(), 'every rung of the pool, spares included');
  const puzzle = await ladder.rung(view.states[0].id);
  assert.ok(puzzle && puzzle.weather);
  const sent = await ladder.submit({ rung: puzzle.ladder.rung, puzzle }, { layout: puzzle.par.layout, points: puzzle.par.points, percent: 100 });
  assert.ok(sent.ok && sent.test);
  assert.equal(sent.data.flakes, 0, 'par alone pays no snowflake');
  const better = await ladder.submit({ rung: view.states[1].id, puzzle }, { layout: puzzle.par.layout, points: puzzle.par.points * 2, percent: 200 });
  assert.equal(better.data.flakes, 3, 'the results strip gets the snowflakes');
  const after = await ladder.load();
  assert.equal(after.states[0].state, 'done');
  assert.deepEqual(calls, [], 'no account call on the test page');
});

test('a rung on the puzzle card and in the share title', () => {
  const game = { kind: 'ladder', number: 4, puzzle: { seed: 'frostline-rung-r09', weather: 'coldsnap', residents: [1, 2, 3, 4, 5] } };
  const lines = introLines(game);
  assert.equal(lines.title, 'RUNG 4 · COLD SNAP');
  assert.equal(lines.line, 'FROST LINE LADDER · 5 RESIDENTS');
  assert.equal(lines.seed, null, 'no seed line on a rung');
  assert.ok(shareTitle(game).endsWith(`${COPY.ladderShareTitle} 4`));
  assert.equal(rungId(8), 'r09');
});
