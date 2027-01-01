import { COPY } from './copy.js';
import { whatsNewCard } from './whatsnew.js';
import { ARCOLOGY_CORE, ARCOLOGY_PLAN_PORTS, DELIVERY_FAMILIES, RESIDENT_RARITIES, MODULE_TEST_SEED, MODULE_TEST_SIZES, MODULE_TEST_STREAM, CELL_MM } from '../config.js';
import { FAMILIES } from '../core/catalog.js';
import { fill } from './svgkit.js';
import { CROP_IDS, WINTER_CROP_IDS, isStarter } from '../core/crops.js';
import { emptyWiring } from '../core/wiring.js';
import { FESTIVE_MODULES, FESTIVE_RESIDENTS, CORE_SKINS, STALL_SKINS, NEW_YEAR, NEW_YEAR_RESIDENTS } from '../config.js';
import { NEW_BADGES } from './copy.js';
import { setupBadgeViewer } from './badgeviewer.js';
import { FESTIVE_MODULE_IDS, rollFestiveModule } from '../core/festive.js';
import { rollResident } from '../core/residents.js';
import { sampleRewards } from '../core/ladderrewards.js';
import { easternDate, easternMidnightAfter } from '../core/daily.js';
import { makeRng } from '../core/rng.js';
import { rollFestiveResident, rollReveller, rollCategory, withFestivePerk, neverPerks } from '../core/festiveresidents.js';
import { rollPerks } from '../core/perks.js';

const RARITY_SEED_STEP = 101; // seed gap between rarities, so each tier is its own piece
const TEST_PLAYER = Object.freeze({ id: -1, playerId: -1, username: 'module-test' }); // stand-in player, never sent anywhere
const KEEP_CALLS = ['onChange', 'onRecoveryTicket']; // api calls that never reach the server
const SANDBOX_TAB = 'sandbox'; // tray tab for the Sandbox families
const FESTIVE_PIECE_BASE = 9000; // ids of the winter test page's festive pieces
const FESTIVE_RESIDENT_BASE = 9100; // ids of its festive residents
const NEW_YEAR_RESIDENT_BASE = 9200; // ids of its New Year residents
const NEW_YEAR_PIECE_BASE = 9300; // ids of its New Year market stalls
const PLAIN_STALL_BASE = 9400; // ids of its plain market stalls
const SAMPLE_DELIVERIES = ['daily', 'frost']; // waiting Deliveries in its Collection: a permit and a festive one
const SAMPLE_DELIVERY_BASE = 9500; // ids of those Deliveries
const SAMPLE_APPLICANTS = [41, 42, 43]; // resident seeds on its signing sheet
const NEW_YEAR_COPIES = 2; // New Year residents shown per rarity
const NEW_YEAR_SEED_STEP = 77; // seed gap between them
const GHOST_KIND = 'snowman'; // the test resident wearing the Ghost dog stamp
const FESTIVE_SEED_SEARCH = 5000; // seeds tried to find one per category
const FOLD_KEY = 'arco.moduleTest.folded'; // session key for the folded test box

// Storage that lives in this page only, so no saved item is read or written
export function memoryStore() {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => { items.set(key, String(value)); },
    removeItem: (key) => { items.delete(key); },
  };
}

// Families only the Sandbox builds
export const sandboxFamilies = () => Object.keys(FAMILIES).filter((id) => !DELIVERY_FAMILIES.includes(id) && !FAMILIES[id].disabled);

const testSize = (family, step) => (MODULE_TEST_SIZES[family] ? MODULE_TEST_SIZES[family][Math.min(step, 1)] : FAMILIES[family].footprints[0]);

// One owned piece per Delivery family at each rarity, then one per Sandbox family
export function testPieces() {
  let id = 1;
  const owned = DELIVERY_FAMILIES.flatMap((family, index) => RESIDENT_RARITIES.map((rarity, step) => ({ id: id++, family, fp: testSize(family, step), seed: MODULE_TEST_SEED + index + step * RARITY_SEED_STEP, rarity })));
  const sandbox = sandboxFamilies().map((family, index) => ({ id: id++, family, fp: FAMILIES[family].footprints[0], seed: MODULE_TEST_SEED + index, rarity: 'common' }));
  return [...owned, ...sandbox];
}

// Winter test page: every festive module, festive ones first in the tray
export const festivePieces = () => FESTIVE_MODULE_IDS.map((fv, index) => ({ id: FESTIVE_PIECE_BASE + index, family: FESTIVE_MODULES[fv].family, fp: FESTIVE_MODULES[fv].fp, seed: MODULE_TEST_SEED + index, rarity: FESTIVE_MODULES[fv].rarity, fv }));

// The New Year code's market stall, one at each rarity, its sizes in turn
export const newYearStalls = () => RESIDENT_RARITIES.map((rarity, index) => ({ id: NEW_YEAR_PIECE_BASE + index, family: 'market', fp: FAMILIES.market.footprints[index % FAMILIES.market.footprints.length], seed: MODULE_TEST_SEED + index * RARITY_SEED_STEP + 1, rarity, es: NEW_YEAR.skin, from: 'promo' }));

// A plain market stall of every size, to try the stall skins on
export const plainStalls = () => FAMILIES.market.footprints.map((fp, index) => ({ id: PLAIN_STALL_BASE + index, family: 'market', fp, seed: MODULE_TEST_SEED + index + 2, rarity: 'common' }));

// One festive resident of each category, at each rarity it may roll, as owned rows the Arcology reads
export function festiveTestResidents(now = Date.now()) {
  const rows = [];
  let id = FESTIVE_RESIDENT_BASE;
  const add = (record, rarity, source) => {
    const perks = withFestivePerk(rollPerks(record.looks, rarity, null, { never: neverPerks(record.festive) }), { ...record, rarity }, record.looks);
    rows.push({ id, record: { ...record, rarity, source, collected: now }, rarity, source, perk: null, perks, status: 'collection', acquired: now, left: null, legacy: false, notice: null, leaves: null, grace: false, warned: false, likes: null });
    id++;
  };
  for (const festive of Object.keys(FESTIVE_RESIDENTS)) {
    for (const rarity of FESTIVE_RESIDENTS[festive].rarities) {
      const seed = firstSeedOf(festive);
      const record = { ...rollFestiveResident(seed, `frost${id}`), festive, rarity };
      add(festive === GHOST_KIND ? { ...record, ghostDog: true } : record, rarity, 'daily');
    }
  }
  // New Year residents; the last one also wears the Ghost dog stamp, to show two stamps overlapping
  id = NEW_YEAR_RESIDENT_BASE;
  const { rarities } = NEW_YEAR_RESIDENTS.reveller;
  const revellers = rarities.length * NEW_YEAR_COPIES;
  for (let index = 0; index < revellers; index++) add({ ...rollReveller(1000 + index * NEW_YEAR_SEED_STEP, `newyear${id}`), ...(index === revellers - 1 ? { ghostDog: true } : {}) }, rarities[index % rarities.length], 'promo');
  return rows;
}

// First seed whose roll lands on a category, so each test resident is a true roll of it
function firstSeedOf(festive) {
  for (let seed = 1; seed < FESTIVE_SEED_SEARCH; seed++) if (rollCategory(seed) === festive) return seed;
  return 1;
}

// The test plinth's stream, always in the same cells, ending at the south rim
export function testStream() {
  const { line, from, to } = MODULE_TEST_STREAM;
  const cells = Array.from({ length: from - to + 1 }, (unused, step) => [line, from - step]);
  return { alongX: false, flow: -1, line, cells, path: cells.map(([cellX, cellY]) => [(cellX + 0.5) * CELL_MM, (cellY + 0.5) * CELL_MM]) };
}

// An empty plinth: only the Core
export const emptyTestPlan = () => ({ pieces: [], residents: {}, wires: emptyWiring(), skins: {}, core: [...ARCOLOGY_CORE.cell], ports: ARCOLOGY_PLAN_PORTS });

// The Arcology as the server would send it: every crop known, no residents, no filing
export function testArcology(now = Date.now(), { frost = false } = {}) {
  return {
    arcology: { seed: MODULE_TEST_SEED, draft: emptyTestPlan(), filed: null, filedAt: null, helpSeen: true, wantsMet: [], scores: {} },
    pieces: frost ? [...newYearStalls(), ...plainStalls(), ...festivePieces(), ...testPieces()] : testPieces(),
    residents: frost ? festiveTestResidents(now) : [],
    // The winter test page knows every winter seed too
    crops: { found: [...CROP_IDS, ...(frost ? WINTER_CROP_IDS : [])].filter((crop) => !isStarter(crop)).map((crop) => ({ crop, at: now })), tries: {} },
    legacy: true, // the page shows the legacy Studio and Home looks
    coreSkins: [...Object.keys(CORE_SKINS), ...(frost ? Object.keys(STALL_SKINS) : [])].map((skin) => ({ skin, acquired: now })), // and every kept skin
    now,
  };
}

// The winter test page's Collection: the same residents, pieces and skins, held by nobody
export function testCollection(now = Date.now()) {
  const { residents, pieces, coreSkins } = testArcology(now, { frost: true });
  return { residents, former: [], pieces, deliveries: SAMPLE_DELIVERIES.map((kind, index) => ({ id: SAMPLE_DELIVERY_BASE + index, granted: now, origin: `${kind}:${easternDate(new Date(now))}` })), coreSkins: coreSkins.map((entry) => ({ ...entry, from: 'promo' })), caps: null };
}

// Its waiting signing sheet and cookies' resident, rolled here and saved nowhere
export function testReward(now = Date.now()) {
  const residents = SAMPLE_APPLICANTS.map((seed, index) => rollResident(seed, `test${index}`));
  return { ...sampleRewards({ residents, date: easternDate(new Date(now)), now, treat: 'cookies' }), expires: easternMidnightAfter(new Date(now)) };
}

// Opens a sample Delivery: a made-up piece joins the page's own Collection
export function openTestDelivery(collection, id, now = Date.now()) {
  const found = collection.deliveries.find((entry) => entry.id === id);
  if (!found) return { ok: false, status: 404, data: {}, error: 'no-delivery' };
  const rolled = found.origin.startsWith('frost:') ? rollFestiveModule(makeRng(id)) : { family: 'studio', fp: '1x2', rarity: 'rare', seed: id };
  const piece = { ...rolled, id, quirk: null, acquired: now };
  collection.deliveries = collection.deliveries.filter((entry) => entry !== found);
  collection.pieces = [...collection.pieces, piece];
  return { ok: true, status: 200, data: { piece }, error: null };
}

// A local Arcology for timing, put on the page by the test driver as window.moduleTestFixture
function withFixture(data) {
  const saved = globalThis.moduleTestFixture;
  if (!saved || typeof saved !== 'object' || !saved.arcology) return data;
  return { ...data, arcology: { ...data.arcology, ...saved.arcology }, residents: Array.isArray(saved.residents) ? saved.residents : data.residents };
}

// Every server call answers offline here; the Arcology gets the test plinth and saves go nowhere
export function cutOffApi(api, { frost = false } = {}) {
  for (const name of Object.keys(api)) {
    if (typeof api[name] === 'function' && !KEEP_CALLS.includes(name)) api[name] = async () => ({ ok: false, status: 0, data: {}, error: 'offline' });
  }
  api.user = () => TEST_PLAYER;
  api.arcology = async () => ({ ok: true, status: 200, data: withFixture(testArcology(Date.now(), { frost })), error: null });
  if (frost) {
    const collection = testCollection();
    api.ownedList = async () => ({ ok: true, status: 200, data: { ...collection, formerCount: 0 }, error: null });
    api.openDelivery = async (id) => openTestDelivery(collection, id);
    // Only the newest reward is a sample; a Daily's own stays offline
    const reward = testReward();
    api.reward = async (date) => (date ? { ok: false, status: 0, data: {}, error: 'offline' } : { ok: true, status: 200, data: { reward }, error: null });
  }
  // Kept builds last until the page closes
  const builds = new Map();
  api.sandboxSaves = async () => ({ ok: true, status: 200, data: { slots: [...builds].map(([slot, { build, saved }]) => ({ slot, modules: build.modules.length, saved })) }, error: null });
  api.sandboxBuild = async (slot) => ({ ok: builds.has(slot), status: 200, data: { build: (builds.get(slot) || {}).build }, error: builds.has(slot) ? null : 'no-build' });
  api.saveSandbox = async (slot, build) => {
    builds.set(slot, { build: JSON.parse(JSON.stringify(build)), saved: Date.now() });
    return { ok: true, status: 200, data: { saved: builds.get(slot).saved }, error: null };
  };
  api.clearSandbox = async (slot) => ({ ok: true, status: 200, data: { ok: builds.delete(slot) }, error: null });
  api.saveArcologyDraft = async () => ({ ok: true, status: 200, data: { times: {}, now: Date.now() }, error: null });
  api.arcologySeen = async () => ({ ok: true, status: 200, data: {}, error: null });
  return api;
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// A pressed or unpressed option button
function toggle(text, on, onChange) {
  const press = node('button', 'plain debug-button', text);
  press.type = 'button';
  press.setAttribute('aria-pressed', String(on));
  press.addEventListener('click', () => {
    const next = press.getAttribute('aria-pressed') !== 'true';
    press.setAttribute('aria-pressed', String(next));
    onChange(next);
  });
  return press;
}

// Test page options and the Sandbox tray tab; hooks: options {unlimited, instant}, reset(plan), changed(), select(id), place(instance), frame(id)
export function openModuleTest(hooks) {
  document.body.classList.add('is-module-test');
  // A plan laid out from the console, for checking shapes
  window.moduleTestLoad = (plan) => hooks.reset({ ...emptyTestPlan(), ...plan });
  // A placed piece picked from the console
  window.moduleTestSelect = (id) => hooks.select(id);
  // The camera framed on a placed piece, from the console
  window.moduleTestFrame = (id) => hooks.frame(id);
  // A module placed as a press would, from the console
  window.moduleTestPlace = (instance) => hooks.place(instance);
  const tabs = document.querySelector('input[name="arcologyTray"]');
  if (tabs && !document.querySelector(`input[name="arcologyTray"][value="${SANDBOX_TAB}"]`)) {
    const label = node('label', 'arcology-only');
    const input = node('input');
    input.type = 'radio';
    input.name = 'arcologyTray';
    input.value = SANDBOX_TAB;
    input.addEventListener('change', () => tabs.dispatchEvent(new Event('change')));
    label.append(input, node('span', '', COPY.moduleTestSandboxTab));
    tabs.closest('fieldset').append(label);
  }
  const panel = node('aside', 'debug-page module-test');
  panel.setAttribute('aria-label', COPY.moduleTestTitle);
  const reset = node('button', 'plain debug-button', COPY.moduleTestReset);
  reset.type = 'button';
  reset.addEventListener('click', () => hooks.reset());
  // Header fold button, kept for the session
  const fold = node('button', 'debug-fold');
  fold.type = 'button';
  const setFolded = (folded) => {
    panel.classList.toggle('is-folded', folded);
    fold.textContent = folded ? '+' : '\u2212';
    fold.setAttribute('aria-expanded', String(!folded));
    fold.setAttribute('aria-label', folded ? COPY.moduleTestUnfold : COPY.moduleTestFold);
  };
  fold.addEventListener('click', () => {
    const folded = !panel.classList.contains('is-folded');
    setFolded(folded);
    sessionStorage.setItem(FOLD_KEY, folded ? '1' : '');
  });
  setFolded(sessionStorage.getItem(FOLD_KEY) === '1');
  const head = node('div', 'debug-head');
  head.append(node('h2', 'debug-title', COPY.moduleTestTitle), fold);
  panel.append(
    head,
    node('p', 'hint', COPY.moduleTestNote),
    reset,
    toggle(COPY.moduleTestSupply, hooks.options.unlimited, (on) => {
      hooks.options.unlimited = on;
      hooks.changed();
    }),
    toggle(COPY.moduleTestInstant, hooks.options.instant, (on) => {
      hooks.options.instant = on;
      hooks.changed();
    }),
  );
  // The winter test page opens the Frost Line shelf from here
  if (hooks.frost && hooks.shelf) {
    const shelf = node('button', 'plain debug-button', COPY.moduleTestShelf);
    shelf.type = 'button';
    shelf.addEventListener('click', () => hooks.shelf());
    panel.append(shelf);
    // The menu's card, floating here; it is never marked as seen
    const news = node('button', 'plain debug-button', COPY.moduleTestWhatsNew);
    news.type = 'button';
    news.addEventListener('click', () => {
      document.querySelector('.whats-new')?.remove();
      const card = whatsNewCard({ onOpen: () => hooks.shelf() });
      card.classList.add('is-floating');
      document.body.append(card);
    });
    panel.append(news);
    // The New Year code's rewards, then each new badge in the viewer
    const code = node('button', 'plain debug-button', fill(COPY.moduleTestCode, { code: NEW_YEAR.code }));
    code.type = 'button';
    code.addEventListener('click', () => hooks.redeem(NEW_YEAR.code));
    panel.append(code);
    const viewer = setupBadgeViewer();
    for (const badge of NEW_BADGES) {
      const show = node('button', 'plain debug-button', fill(COPY.moduleTestBadge, { name: badge.name }));
      show.type = 'button';
      show.addEventListener('click', () => viewer.open({ ...badge, granted: Date.now() }, TEST_PLAYER.playerId, show));
      panel.append(show);
    }
  }
  document.body.append(panel);
  return panel;
}
