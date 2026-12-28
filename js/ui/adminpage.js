import { createApi } from './api.js';
import { COPY } from './copy.js';
import { DAILY_ZONE } from '../core/daily.js';
import { dailyRunway } from '../core/runway.js';
import { DAILY_RUNWAY_LEAST } from '../config.js';
import { hoursAndMinutes, PHASES } from '../core/frostline.js';

// Admin stats page (Run M14): the Worker decides who sees anything
const TEXT = COPY.admin;
const RARITIES = ['common', 'rare', 'landmark', 'exotic', 'event']; // listed in this order
const EVENT_TICK_MS = 20000; // the event line is redrawn this often
const SEARCH_WAIT_MS = 250; // typing pause before a search
const PLAYER_HASH = /^#player=(\d{1,6})$/; // a player page's address
const PLAYERS_HASH = '#players'; // the player list's address

const api = createApi(localStorage);
const root = document.getElementById('admin');
const stamp = new Intl.DateTimeFormat('en-US', { timeZone: DAILY_ZONE, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const dayName = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });

// Small DOM helpers; all text goes in as text
function el(tag, className = '', text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
const when = (ms) => (ms ? stamp.format(new Date(ms)) : TEXT.never);
const dayOf = (date) => dayName.format(new Date(`${date}T12:00:00Z`));
const percentOf = (value) => (value === null || value === undefined ? '-' : `${value}%`);

function show(...nodes) {
  root.replaceChildren(...nodes);
}

// Label and value rows
function facts(rows) {
  const list = el('dl', 'admin-facts');
  for (const [label, value] of rows) list.append(el('dt', '', label), el('dd', '', value));
  return list;
}

function table(columns, rows, className = '') {
  const node = el('table', `admin-table ${className}`.trim());
  const head = el('tr');
  for (const column of columns) head.append(el('th', '', column));
  node.append(el('thead'), el('tbody'));
  node.tHead.append(head);
  for (const row of rows) {
    const line = el('tr');
    for (const cell of row) line.append(el('td', '', cell));
    node.tBodies[0].append(line);
  }
  return node;
}

const section = (title, ...children) => {
  const node = el('section', 'admin-section');
  node.append(el('h2', '', title), ...children);
  return node;
};

function byRarity(counts) {
  const rows = RARITIES.filter((rarity) => counts[rarity]).map((rarity) => [COPY.rarityNames[rarity] || rarity, counts[rarity]]);
  return rows.length > 0 ? facts(rows) : el('p', 'admin-muted', TEXT.none);
}

function header(active) {
  const top = el('header', 'admin-top');
  const tabs = el('nav', 'admin-tabs');
  for (const [hash, label] of [['#overview', TEXT.overviewTab], [PLAYERS_HASH, TEXT.playersTab]]) {
    const link = el('a', hash === active ? 'is-on' : '', label);
    link.href = hash;
    tabs.append(link);
  }
  top.append(el('h1', '', TEXT.title), tabs);
  return top;
}

// Signed out: the sign-in form and nothing else
function signInForm(message = '') {
  const form = el('form', 'admin-signin');
  const name = el('input');
  Object.assign(name, { name: 'username', autocomplete: 'username', required: true });
  const word = el('input');
  Object.assign(word, { name: 'password', type: 'password', autocomplete: 'current-password', required: true });
  const nameLabel = el('label', '', TEXT.username);
  nameLabel.append(name);
  const wordLabel = el('label', '', TEXT.password);
  wordLabel.append(word);
  const button = el('button', '', TEXT.signIn);
  button.type = 'submit';
  form.append(el('h1', '', TEXT.title), el('p', '', TEXT.signInLead), nameLabel, wordLabel, button, el('p', 'admin-error', message));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    const result = await api.signIn(name.value.trim(), word.value);
    if (result.ok) route();
    else show(signInForm(result.error === 'offline' ? TEXT.offline : TEXT.wrongSignIn));
  });
  show(form);
}

function refusedView() {
  const button = el('button', 'admin-link', TEXT.signOut);
  button.addEventListener('click', async () => {
    await api.signOut();
    signInForm();
  });
  show(el('h1', '', TEXT.title), el('p', '', TEXT.refused), button);
}

// One admin request; a refusal clears the page
async function ask(path) {
  show(el('p', 'admin-muted', TEXT.loading));
  const result = await api.adminGet(path);
  if (result.ok) return result.data;
  if (result.status === 401) signInForm();
  else if (result.status === 403) refusedView();
  else show(header(''), el('p', 'admin-error', TEXT.offline));
  return null;
}

// Whether the site serves a file; an answer that never comes counts as missing
const served = (path) => fetch(path, { method: 'HEAD', cache: 'no-cache' }).then((response) => response.ok, () => false);

// Dailies ahead: the last generated day, and a warning when few are left
export function runwayLines({ days, until }) {
  const lines = [el('p', 'admin-runway', until ? fill(TEXT.dailiesUntil, { date: dayOf(until) }) : TEXT.dailiesNone)];
  if (days < DAILY_RUNWAY_LEAST) lines.push(el('p', 'admin-error admin-runway-short', fill(TEXT.dailiesShort, { days })));
  return lines;
}

const EVENT_TEXT = { [PHASES.live]: TEXT.frostOpen, [PHASES.grace]: TEXT.frostGrace, [PHASES.ended]: TEXT.frostEnded, [PHASES.off]: TEXT.frostOff };

// The event in one line, counting down to its start; the page loads again once it opens
function eventLine(event) {
  const line = el('p', 'admin-event');
  if (event.opensIn === null) {
    line.textContent = EVENT_TEXT[event.phase];
    return line;
  }
  const opensAt = Date.now() + event.opensIn;
  const draw = () => { line.textContent = fill(TEXT.frostOpensIn, hoursAndMinutes(opensAt - Date.now())); };
  draw();
  const timer = setInterval(() => {
    if (line.isConnected && Date.now() < opensAt) return draw();
    clearInterval(timer);
    if (line.isConnected) route();
  }, EVENT_TICK_MS);
  return line;
}

async function overviewView() {
  const data = await ask('/admin/overview');
  if (!data) return;
  const { returning } = data;
  const runway = el('div', 'admin-runway-box');
  dailyRunway(served).then((found) => runway.replaceChildren(...runwayLines(found)));
  const parts = [
    header('#overview'),
    ...(data.event ? [eventLine(data.event)] : []),
    ...(data.event && data.event.preview ? [el('p', 'admin-event admin-preview', fill(TEXT.frostPreview, { ids: data.event.preview.join(', ') }))] : []),
    runway,
    facts([
      [TEXT.accounts, data.accounts],
      [TEXT.activeToday, data.activeToday],
      [TEXT.activeWeek, data.activeWeek],
      [TEXT.dailiesPlayed, data.dailiesPlayed],
      [TEXT.averagePercent, percentOf(data.averagePercent)],
      [TEXT.returningNext, fill(TEXT.ofPlayers, { back: returning.nextBack, asked: returning.nextAsked })],
      [TEXT.returningWeek, fill(TEXT.ofPlayers, { back: returning.weekBack, asked: returning.weekAsked })],
      [TEXT.arcologiesFiled, data.arcologiesFiled],
    ]),
    section(TEXT.residentsSigned, byRarity(data.residents)),
  ];
  if (data.frost) {
    const frost = data.frost;
    parts.push(section(TEXT.frostTitle, facts([[TEXT.rungs, frost.rungs], [TEXT.climbers, frost.climbers], [TEXT.flakesEarned, frost.snowflakesEarned], [TEXT.flakesSpent, frost.snowflakesSpent], [TEXT.orders, frost.orders], [TEXT.gifts, frost.gifts]])));
  }
  parts.push(section(TEXT.daysTitle, table(TEXT.dayColumns, data.days.map((day) => [dayOf(day.day), day.signups, day.active, day.dailies, percentOf(day.average)]), 'admin-days')));
  show(...parts);
}

// Searchable list, a page at a time
async function playersView() {
  const box = el('input', 'admin-search');
  Object.assign(box, { type: 'search', placeholder: TEXT.search, value: sessionStorage.getItem('arco.admin.search') || '' });
  box.setAttribute('aria-label', TEXT.search);
  const list = el('ol', 'admin-players');
  const more = el('button', 'admin-link', TEXT.more);
  let next = null;
  let asked = 0;
  async function load(offset) {
    const mine = ++asked;
    const result = await api.adminGet(`/admin/players?q=${encodeURIComponent(box.value.trim())}&offset=${offset}`);
    if (mine !== asked) return;
    if (!result.ok) return result.status === 403 ? refusedView() : result.status === 401 ? signInForm() : list.replaceChildren(el('li', 'admin-error', TEXT.offline));
    if (offset === 0) list.replaceChildren();
    for (const row of result.data.players) {
      const item = el('li');
      const link = el('a', 'admin-player-row');
      link.href = `#player=${row.id}`;
      link.append(el('span', 'admin-id', row.playerId), el('span', 'admin-name', row.username), el('span', 'admin-muted', fill(TEXT.listLine, { played: row.played, seen: when(row.lastSeen) })));
      item.append(link);
      list.append(item);
    }
    if (offset === 0 && result.data.players.length === 0) list.append(el('li', 'admin-muted', TEXT.noPlayers));
    next = result.data.next;
    more.hidden = next === null;
  }
  let timer = 0;
  box.addEventListener('input', () => {
    sessionStorage.setItem('arco.admin.search', box.value);
    clearTimeout(timer);
    timer = setTimeout(() => load(0), SEARCH_WAIT_MS);
  });
  more.addEventListener('click', () => next !== null && load(next));
  more.hidden = true;
  show(header(PLAYERS_HASH), box, list, more);
  await load(0);
}

async function playerView(id) {
  const data = await ask(`/admin/player?id=${id}`);
  if (!data) return;
  const player = data.player;
  const back = el('a', 'admin-link', TEXT.back);
  back.href = PLAYERS_HASH;
  const stats = player.stats;
  const parts = [
    header(PLAYERS_HASH),
    back,
    el('h2', 'admin-player-name', player.username),
    facts([
      [TEXT.playerId, player.playerId],
      [TEXT.joined, when(player.created)],
      [TEXT.lastSeen, when(player.lastSeen)],
      [TEXT.daysActive, player.daysActive],
      [TEXT.dailiesPlayed, stats ? stats.played : 0],
      [TEXT.averagePercent, percentOf(stats ? stats.average : null)],
      [TEXT.best, percentOf(stats ? stats.best : null)],
      [TEXT.wins, stats ? stats.wins : 0],
      [TEXT.streak, stats ? stats.streak : 0],
      [TEXT.bestStreak, stats ? stats.bestStreak : 0],
    ]),
  ];
  const gone = Object.values(player.residentsGone).reduce((sum, count) => sum + count, 0);
  parts.push(section(TEXT.residentsTitle, byRarity(player.residents), ...(gone > 0 ? [el('p', 'admin-muted', `${TEXT.residentsGone}: ${gone}`)] : [])));
  parts.push(section(TEXT.piecesTitle, byRarity(player.pieces)));
  const arcology = player.arcology;
  parts.push(section(TEXT.arcologyTitle, !arcology ? el('p', 'admin-muted', TEXT.noArcology) : !arcology.filed ? el('p', 'admin-muted', TEXT.notFiled) : facts([[TEXT.pieces, arcology.pieces], [TEXT.housed, arcology.housed], [TEXT.rent, arcology.rent], [TEXT.capacity, arcology.capacity], [TEXT.filedAt, when(arcology.filedAt)]]), ...(arcology && arcology.filed ? [el('p', 'admin-muted', TEXT.rentNote)] : [])));
  parts.push(section(TEXT.badgesTitle, player.badges.length > 0 ? facts(player.badges.map((badge) => [badge.name, when(badge.granted)])) : el('p', 'admin-muted', TEXT.none)));
  const ladder = player.ladder;
  parts.push(section(TEXT.ladderTitle, ladder.rungs.length > 0 ? table(TEXT.rungColumns, ladder.rungs.map((rung) => [rung.rung, percentOf(rung.percent), rung.flakes])) : el('p', 'admin-muted', TEXT.noRungs), ...(ladder.snowflakes ? [el('p', 'admin-muted', fill(TEXT.balance, ladder.snowflakes))] : [])));
  parts.push(section(TEXT.dailiesTitle, player.dailies.length > 0 ? table(TEXT.dailyColumns, player.dailies.map((daily) => [dayOf(daily.date), daily.points, percentOf(daily.percent)])) : el('p', 'admin-muted', TEXT.noDailies)));
  show(...parts);
  window.scrollTo(0, 0);
}

// Address picks the view; nothing loads while signed out
function route() {
  if (!api.user()) return signInForm();
  const match = PLAYER_HASH.exec(location.hash);
  if (match) return playerView(Number(match[1]));
  if (location.hash === PLAYERS_HASH) return playersView();
  return overviewView();
}

window.addEventListener('hashchange', route);
route();
