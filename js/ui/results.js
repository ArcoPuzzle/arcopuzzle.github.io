import { HOLIDAY_SPIRIT, SANTAS_LIST } from '../config.js';
import { isLadderKey } from '../core/ladderrewards.js';
import { COPY } from './copy.js';
import { causeText, parWords } from './scoretab.js';
import { shareText, shortShareText, dailyNumber } from '../core/puzzleplay.js';
import { applyFrame } from './residentview.js';
import { applicationWaiting } from '../core/application.js';
import { rungRewards } from './rungrewards.js';
import { makeEnvelope, setWaiting, swoopEnvelope } from './envelope.js';
import { showPicture } from './portrait.js';
import { festiveWaiting, markFestiveOpened } from './festivearrival.js';

const percentOf = (share) => Math.round(share * 100);
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, name) => String(values[name]));

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

const signed = (value) => (value > 0 ? `+${value}` : String(value));

// Title of the share text, before the share of par
export function shareTitle(game) {
  if (game.kind === 'ladder') return `${COPY.resultsShareTitle} ${COPY.ladderShareTitle} ${game.number}`;
  return game.kind === 'daily' ? `${COPY.resultsShareTitle} ${COPY.puzzleDaily} #${dailyNumber(game.date)}` : `${COPY.resultsShareTitle} ${COPY.puzzleInfinite} ${game.seed}`;
}

const SHARE_DATE = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }; // date in the short share

// Title of the short share: the Daily's date, or the Infinite seed
export function shortShareTitle(game) {
  if (game.kind === 'ladder') return `${COPY.resultsShareTitle} ${COPY.ladderShareTitle} ${game.number}`;
  return game.kind === 'daily' ? `${COPY.resultsShareTitle} ${COPY.puzzleDaily} ${new Date(`${game.date}T00:00:00Z`).toLocaleDateString('en-US', SHARE_DATE).replace(',', '')}` : `${COPY.resultsShareTitle} ${COPY.puzzleInfinite} ${game.seed}`;
}

// Link shared under the grid: this page without its query
const siteLink = () => `${location.origin}${location.pathname}`;

// Results sheet after Submit: score, breakdown, share grid, Show par
// hooks: recordOf(id), nameOf(id), portrait(record), showPar(), hidePar(), stats(game) as [label, value] pairs,
// loadReward(game) for a Daily's application, openApplication(reward, game, points, flight, closed),
// openFestive(reward, flight, closed) resolves true once opened
export function setupResults(app, hooks) {
  const query = (selector) => document.querySelector(selector);
  const sheet = query('#results');
  const status = query('#resultsStatus');
  const share = query('#resultsShare');
  const parBar = query('#parBar');
  const parPanel = query('#parPanel');
  let shown = null;

  function residentBlock(resident, evaluation, contributions) {
    const record = hooks.recordOf(resident.id) || resident;
    const item = node('li', 'results-resident');
    const head = node('div', 'results-resident-head');
    const image = node('img', 'resident-portrait');
    image.alt = '';
    showPicture(image, hooks.portrait(record));
    applyFrame(image, record);
    const total = contributions.reduce((sum, entry) => sum + entry.points, 0);
    head.append(image, node('strong', 'results-name', resident.name), node('span', 'results-total', signed(total)));
    item.append(head);
    if (!evaluation || evaluation.home === null) item.append(node('p', 'need-reason', COPY.resultsUnplaced));
    const lines = node('ul', 'results-lines');
    for (const entry of contributions) {
      const line = node('li', `results-line ${entry.points > 0 ? 'is-gain' : entry.points < 0 ? 'is-loss' : ''}`);
      line.append(node('span', '', causeText(entry, hooks.recordOf, hooks.nameOf)), node('span', 'results-value', signed(entry.points)));
      lines.append(line);
    }
    item.append(lines);
    return item;
  }

  // Per-resident breakdown of one report into a list
  function fillResidents(list, report, game) {
    list.replaceChildren();
    const score = report.score;
    const byId = new Map(report.evaluations.map((entry) => [entry.id, entry]));
    for (const resident of game.puzzle.residents) {
      list.append(residentBlock(resident, byId.get(resident.id), score.contributions.filter((entry) => entry.resident === resident.id)));
    }
    // Unused pieces, demolition, site moves and festive pieces, each as one line
    for (const [kind, label] of [['unused', COPY.resultsUnusedLine], ['demolition', COPY.resultsDemolitionLine], ['site-move', COPY.resultsSiteMoveLine], ['festive', COPY.resultsFestiveLine]]) {
      const entry = score.contributions.find((item) => item.kind === kind);
      if (!entry) continue;
      const line = node('li', 'results-resident results-unused');
      line.append(node('span', '', `${label} (${entry.count})`), node('span', 'results-value', signed(entry.points)));
      list.append(line);
    }
  }

  // Played, streak, wins and best: the account's when signed in
  function fillStats() {
    const stats = query('#resultsStats');
    stats.replaceChildren();
    for (const [label, value] of hooks.stats(shown.game)) stats.append(node('dt', '', label), node('dd', '', String(value)));
    stats.hidden = stats.children.length === 0;
  }

  function render() {
    const { game, report } = shown;
    const score = report.score;
    query('#resultsPoints').textContent = String(score.points);
    const words = parWords(score.percent);
    query('#resultsPercent').textContent = `${score.percent}% ${COPY.scoreOfPar} (${COPY.resultsPar} ${game.puzzle.par.points})${words ? ` · ${words}` : ''}`;
    fillStats();
    fillResidents(query('#resultsResidents'), report, game);
    share.textContent = shareText({ title: shareTitle(game), residents: game.puzzle.residents, evaluations: report.evaluations, score, par: game.puzzle.par.points, link: siteLink() });
  }

  // A sealed rewards envelope opens the Tenancy Application; its note says when it waits
  const envelope = makeEnvelope();
  envelope.id = 'resultsEnvelope';
  // The festive envelope peeks out behind it until its turn (Frost Line)
  const stack = node('div', 'env-stack');
  stack.append(envelope);
  let festive = null;
  query('#resultsApplication').append(stack);
  function setFront(which) {
    stack.dataset.front = which;
  }
  function renderFestive(reward) {
    const waiting = festiveWaiting(reward);
    stack.classList.toggle('has-festive', waiting);
    if (!waiting) {
      if (festive) festive.remove();
      festive = null;
      setFront('rewards');
      return;
    }
    if (festive) return;
    festive = makeEnvelope({ festive: COPY.festiveFrom[reward.frost.piece] });
    festive.id = 'resultsFestive';
    festive.addEventListener('click', openFestive);
    stack.append(festive);
    setFront('rewards');
  }
  // Milk or cookies placed: what the extra roll brought (Frost Line)
  const frostNote = node('p', 'results-frost', '');
  frostNote.hidden = true;
  const listNote = node('p', 'results-frost', '');
  listNote.hidden = true;
  query('#resultsApplication').append(listNote, frostNote);
  function showReward(reward, game) {
    if (!shown || shown.game !== game) return;
    shown.reward = reward;
    query('#resultsApplication').hidden = !reward;
    setWaiting(envelope, Boolean(reward && applicationWaiting(reward)));
    const frost = reward && reward.frost;
    const dry = reward && reward.dry;
    frostNote.hidden = !frost && !dry;
    // Santa's list raised these chances (Run B1)
    const listed = !!reward && !!reward.santasList;
    listNote.hidden = !listed;
    if (listed) listNote.textContent = fill(isLadderKey(reward.date) ? COPY.santasListRung : COPY.santasListDaily, { offer: percentOf(SANTAS_LIST.offer), delivery: percentOf(SANTAS_LIST.delivery), spirit: percentOf(SANTAS_LIST.spirit), usual: percentOf(HOLIDAY_SPIRIT) });
    // Milk or cookies stood without their supply
    if (dry) frostNote.textContent = COPY.festiveDry[dry];
    renderFestive(reward);
    const own = reward && reward.festive;
    if (frost && frost.held) frostNote.textContent = frost.delivery ? COPY.frostRewardHeld : fill(COPY.frostRewardHeldResident, { name: frost.name });
    else if (frost && own) frostNote.textContent = festiveWaiting(reward) ? COPY.festiveWaitingNote : own.delivery !== undefined ? COPY.festiveOpenedDelivery : fill(COPY.festiveArrival, { name: frost.name });
    else if (frost) frostNote.textContent = frost.full ? COPY.frostRewardHeld : frost.delivery ? COPY.frostRewardMilk : fill(COPY.frostRewardCookies, { name: frost.name });
  }

  // The rewards strip of a finished rung; null clears it
  function showRung(rewards) {
    const strip = query('#resultsRung');
    strip.replaceChildren(...(rewards ? rungRewards(rewards) : []));
    strip.setAttribute('aria-label', COPY.rungRewardsLabel);
    strip.hidden = !rewards;
  }

  // A stored result's reward, when none came with the submit
  function askReward(game) {
    if (game.kind === 'daily') hooks.loadReward(game).then((reward) => reward && shown && !shown.reward && showReward(reward, game));
  }

  function open(report, game, note = '') {
    leavePar();
    query('#resultsApplication').hidden = true;
    renderFestive(null);
    showRung(null);
    query('#resultsBreakdown').open = false;
    shown = { report, game, par: null, reward: null };
    askReward(game);
    status.textContent = note;
    render();
    sheet.hidden = false;
    query('#resultsClose').focus();
  }

  // Par mode ends: back to the player's layout
  function leavePar() {
    if (parBar.hidden) return;
    parBar.hidden = true;
    parPanel.hidden = true;
    hooks.hidePar();
  }

  function close() {
    sheet.hidden = true;
    leavePar();
  }

  // New account stats arrived for the shown result
  function refreshStats() {
    if (shown) fillStats();
  }

  query('#resultsClose').addEventListener('click', close);
  // Back from an envelope with another still waiting: the sheet returns
  function comeBack(current, front) {
    if (shown !== current || app.game !== current.game || app.mode !== 'puzzle') return;
    sheet.hidden = false;
    requestAnimationFrame(() => {
      setFront(front);
      (front === 'festive' && festive ? festive : query('#resultsClose')).focus();
    });
  }
  async function openFestive() {
    if (!shown || !shown.reward || !festive) return;
    if (stack.dataset.front !== 'festive') return setFront('festive');
    const current = shown;
    const { reward, game } = current;
    const flight = hooks.reducedMotion && hooks.reducedMotion() ? null : swoopEnvelope(festive);
    close();
    const opened = await hooks.openFestive(reward, flight ? await flight : null, () => comeBack(current, 'rewards'));
    if (!opened) return;
    markFestiveOpened(reward);
    if (shown === current) showReward(reward, game);
  }
  // The results go, the envelope flies to the middle and opens into the form
  envelope.addEventListener('click', async () => {
    if (!shown || !shown.reward) return;
    if (stack.dataset.front === 'festive') return setFront('rewards');
    const current = shown;
    const { reward, game, report } = current;
    const flight = hooks.reducedMotion && hooks.reducedMotion() ? null : swoopEnvelope(envelope);
    close();
    hooks.openApplication(reward, game, report.score.points, flight ? await flight : null, () => festive && comeBack(current, 'festive'));
  });
  // Share: the short result, Wordle style
  query('#resultsShareButton').addEventListener('click', async () => {
    const { game, report } = shown;
    const text = shortShareText({ title: shortShareTitle(game), percent: report.score.percent, residents: game.puzzle.residents, evaluations: report.evaluations, link: siteLink() });
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = COPY.resultsShared;
    } catch {
      share.textContent = text;
      query('#resultsBreakdown').open = true;
      window.getSelection().selectAllChildren(share);
      status.textContent = COPY.resultsCopyFailed;
    }
  });
  query('#resultsCopy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(share.textContent);
      status.textContent = COPY.resultsCopied;
    } catch {
      // The grid stays selectable when the clipboard is blocked
      query('#resultsBreakdown').open = true;
      window.getSelection().selectAllChildren(share);
      status.textContent = COPY.resultsCopyFailed;
    }
  });
  // Show par: the sheet steps aside, par builds in, its breakdown waits in a side panel
  query('#resultsPar').addEventListener('click', async () => {
    sheet.hidden = true;
    parBar.hidden = false;
    parPanel.hidden = false;
    parPanel.open = true;
    query('#parText').textContent = `${shown.game.puzzle.par.points} ${COPY.scorePts}`;
    query('#parStatus').textContent = COPY.resultsParLoading;
    query('#parResidents').replaceChildren();
    hooks.showPar();
    const current = shown;
    try {
      current.par = current.par || (await hooks.parReport(current.game.puzzle));
    } catch {
      query('#parStatus').textContent = '';
      return;
    }
    if (shown !== current || parBar.hidden) return;
    query('#parStatus').textContent = '';
    fillResidents(query('#parResidents'), current.par, current.game);
  });
  query('#parBack').addEventListener('click', leavePar);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sheet.hidden) close();
  });
  // Another world or tab closes the sheet and any par on show
  app.modeListeners.push((mode) => {
    if (mode !== 'puzzle' && mode !== 'drawing') close();
  });

  return {
    open,
    close,
    refreshStats,
    showReward,
    askReward,
    showRung,
    // A line under the result, such as what a Ladder submit saved
    note(text) {
      status.textContent = text;
    },
    // A pick or opening elsewhere updates the shown note
    rewardChanged(reward) {
      if (shown && shown.reward && reward && shown.reward.date === reward.date) showReward(reward, shown.game);
    },
    isOpen: () => !sheet.hidden || !parBar.hidden,
  };
}
