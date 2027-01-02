import { STORY_MM, MAX_OVERHANG_DEG, MAX_BRIDGE_MM, MIN_WALL_MM, BED_MM, WALKING_ENABLED, BRIDGE_FAMILIES } from '../config.js';
import { lightRadius } from '../core/lights.js';
import { withReason } from './residentview.js';
import { fitStatus } from '../core/checks.js';
import { FAMILIES, defaultPlacement, residentCapacity, canSupport, PT_POWER, PT_WATER, ARCH_FAMILY } from '../core/catalog.js';
import { placementOf } from '../core/placement.js';
import { portUse, supplyTotals } from '../core/services.js';
import { variantMounts } from '../core/mounts.js';
import { COPY } from './copy.js';
import { withTip } from './tagtips.js';
import { bindDrawer } from './drawers.js';
import { footprintText, floorText, categoryLabel, pieceName, warmthText, festiveAbout, pieceAbout } from './cards.js';
import { pairKey } from '../core/wiring.js';
import { playablePort, HIDDEN_PORT_TYPES, portSkin } from '../core/portview.js';
import { PORT_COLORS } from '../render/portmarks.js';
import { isJoinedPump } from '../core/mainjoin.js';
import { isStructural } from '../core/perkeffects.js';
import { archBridges } from '../core/archbridge.js';
import { statEntries, statRow } from './statchips.js';
import { NO_SCALE, shownUnits, exactUnits } from '../core/units.js';
import { wantedSupply } from '../core/residents.js';
import { amenityBlock, roleList, traitsBlock, needsBlock } from './servebar.js';
import { specialBlock, effectsBlock } from './specialview.js';
import { isSnowMachine, machinesOn } from '../core/snow.js';
import { festiveDemand, warmthOf } from '../core/festive.js';

const PASS_COPY = { [PT_POWER]: 'passPower', [PT_WATER]: 'passWater' }; // copy key per pass-through kind

const RULE_ORDER = ['size', 'base', 'overhang', 'bridge', 'wall', 'solid'];
const WATER_STATUS = { full: 'waterFull', partial: 'waterPartial', dry: 'waterDry' }; // consumer status to copy key
const WATER_REASON = { 'no route': 'waterNoRoute', 'no wall route': 'waterNoWall', 'source empty': 'waterEmpty', 'no free port': 'waterNoPort' }; // solver reason to copy key
const amount = (value) => String(exactUnits(value));
let unitScale = NO_SCALE; // shown units per solver unit, set each render
const units = (value, need) => amount(shownUnits(value, need, unitScale));
// A joined plot shows its whole bed's figures
const shownOf = (report) => report.bed || report;

// One plain water line for a consumer, null for other modules
export function waterText(flows, id) {
  const report = flows && flows.services && flows.services.water.consumers[id];
  if (!report) return null;
  const parts = [`${COPY.water}: ${units(shownOf(report).received, 'water')} ${COPY.waterOf} ${units(shownOf(report).demand, 'water')}`, COPY[WATER_STATUS[report.status]]];
  if (report.reason === 'out of head') parts.push(report.short === null ? COPY.waterNoHead : `${COPY.waterShortBy} ${amount(report.short)}`);
  else if (report.reason) parts.push(COPY[WATER_REASON[report.reason]]);
  return parts.join(', ');
}

const POWER_REASON = { 'no route': 'powerNoRoute', 'source empty': 'powerEmpty', 'relay at throughput': 'powerRelayFull', 'no free port': 'powerNoPort', 'blocked by module': 'powerBlocked' }; // solver reason to copy key

// Why power is short, as plain words
function powerReason(report) {
  if (report.reason === 'out of reach') return report.short ? `${COPY.powerShortBy} ${amount(report.short)}` : COPY.powerOutOfReach;
  return report.reason ? COPY[POWER_REASON[report.reason]] : '';
}

// Power lines: makes, takes, relays, pump state
export function powerText(flows, id) {
  const power = flows && flows.services && flows.services.power;
  if (!power || !power.consumers) return null;
  const lines = [];
  const source = (power.nodes || []).find((node) => node.module === id && node.kind === 'source');
  if (source) lines.push(`${COPY.powerMakes} ${units(source.supply, 'power')} ${COPY.powerUnits}`);
  const report = power.consumers[id];
  if (report && !report.relay) {
    if (report.status === 'dry') lines.push(`${COPY.notPowered}: ${powerReason(report)}`);
    else {
      const parts = [`${COPY.power}: ${units(shownOf(report).received, 'power')} ${COPY.powerOf} ${units(shownOf(report).demand, 'power')}`];
      if (report.status === 'partial') parts.push(COPY.powerPartial, powerReason(report));
      lines.push(parts.filter(Boolean).join(', '));
    }
    const pump = flows.services.water && flows.services.water.pumps && flows.services.water.pumps[id];
    if (pump) lines.push(pump.runs ? COPY.pumpRuns : COPY.pumpOff);
  }
  for (const key of [String(id), `${id}:box`]) {
    const relay = power.consumers[key];
    if (!relay || !relay.relay) continue;
    const node = (power.nodes || []).find((entry) => entry.id === key);
    lines.push(relay.fed ? `${COPY.relayPasses} ${units(relay.received, 'power')} ${COPY.powerOf} ${units(node ? node.throughput : 0, 'power')}` : [COPY.relayIdle, relay.reason && COPY[POWER_REASON[relay.reason]]].filter(Boolean).join(', '));
  }
  return lines.length > 0 ? lines.join('. ') : null;
}

const WATER_CHIP = { full: 'chipFull', partial: 'chipPartial', dry: 'chipDry' }; // water status to chip copy
const POWER_CHIP = { full: 'chipPowered', partial: 'chipPartlyPowered', dry: 'chipNotPowered' }; // power status to chip copy
const WATER_WHY = { 'no route': 'whyWaterNoRoute', 'no wall route': 'whyWaterNoWall', 'source empty': 'whyWaterEmpty', 'no free port': 'whyWaterNoPort' }; // water reason to sentence
const POWER_WHY = { 'no route': 'whyPowerNoRoute', 'source empty': 'whyPowerEmpty', 'relay at throughput': 'whyPowerRelayFull', 'no free port': 'whyPowerNoPort', 'blocked by module': 'whyPowerBlocked' }; // power reason to sentence
const fraction = (report, need) => `${units(shownOf(report).received, need)} / ${units(shownOf(report).demand, need)}`;

// A home with a resident's wanted extra: green at the total, amber at the basic need only, red below it
function withWant(need, report, extra, kind) {
  if (!need || !need.status || !report || report.relay || !(extra > 0)) return need;
  const supply = wantedSupply(shownOf(report), extra);
  const full = kind === 'water' ? COPY.chipFull : COPY.chipPowered;
  const tone = supply.tone === 'full' ? 'full' : supply.tone === 'wanted' ? 'partial' : 'dry';
  const reason = supply.tone === 'wanted' ? [need.reason, COPY.whyWantShort].filter(Boolean).join(' ') : need.reason;
  return { ...need, tone, chip: supply.tone === 'full' ? full : supply.tone === 'wanted' ? COPY.chipWantShort : need.chip, reason };
}

// Water need as status, amount and a plain reason; extra: a resident's wanted extra on top
export function waterNeed(flows, id, extra = 0) {
  const report = flows && flows.services && flows.services.water.consumers[id];
  if (!report) return null;
  let reason = '';
  if (report.status !== 'full' && report.reason === 'out of head') reason = report.short === null ? COPY.whyWaterNoHead : `${COPY.whyWaterShortBy} ${amount(report.short)}.`;
  else if (report.status !== 'full' && report.reason) reason = COPY[WATER_WHY[report.reason]] || report.reason;
  return withWant({ status: report.status, chip: COPY[WATER_CHIP[report.status]], none: !(shownOf(report).demand > 0), amount: fraction(report, 'water'), reason, notes: [] }, report, extra, 'water');
}

// What is wrong with the nearest relay, when it is not already feeding the module
export function nearestRelayText(relay) {
  if (!relay || (relay.linked && relay.fed && !relay.capped)) return '';
  const where = `${COPY.whyNearestRelay}, ${amount(relay.cells)} ${COPY.whyCellsAway},`;
  if (!relay.fed) return `${where} ${COPY.whyRelayNoPower}`;
  if (relay.capped) return `${where} ${COPY.whyRelayAtLoad}`;
  return `${where} ${COPY.whyRelayNoCable}`;
}

// Power need as status, amount, reason and notes on making, relays and pumps
export function powerNeed(flows, id, extra = 0) {
  const power = flows && flows.services && flows.services.power;
  if (!power || !power.consumers) return null;
  const notes = [];
  const source = (power.nodes || []).find((node) => node.module === id && node.kind === 'source');
  if (source) notes.push(`${COPY.powerMakes} ${units(source.supply, 'power')} ${COPY.powerUnits}.`);
  const report = power.consumers[id];
  const pump = flows.services.water && flows.services.water.pumps && flows.services.water.pumps[id];
  if (pump) notes.push(pump.runs ? COPY.whyPumpRuns : COPY.whyPumpOff);
  for (const key of [String(id), `${id}:box`]) {
    const relay = power.consumers[key];
    if (relay && relay.relay && !relay.fed) notes.push(COPY.whyRelayIdle);
  }
  if (!report || report.relay) return notes.length > 0 ? { status: null, notes } : null;
  let reason = '';
  if (report.status !== 'full' && report.reason === 'out of reach') reason = report.short ? `${COPY.whyPowerShortBy} ${amount(report.short)} ${COPY.whyCells}` : COPY.whyPowerOutOfReach;
  else if (report.status !== 'full' && report.reason) reason = COPY[POWER_WHY[report.reason]] || report.reason;
  const relayText = nearestRelayText(report.nearestRelay);
  if (relayText) reason = [reason, relayText].filter(Boolean).join(' ');
  return withWant({ status: report.status, chip: COPY[POWER_CHIP[report.status]], none: !(shownOf(report).demand > 0), amount: fraction(report, 'power'), reason, notes }, report, extra, 'power');
}

// One walking line: the nearest amenity and how the plinth reaches this module
export function walkingText(walking, id, label = (type) => type) {
  const entry = walking && walking.modules && walking.modules[id];
  if (!entry) return null;
  const reach = !entry.reached ? COPY.walkUnreached : entry.stepFree ? COPY.walkFromPlinthFree : COPY.walkFromPlinthSteps;
  const nearest = Object.entries(entry.nearest).filter(([, value]) => value.steps > 0).sort((first, second) => first[1].steps - second[1].steps || (first[0] < second[0] ? -1 : 1))[0];
  if (!nearest) return reach;
  const [type, { steps, stepFree }] = nearest;
  return `${COPY.walkNearest} ${label(type).toLowerCase()}: ${steps} ${COPY.walkSteps}, ${stepFree ? COPY.walkStepFree : COPY.walkWithSteps}. ${reach}`;
}

const PORT_COPY = { power: 'portPower', 'water-in': 'portWaterIn', 'water-out': 'portWaterOut', line: 'portLine' }; // port type to copy key
// Power ports by role: source, relay or Power in; others by type
const portName = (type, variant, port = { type }) => (type === 'power' ? COPY.portCardKinds[portSkin(port, variant)] : type === 'water-out' && isJoinedPump(variant) ? COPY.portPumpedSource : COPY[PORT_COPY[type]] || type);
const CUTTABLE = { pipes: 'water', wires: 'power', lines: 'line', lights: 'line' }; // service lists by string type
const hexColor = (value) => '#' + value.toString(16).padStart(6, '0');

// Strings on one port, one entry per far port and type, manual ones marked
function stringsAt(services, port) {
  const groups = new Map();
  for (const [list, type] of Object.entries(CUTTABLE)) {
    for (const string of services[list] || []) {
      const ends = [string.from, string.to];
      const here = ends.findIndex((end) => end.module === port.module && end.index === port.index);
      if (here < 0) continue;
      const key = pairKey(string.from, string.to) + type;
      const group = groups.get(key) || { type, from: string.from, to: string.to, far: ends[1 - here], count: 0, manual: !!string.manual };
      group.count++;
      groups.set(key, group);
    }
  }
  return [...groups.values()];
}
const MASK_SIDES = 4; // facade mask bits, one per side
const millimetres = (value) => (value === null || value === undefined ? COPY.none : `${value.toFixed(1)} mm`);
const yesNo = (value) => (value ? COPY.yes : COPY.no);
const whole = (value) => (value === null || value === undefined ? COPY.none : value.toFixed(0));

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function rows(pairs) {
  const list = node('dl', 'rows');
  for (const [label, value] of pairs) {
    const term = node('dt', '', label);
    if (COPY.termHelp[label]) term.title = COPY.termHelp[label];
    list.append(term, node('dd', '', value));
  }
  return list;
}

// Housed and on notice rows filled in place; on notice hides at zero
export function showCounts(list, { housed, pending }) {
  list.querySelector('dd.inspector-housed').textContent = String(housed);
  const pendingValue = list.querySelector('dd.inspector-pending');
  pendingValue.textContent = String(pending);
  pendingValue.hidden = pending === 0;
  list.querySelector('dt.inspector-pending').hidden = pending === 0;
}

// Arcology rows: modules, housed residents and on notice
function arcologyCounts(moduleCount, counts) {
  const list = rows([[COPY.arcologyPieces, String(moduleCount)], [COPY.arcologyHoused, ''], [COPY.arcologyPending, '']]);
  list.classList.add('inspector-counts');
  const [, housedLabel, pendingLabel] = list.querySelectorAll('dt');
  const [, housedValue, pendingValue] = list.querySelectorAll('dd');
  housedLabel.className = 'inspector-housed';
  housedValue.className = 'inspector-housed';
  pendingLabel.className = 'inspector-pending';
  pendingValue.className = 'inspector-pending';
  showCounts(list, counts);
  return list;
}

// Small padlock drawn as an outline
function lockIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('class', 'lock-icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M3.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5M2.5 5.5h7v5h-7z');
  svg.append(path);
  return svg;
}

const ICON_PATHS = {
  bolt: 'M7 1L2.5 7H6l-1 4 4.5-6H6z', // lightning bolt
  drop: 'M6 1.2C4.4 3.6 3 5.4 3 7.4a3 3 0 0 0 6 0c0-2-1.4-3.8-3-6.2z', // water droplet
};

// Small outline icon from ICON_PATHS
function serviceIcon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('class', `service-icon service-icon-${name}`);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICON_PATHS[name]);
  svg.append(path);
  return svg;
}

const fillIn = (text, values) => Object.entries(values).reduce((line, [key, value]) => line.replace(`{${key}}`, value), text);

// Residents' wanted extra on one home for one need
const wantedOn = (wanted, id, need) => (wanted && wanted[need] && wanted[need][id]) || 0;

// One row per need: supplied over needed, in the need's colour; reasons on hover or tap. conditions: [{text, met}]; missing: unmet need ids
// Null when nothing is needed
function needRows(flows, id, wanted = null, conditions = [], missing = []) {
  const list = node('div', 'need-list');
  const row = (label, value, tone, reason = '') => {
    const line = node('div', 'need-line');
    line.append(node('span', 'need-label', label), node('span', `need-amount need-${tone}`, value));
    list.append(withReason(line, reason));
  };
  for (const [label, key, need] of [[COPY.water, 'water', waterNeed(flows, id, wantedOn(wanted, id, 'water'))], [COPY.power, 'power', powerNeed(flows, id, wantedOn(wanted, id, 'power'))]]) {
    // A need no line can reach yet has no figures
    if ((!need || !need.status) && missing.includes(key)) row(label, COPY.conditionMissing, 'dry');
    if (!need) continue;
    const reason = [need.reason, ...need.notes].filter(Boolean).join(' ');
    if (need.status && !need.none) row(label, need.amount, need.tone || need.status, reason);
    // A relay or source needs nothing here but may have something to say
    else if (reason) list.append(node('p', 'output-note', reason));
  }
  for (const { text, met } of conditions) row(text.charAt(0).toUpperCase() + text.slice(1), met ? COPY.conditionMet : COPY.conditionMissing, met ? 'full' : 'dry');
  return list.children.length > 0 ? list : null;
}

// A piece name with its article, as in "A home"
const withArticle = (name) => `${/^[aeiou]/i.test(name) ? 'An' : 'A'} ${name.toLowerCase()}`;

// Why an arch is not a bridge, in one sentence
function bridgeReason(structure, status) {
  if (status.reason === 'built-on') {
    const blocker = structure.modules.find((instance) => instance.id === status.blocker);
    return blocker ? fillIn(COPY.bridgeReasons['built-on'], { piece: withArticle(pieceName(blocker)) }) : '';
  }
  const same = status.reason === 'linked' && status.ends[0] !== null && status.ends[0] === status.ends[1];
  return COPY.bridgeReasons[same ? 'same' : status.reason] || '';
}

// Bridge row for an arch or bridge piece: what it means, always shown, then why it does or does not count
function bridgeLine(structure, variant) {
  const arch = variant.family === ARCH_FAMILY;
  if (!structure || variant.id === undefined || (!arch && !BRIDGE_FAMILIES.includes(variant.family))) return null;
  const status = arch ? archBridges(structure.modules).get(variant.id) : { bridge: true };
  if (!status) return null;
  const list = rows([[COPY.bridgeRow, yesNo(status.bridge)]]);
  const line = node('div', 'bridge-line');
  line.append(list);
  line.append(node('p', 'bridge-about', COPY.bridgeAbout));
  const why = status.bridge ? COPY.bridgeWorks : bridgeReason(structure, status);
  if (why) line.append(node('p', `bridge-why ${status.bridge ? 'is-bridge' : 'is-not'}`, why));
  return line;
}

function checkLine(label, status, value, detail) {
  const line = node('li', status || '');
  const name = node('span', '', label);
  // A short explanation on hover for check names that are jargon
  if (COPY.termHelp[label]) name.title = COPY.termHelp[label];
  line.append(name, node('em', '', value));
  if (detail) line.append(node('small', '', detail));
  return line;
}

const RULE_NAMES = { size: 'ruleNameSize', base: 'ruleNameBase', overhang: 'ruleOverhang', bridge: 'ruleBridge', wall: 'ruleWall', solid: 'ruleNameSolid' }; // print rule to copy key

// Measured value of one print rule against its limit
function ruleDetail(name, rule) {
  if (name === 'size') return `${COPY.bed} ${BED_MM} mm`;
  if (name === 'base') return `${whole(rule.value)} mm2`;
  if (name === 'overhang') return `${whole(rule.value)} ${COPY.degrees}, ${COPY.limit} ${MAX_OVERHANG_DEG}`;
  if (name === 'bridge') return `${millimetres(rule.value)}, ${COPY.limit} ${MAX_BRIDGE_MM}`;
  if (name === 'wall') return `${millimetres(rule.value)}, ${COPY.limit} ${MIN_WALL_MM}`;
  return '';
}

// One line per print rule, each with its own status
function printLines(list, print) {
  if (!print) {
    list.append(checkLine(COPY.printability, '', COPY.checking));
    return;
  }
  list.append(checkLine(COPY.printability, print.status, COPY[print.status], print.status === 'pass' ? COPY.printFits : ''));
  for (const name of RULE_ORDER) {
    const rule = print.rules[name];
    list.append(checkLine(COPY[RULE_NAMES[name]], rule.status, COPY[rule.status], ruleDetail(name, rule)));
  }
}

// Shared inspector: header plus Needs, Connections, Walking and Advanced drawers
// prefix keeps drawer states apart per place
export function createInspector(body, prefix = 'arco.inspector', { fresh = () => false } = {}) {
  const held = new Map();
  // An owned piece's parts after its header: Needs before placing, an amenity's block, Traits
  function pieceSections(lines, { hover, rangeHover, placedId = null } = {}) {
    for (const line of lines || []) {
      if (line.special) section(COPY.specialTitle).append(effectsBlock(line.special.fv, line.special.level));
      if (line.amenity) body.append(amenityBlock(line.amenity, hover, rangeHover));
      if (line.traits) body.append(traitsBlock(line.traits, placedId));
      if (line.needs) body.append(needsBlock(line.needs));
      // What a kept skin is, where it goes and where it came from
      if (line.skin) body.querySelector('.inspector-head').append(node('p', 'inspector-about', line.text));
    }
  }
  // Facts on one line, output chips, then what else the piece does
  function headLines(top, lines, facts, warmId = null, stats = null) {
    const { head = null } = (lines || []).find((line) => line.head) || {};
    const text = facts || (head && head.facts);
    if (text) top.append(node('p', 'inspector-sub', text));
    if (stats) top.append(stats);
    if (head && head.lines.length > 0) top.append(roleList(head.lines, warmId));
  }
  const factsOf = (variant, bricks) => [floorText(variant), footprintText(variant), ...(Number.isInteger(bricks) ? [fillIn(COPY.placeCost, { bricks: bricksLine(bricks) })] : [])].join(' · ');
  // Output chips of a piece: rent, housing, power, water, light
  function statsOf(variant, lines, state = {}) {
    const { head = null } = (lines || []).find((line) => line.head) || {};
    const { amenity = null } = (lines || []).find((line) => line.amenity) || {};
    const placed = variant.id !== undefined;
    const arcology = !!state.arcology || Number.isInteger(state.bricks) || !!variant.hub;
    const homes = placed && state.arcology && residentCapacity(variant) > 0;
    const living = homes && state.occupantsOf ? state.occupantsOf(variant.id).length : null;
    const flat = (head ? head.rent : 0) + (placed && state.specialRentOf ? state.specialRentOf(variant.id) : 0);
    const earned = (amenity && amenity.rent) || 0;
    const homeRent = living && state.rentAt ? state.rentAt(variant.id) : 0;
    const own = placed && state.lights && state.lights.modules[variant.id];
    return statRow(statEntries(variant, {
      flows: state.flows, arcology, units, housed: living, light: own ? own.radius : lightRadius(variant),
      rent: flat > 0 || living || (amenity && amenity.rent !== null) ? flat + earned + homeRent : null,
      serves: head ? head.serves : [],
      upTo: amenity && amenity.rent === null ? amenity.output : '',
      closed: amenity && amenity.reason && flat === 0 ? amenity.missingText.join('. ') : '',
    }));
  }
  let heldFor = null;
  function drawer(name, title, fallback = 'closed', parent = body) {
    const section = node('details', 'drawer');
    const inner = node('div', 'drawer-body');
    section.append(node('summary', '', title), inner);
    if (fresh()) {
      section.open = held.has(name) ? held.get(name) : fallback === 'open';
      section.addEventListener('toggle', () => held.set(name, section.open));
    } else bindDrawer(section, `${prefix}.${name}`, fallback);
    parent.append(section);
    return inner;
  }
  // A titled section that never folds, styled like a drawer title
  function section(title, parent = body) {
    const box = node('section', 'inspector-section');
    box.append(node('p', 'inspector-section-title', title));
    parent.append(box);
    return box;
  }
  // The Print drawer is page markup: play modes move it into Advanced, other modes put it back
  let printHome = null;
  function placePrint(printDrawer, into) {
    if (!printDrawer) return;
    if (!printHome) printHome = { parent: printDrawer.parentNode, next: printDrawer.nextSibling };
    if (into) into.append(printDrawer);
    else if (printDrawer.parentNode !== printHome.parent) printHome.parent.insertBefore(printDrawer, printHome.next);
  }

  function header(variant, family, placement, state, lines = []) {
    const { anchored = false, site = false, bricks = null } = state;
    const stats = statsOf(variant, lines, state);
    const owned = lines.length > 0;
    const top = node('div', 'inspector-head');
    const core = !!variant.hub;
    const name = node('p', 'inspector-name', core ? COPY.arcologyCoreName : pieceName(variant));
    // Tags sit on their own row under the name, never in the title line
    const tags = node('p', 'inspector-tags');
    if (core) {
      const lock = withTip(node('span', 'anchor-chip', COPY.arcologyCoreChip), COPY.tagTips.core);
      lock.prepend(lockIcon());
      tags.append(lock);
    }
    if (site) tags.append(withTip(node('span', 'anchor-chip site-chip', COPY.siteChip), COPY.tagTips.site));
    if (anchored) {
      const lock = withTip(node('span', 'anchor-chip', COPY.anchorChip), COPY.tagTips.anchor);
      lock.prepend(lockIcon());
      tags.append(lock);
    }
    top.append(name);
    if (tags.children.length > 0) top.append(tags);
    // An owned piece has its facts on one line; category and placement sit in Advanced
    if (owned) headLines(top, lines, variant.id !== undefined ? factsOf(variant, bricks) : '', variant.id ?? null, stats);
    else top.append(node('p', 'inspector-sub', `${COPY.family}: ${family.id}`), rows([[COPY.category, categoryLabel(family)], [COPY.role, family.group], [COPY.placement, placement], [COPY.footprint, footprintText(variant)], ...(PASS_COPY[variant.pt] ? [[COPY.passLabel, COPY[PASS_COPY[variant.pt]]]] : []), ...(variant.id !== undefined ? [[COPY.floorLabel, floorText(variant)]] : []), ...(Number.isInteger(bricks) ? [[COPY.arcologyBricksLabel, String(bricks)]] : [])]));
    if (!owned && stats) top.append(stats);
    body.append(top);
  }

  function structureView({ structure, checks, printOf }) {
    const top = node('div', 'inspector-head');
    const height = Math.max(0, ...structure.modules.map((instance) => instance.z + instance.h)) * STORY_MM;
    top.append(node('p', 'inspector-name', COPY.structure), node('p', 'inspector-sub', COPY.inspectorNone));
    top.append(rows([[COPY.modules, String(structure.modules.length)], [COPY.heightLabel, `${height} mm`], [COPY.seed, structure.seed]]));
    const list = node('ul', 'checks');
    if (!checks) {
      list.append(checkLine(COPY.stability, '', COPY.checking));
    } else {
      const critical = checks.critical;
      const owner = critical && structure.modules.find((instance) => instance.id === critical.upper);
      const detail = critical && owner ? `${COPY.critical}: ${FAMILIES[owner.family].label}, ${COPY.tippingMargin.toLowerCase()} ${millimetres(critical.margin)}` : '';
      list.append(checkLine(COPY.stability, checks.stability, COPY[checks.stability], detail));
      list.append(checkLine(COPY.placementRules, checks.placement, COPY[checks.placement]));
    }
    const prints = structure.modules.map(printOf);
    const failing = prints.filter((print) => print && print.status !== 'pass').length;
    if (prints.some((print) => !print)) list.append(checkLine(COPY.printability, '', COPY.checking));
    else list.append(checkLine(COPY.printability, failing ? 'fail' : 'pass', failing ? COPY.fail : COPY.pass, failing ? `${failing} ${COPY.modulesFail}` : COPY.printFits));
    top.append(list);
    body.append(top);
  }

  function needsDrawer({ flows, wanted }, variant, placed) {
    const needs = drawer('needs', COPY.needs);
    if (placed) {
      needs.append(needRows(flows, variant.id, wanted) || node('p', 'hint', flows ? COPY.needsNothing : COPY.checking));
    }
    if (!placed) needs.append(node('p', 'hint', COPY.needsPlaced));
  }

  function connectionsDrawer({ flows, structure, wire }, variant, placed, parent = body) {
    const connections = drawer('connections', COPY.connections, 'closed', parent);
    const all = placed ? flows && flows.ports : variantMounts(variant).map((port) => ({ ...port, module: 0 }));
    const ports = all && all.filter((port) => !HIDDEN_PORT_TYPES.includes(port.type));
    const use = ports ? portUse(ports, placed ? flows.services : null, placed ? variant.id : 0) : null;
    if (!use) connections.append(node('p', 'hint', COPY.checking));
    else if (use.length === 0) connections.append(node('p', 'hint', COPY.noPorts));
    else connections.append(rows(use.map((row) => [portName(row.type, variant), `${row.used} ${COPY.of} ${row.capacity}`])));
    if (placed && flows && wire) connections.append(portList(flows, structure, variant, wire));
  }

  // Each port with its strings, Cut per string, Connect from here while it has room
  function portList(flows, structure, variant, wire) {
    const list = node('ul', 'port-list');
    const label = (id) => {
      const instance = structure && structure.modules.find((entry) => entry.id === id);
      return instance ? FAMILIES[instance.family].label : String(id);
    };
    const own = flows.ports.filter((port) => port.module === variant.id && playablePort(port));
    const counts = new Map();
    for (const port of own) {
      const index = (counts.get(port.type) || 0) + 1;
      counts.set(port.type, index);
      const strings = stringsAt(flows.services, port);
      const used = strings.reduce((sum, group) => sum + group.count, 0);
      const item = node('li');
      const head = node('div', 'port-head');
      const name = node('span', '', `${portName(port.type, variant, port)} ${index}`);
      const dot = node('span', 'port-dot');
      dot.style.background = hexColor(PORT_COLORS[port.type]);
      name.prepend(dot);
      head.append(name);
      const room = node('span', 'hint', `${Math.min(used, port.capacity)} ${COPY.of} ${port.capacity}`);
      head.append(room);
      if (used < port.capacity) {
        const start = node('button', 'plain', COPY.connectFromHere);
        start.type = 'button';
        start.addEventListener('click', () => wire.connectFrom({ module: port.module, index: port.index }));
        head.append(start);
      }
      item.append(head);
      if (strings.length > 0) {
        const sub = node('ul', 'port-strings');
        for (const group of strings) {
          const row = node('li');
          const what = node('span', '', `${COPY.wireTypes[group.type]} ${COPY.wireTo} ${label(group.far.module)}${group.count > 1 ? ` ×${group.count}` : ''}`);
          if (group.manual) what.append(withTip(node('span', 'manual-tag', COPY.wireManual), COPY.tagTips.manual));
          const cut = node('button', 'plain', COPY.wireCut);
          cut.type = 'button';
          cut.addEventListener('click', () => wire.cut(group));
          row.append(what, cut);
          sub.append(row);
        }
        item.append(sub);
      }
      list.append(item);
    }
    return list;
  }

  function walkingDrawer({ walking }, variant) {
    const walk = drawer('walking', COPY.walking);
    const entry = walking && walking.modules && walking.modules[variant.id];
    if (!entry) {
      walk.append(node('p', 'hint', walking ? COPY.walkUnreached : COPY.checking));
      return;
    }
    walk.append(node('p', 'hint', !entry.reached ? COPY.walkUnreached : entry.stepFree ? COPY.walkFromPlinthFree : COPY.walkFromPlinthSteps));
    const nearest = Object.entries(entry.nearest).filter(([, value]) => value.steps > 0).sort((first, second) => first[1].steps - second[1].steps || (first[0] < second[0] ? -1 : 1));
    if (nearest.length > 0) walk.append(rows(nearest.map(([type, value]) => [FAMILIES[type] ? FAMILIES[type].label : type, `${value.steps} ${value.steps === 1 ? COPY.walkStep : COPY.walkSteps}, ${value.stepFree ? COPY.walkStepFree : COPY.walkWithSteps}`])));
  }

  function advancedDrawer({ checks, printOf, socketsOf, fit }, variant, placed, advanced) {
    const family = FAMILIES[variant.family];
    const list = node('ul', 'checks');
    const entry = placed && checks && checks.modules[variant.id];
    if (placed && !entry) list.append(checkLine(COPY.stability, '', COPY.checking));
    if (entry) {
      const margin = entry.stability.margin === null ? COPY.none : millimetres(entry.stability.margin);
      list.append(checkLine(COPY.stability, entry.stability.status, margin, entry.stability.reason || COPY.stabilityOk));
      list.append(checkLine(COPY.placementRules, entry.placement.status, COPY[entry.placement.status], entry.placement.reason));
    }
    printLines(list, printOf(variant));
    const sockets = socketsOf(variant);
    const pegged = sockets && sockets.top.length + sockets.bottom.length > 0;
    if (!family.rails && !pegged) list.append(checkLine(COPY.connectorFit, '', COPY.none, COPY.fitLoose));
    else if (!fit) list.append(checkLine(COPY.connectorFit, '', COPY.checking));
    else list.append(checkLine(COPY.connectorFit, fitStatus(fit.gap, fit.clearance), `${fit.gap.toFixed(2)} mm`, `${COPY.fitMeasured} ${fit.clearance.toFixed(2)} mm`));
    advanced.append(list, node('p', 'drawer-label', COPY.placementRules));
    advanced.append(rows([[COPY.ruleCarries, variant.family === 'penthouse' ? COPY.ruleCarriesPenthouse : yesNo(canSupport(variant))], [COPY.ruleGround, yesNo(family.ground)], [COPY.ruleSpans, yesNo(family.spanning)], [COPY.ruleRails, yesNo(family.rails)]]));
    advanced.append(node('p', 'drawer-label', COPY.variantRecord));
    const mask = (variant.mask || 0).toString(2).padStart(MASK_SIDES, '0');
    advanced.append(rows([[COPY.seed, String(variant.seed)], [COPY.mask, mask], [COPY.profiles, variant.prof ? String(variant.prof) : COPY.none], [COPY.stories, String(variant.h)], [COPY.roof, yesNo(variant.roof)]]));
  }

  // An owned piece held in the Arcology tray, not placed: name, rarity, cost, what it does and needs
  function previewView(preview) {
    const top = node('div', 'inspector-head');
    top.append(node('p', 'inspector-name', preview.name));
    if (preview.rarity) {
      const tag = node('span', 'rarity-tag', preview.rarityName);
      tag.dataset.rarity = preview.rarity;
      top.append(tag);
    }
    // Why it cannot be placed now
    if (preview.note) top.append(node('p', 'inspector-fn is-unmet', preview.note));
    const { head } = preview.lines.find((line) => line.head);
    headLines(top, preview.lines, '', null, statsOf(head.variant, preview.lines, { bricks: 0 }));
    body.append(top);
    pieceSections(preview.lines);
  }

  // A placed module (it has an id) or a saved variant (no id)
  function moduleView(state, variant) {
    const placed = variant.id !== undefined;
    const lines = state.pieceLines || [];
    header(variant, FAMILIES[variant.family], placed ? placementOf(variant) : defaultPlacement(variant), state, lines);
    const bridge = bridgeLine(state.structure, variant);
    if (bridge) body.querySelector('.inspector-head').append(bridge);
    const about = festiveAbout(variant);
    if (about) body.querySelector('.inspector-head').append(node('p', 'inspector-about', about));
    if (state.freeBuild && pieceAbout(variant)) body.querySelector('.inspector-head').append(node('p', 'inspector-about', pieceAbout(variant)));
    // A heat source's warmth reach; hovering the line shows it in the scene (Run FL1)
    if (warmthOf(variant) > 0 && lines.length === 0) {
      const warm = node('p', 'inspector-fn inspector-warmth', warmthText(warmthOf(variant)));
      if (placed) warm.dataset.warmthId = String(variant.id);
      else warm.dataset.warmthKind = variant.fv || variant.family;
      body.querySelector('.inspector-head').append(warm);
    }
    pieceSections(lines, { hover: state.serveHover, rangeHover: state.rangeHover });
    const plot = placed && state.plotBlock ? state.plotBlock(variant) : null;
    if (plot) body.append(plot);
    // An owned piece before placing has said what it needs already
    if (placed || lines.length === 0) needsDrawer(state, variant, placed);
    connectionsDrawer(state, variant, placed);
    if (placed && WALKING_ENABLED) walkingDrawer(state, variant);
    const advanced = drawer('advanced', COPY.advanced);
    if (lines.length > 0) advanced.append(rows([[COPY.category, categoryLabel(FAMILIES[variant.family])], [COPY.placement, placed ? placementOf(variant) : defaultPlacement(variant)], ...(PASS_COPY[variant.pt] ? [[COPY.passLabel, COPY[PASS_COPY[variant.pt]]]] : [])]));
    advancedDrawer(state, variant, placed, advanced);
  }

  // Play modes, nothing selected: heading, module count, supply, then one Advanced drawer with Print inside
  function playStructureView(state) {
    const { structure, checks, printOf, flows } = state;
    const top = node('div', 'inspector-head');
    top.append(node('p', 'inspector-name', state.arcology ? COPY.inspectorArcology : COPY.structure), node('p', 'inspector-sub', state.arcology ? COPY.inspectorNoneArcology : COPY.inspectorNone));
    top.append(state.arcology && state.counts ? arcologyCounts(structure.modules.length, state.counts) : rows([[COPY.modules, String(structure.modules.length)]]));
    body.append(top);
    supplySection(flows, state.arcology ? state.isPlot || (() => false) : null);
    const advanced = drawer('advanced', COPY.advanced);
    const height = Math.max(0, ...structure.modules.map((instance) => instance.z + instance.h)) * STORY_MM;
    advanced.append(rows([[COPY.heightLabel, `${height} mm`], [COPY.seed, structure.seed]]));
    advanced.append(structureChecks(structure, checks, printOf));
    placePrint(state.printDrawer, advanced);
  }

  // Water and power needed against supplied; the Arcology splits buildings and plots
  function supplySection(flows, isPlot) {
    const box = section(COPY.supplyTitle);
    const totals = flows && flows.services ? supplyTotals(flows.services, isPlot || (() => false)) : null;
    if (!totals) {
      box.append(node('p', 'hint', COPY.checking));
      return;
    }
    const table = node('div', 'supply-table');
    table.append(node('span', ''), node('span', 'supply-head', COPY.supplyNeeded), node('span', 'supply-head', COPY.supplySupplied));
    // The Arcology leaves out a row with nothing needed and nothing supplied
    const empty = (needed, supplied = 0) => !!isPlot && amount(needed) === '0' && amount(supplied) === '0';
    for (const need of ['water', 'power']) {
      const entry = totals[need];
      if (empty(entry.needed, entry.supply)) continue;
      const short = entry.needed > entry.supply;
      const tint = ` supply-${need}`;
      const name = node('span', `supply-need${tint}`);
      name.append(serviceIcon(need === 'water' ? 'drop' : 'bolt'), node('span', '', need === 'water' ? COPY.water : COPY.power));
      table.append(name, node('span', `supply-value${tint}${short ? ' is-short' : ''}`, units(entry.needed, need)), node('span', `supply-value${tint}`, units(entry.supply, need)));
      if (!isPlot) continue;
      for (const [label, value] of [[COPY.supplyBuildings, entry.needed - entry.plots], [COPY.supplyPlots, entry.plots]]) {
        if (!empty(value)) table.append(node('span', `supply-part${tint}`, label), node('span', 'supply-value supply-part', units(value, need)), node('span', ''));
      }
    }
    box.append(table);
  }

  // Stability, placement and printability of the whole structure
  function structureChecks(structure, checks, printOf) {
    const list = node('ul', 'checks');
    if (!checks) list.append(checkLine(COPY.stability, '', COPY.checking));
    else {
      const critical = checks.critical;
      const owner = critical && structure.modules.find((instance) => instance.id === critical.upper);
      const detail = critical && owner ? `${COPY.critical}: ${FAMILIES[owner.family].label}, ${COPY.tippingMargin.toLowerCase()} ${millimetres(critical.margin)}` : '';
      list.append(checkLine(COPY.stability, checks.stability, COPY[checks.stability], detail));
      list.append(checkLine(COPY.placementRules, checks.placement, COPY[checks.placement]));
    }
    const prints = structure.modules.map(printOf);
    const failing = prints.filter((print) => print && print.status !== 'pass').length;
    if (prints.some((print) => !print)) list.append(checkLine(COPY.printability, '', COPY.checking));
    else list.append(checkLine(COPY.printability, failing ? 'fail' : 'pass', failing ? COPY.fail : COPY.pass, failing ? `${failing} ${COPY.modulesFail}` : COPY.printFits));
    return list;
  }

  // Play modes, a module selected: name and facts, Needs, Service, Traits, Residents, then Advanced
  function playModuleView(state, variant) {
    const family = FAMILIES[variant.family];
    const top = node('div', 'inspector-head');
    const name = node('p', 'inspector-name', variant.hub ? COPY.arcologyCoreName : pieceName(variant));
    // Tags sit on their own row under the name, never in the title line
    const tags = node('p', 'inspector-tags');
    const chip = (text, tip, locked) => {
      const tag = withTip(node('span', `anchor-chip${locked ? '' : ' site-chip'}`, text), tip);
      if (locked) tag.prepend(lockIcon());
      tags.append(tag);
    };
    if (variant.hub) chip(COPY.arcologyCoreChip, COPY.tagTips.core, true);
    if (state.site) chip(COPY.siteChip, COPY.tagTips.site, false);
    if (state.anchored) chip(COPY.anchorChip, COPY.tagTips.anchor, true);
    top.append(name);
    if (tags.children.length > 0) top.append(tags);
    headLines(top, state.pieceLines, factsOf(variant, state.bricks), variant.id, statsOf(variant, state.pieceLines, state));
    const about = festiveAbout(variant);
    if (about) top.append(node('p', 'inspector-about', about));
    if (state.freeBuild && !state.pieceLines && pieceAbout(variant)) top.append(node('p', 'inspector-about', pieceAbout(variant)));
    // The Arcology shows more of what a piece does
    const tidy = !!state.arcology;
    const bridge = tidy ? bridgeLine(state.structure, variant) : null;
    if (bridge) top.append(bridge);
    if (tidy && !state.pieceLines && isStructural(variant)) top.append(node('p', 'output-note structural-note', COPY.countsStructural));
    body.append(top);
    const { flows } = state;
    // Needs: supplied over needed, or one line when it needs nothing
    const amenity = ((state.pieceLines || []).find((line) => line.amenity) || {}).amenity;
    const needs = needRows(flows, variant.id, state.wanted, amenity ? amenity.conditions : [], amenity ? amenity.missing : []);
    if (needs) section(COPY.needs).append(needs);
    else body.append(needsBlock(flows ? COPY.needsNothing : COPY.checking));
    // Milk or cookies: whether submitting now brings the festive roll
    const treat = state.treatOf ? state.treatOf(variant) : null;
    if (treat) {
      const line = node('p', `treat-standing ${treat.supplied ? 'is-supplied' : 'is-dry'}`, COPY.festiveStanding[treat.piece][treat.supplied ? 'on' : 'off']);
      line.setAttribute('role', 'status');
      body.append(line);
    }
    // A Frost Line special module: its level, needs and bonuses, each need lit on hover (Run E3)
    const special = state.specialOf ? state.specialOf(variant) : null;
    if (special) section(COPY.specialTitle).append(specialBlock(special, { hover: state.specialHover || null, arcology: tidy }));
    pieceSections(state.pieceLines, { hover: state.serveHover, rangeHover: state.rangeHover, placedId: variant.id ?? null });
    const plot = state.plotBlock ? state.plotBlock(variant) : null;
    if (plot) body.append(plot);
    // A Snow machine without full power stands placed, with its snow off
    if (isSnowMachine(variant) && flows && flows.services && !machinesOn([variant], flows.services).has(variant.id)) top.append(node('p', 'output-note snow-off', fillIn(COPY.snowMachineOff, { power: festiveDemand(variant, 'power') })));
    const capacity = residentCapacity(variant);
    // Residents living here
    const occupants = state.occupantsOf && (!tidy || capacity > 0) ? state.occupantsOf(variant.id) : [];
    if (occupants.length > 0) {
      const living = section(COPY.residents);
      const list = node('ul', 'inspector-occupants');
      for (const occupant of occupants) list.append(node('li', '', occupant));
      living.append(list);
    }
    // Arcology: residents this piece makes hate a line (Run M12)
    const haters = state.hatedBy ? state.hatedBy(variant.id) : [];
    if (haters.length > 0) {
      const hated = section(COPY.hatedByTitle);
      const list = node('ul', 'inspector-occupants is-hated');
      for (const name of haters) list.append(node('li', '', name));
      hated.append(list);
    }
    // Advanced: the rest, with Connections and Print inside
    const advanced = drawer('advanced', COPY.advanced);
    advanced.append(rows([[COPY.family, family.id], [COPY.category, categoryLabel(family)], [COPY.role, family.group], [COPY.placement, placementOf(variant)], [COPY.footprint, footprintText(variant)], ...(PASS_COPY[variant.pt] ? [[COPY.passLabel, COPY[PASS_COPY[variant.pt]]]] : [])]));
    if (WALKING_ENABLED) {
      const walk = walkingText(state.walking, variant.id, (type) => (FAMILIES[type] ? FAMILIES[type].label : type));
      if (walk) advanced.append(node('p', 'hint', walk));
    }
    advancedDrawer(state, variant, true, advanced);
    connectionsDrawer(state, variant, true, advanced);
    placePrint(state.printDrawer, advanced);
  }
  const bricksLine = (count) => (count === 1 ? COPY.arcologyBrick : COPY.arcologyBricks).replace('{count}', count);

  return {
    // state: structure, checks, flows, walking, printOf, socketsOf, fit; play: the Arcology and puzzle layout
    render(state, selected) {
      unitScale = state.units || NO_SCALE;
      const showing = selected ? (selected.id !== undefined ? selected.id : selected) : null;
      if (showing !== heldFor) held.clear();
      heldFor = showing;
      body.replaceChildren();
      const play = !!state.play;
      if (!play) placePrint(state.printDrawer, null);
      if (!selected && state.preview) previewView(state.preview);
      else if (play && selected && selected.id !== undefined) playModuleView(state, selected);
      else if (selected) moduleView(state, selected);
      else if (play && state.structure) playStructureView(state);
      else if (state.structure) structureView(state);
      if (play && !body.contains(state.printDrawer || null)) placePrint(state.printDrawer, null);
    },
  };
}

