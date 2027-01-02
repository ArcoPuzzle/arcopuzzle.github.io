import { PIECE_TRAITS, MODULE_FUNCTIONS, RANGE_MODIFIERS, SERVICE_CATEGORIES, SERVICE_FARM_FAMILIES, SIGNATURE_SHADE_FAMILIES, WORKSHOP_COMPANIONS, SPECIAL_NEAR_CELLS, LIGHT_RADIUS_CELLS, ARCOLOGY_SLOT_DEMAND } from '../config.js';
import { residentCapacity } from './catalog.js';
import { aroundOf } from './piecetraits.js';
import { functionValue } from './modfunctions.js';
import { geometry, besidePieces, traitResidents, paidResidents, traitWorks, hatesView } from './perkeffects.js';
import { cellDistance } from './residents.js';
import { litCells } from './lights.js';
import { centreOf } from './warmth.js';
import { festiveModule, festiveOf, festiveDemand, ownDemandOnly } from './festive.js';
import { demandWith } from './fx.js';
import { variantMounts } from './mounts.js';
import { isPlot, plotTypeOf, PLANTER_BOX } from './plots.js';

// What a placed piece's trait reaches, by the same tests its effect uses, for the hover
export const SERVICE_REACH = 'range'; // an amenity's service range
export const MODULE_HAPPY = 'modulehappy'; // a festive module's own happiness round it
const AMENITIES = Object.values(SERVICE_CATEGORIES).flat();
const NO_EXTRAS = { now: { water: {}, power: {} }, without: { water: {}, power: {} } };
const COMPANION = 'companion';
const BOOST = 'boost';
const WORKSHOP = 'workshop';
const SERVED = [SERVICE_REACH, 'readingroom', 'bathsteam', 'afterschool', 'gossip', 'express']; // act on the residents an amenity serves
const TOUCHING = ['prefab', 'repairshop']; // make pieces beside them cheaper
const LIGHTS = ['lamp', 'latenight', 'nightclinic', 'neon', 'warmlight', 'searchlight', 'solarlamp']; // shown by the light they give

// Functions that reach residents in straight-line cells, by the stat that holds the distance
const PEOPLE = {
  shrineofcalm: { stat: 'reach' }, kitchengarden: { stat: 'reach' }, landmarkview: { stat: 'reach' }, panorama: { stat: 'reach' },
  billboard: { stat: 'reach', hate: true, test: hatesView }, nightmarket: { stat: 'noise', hate: true }, latenight: { stat: 'noise', hate: true }, neon: { stat: 'noise', hate: true },
  overdrive: { stat: 'cells', hate: true }, twinrotor: { stat: 'noise', hate: true },
};
// Functions that count or help pieces within cells; box: cells on every axis
const PIECES = {
  soupkitchen: { test: (other) => SERVICE_FARM_FAMILIES.includes(other.family) },
  dispensary: { test: (other) => SERVICE_CATEGORIES.care.includes(other.family) },
  shaded: { test: (other) => SIGNATURE_SHADE_FAMILIES.includes(other.family) },
  growlights: { test: isPlot },
  seedexchange: { box: true, test: (other) => isPlot(other) && plotTypeOf(other) !== PLANTER_BOX },
  tracker: { box: true, test: (other, instance) => other.z + other.h > instance.z },
};

// True for a trait row with a range to show
export function hasReach(id, variant) {
  const trait = PIECE_TRAITS[id];
  if (trait) return !!(trait.cells || trait.touch || trait.around || trait.lamp || trait.warmth);
  if (id === BOOST) return LIGHT_RADIUS_CELLS[variant.family] !== undefined;
  if (id === COMPANION) return !!WORKSHOP_COMPANIONS[variant.fv];
  if (id === MODULE_HAPPY) return !!(festiveModule(variant.fv) || {}).happy;
  return id === 'sunterrace' || !!RANGE_MODIFIERS[id] || (!!MODULE_FUNCTIONS[id] && [...SERVED, ...TOUCHING, ...LIGHTS, ...Object.keys(PEOPLE), ...Object.keys(PIECES)].includes(id));
}

// Units a home or amenity draws of one need; extra: cuts and additions, an amenity's whole service draw
function drawOf(other, need, extra) {
  const rooms = residentCapacity(other);
  if (rooms === 0) return Math.max(0, extra);
  const base = (ownDemandOnly(other) ? 0 : rooms * ARCOLOGY_SLOT_DEMAND[need]) + festiveDemand(other, need);
  return base > 0 ? Math.max(0, demandWith(base, extra)) : 0;
}

// What a saving trait does for a piece: 'saves', 'least' when it was at the minimum without it, null when it draws nothing
// extras: {now, without}, water and power additions by id with and without the trait
export function savingOf(other, needs, { now, without }) {
  if (residentCapacity(other) === 0 && !AMENITIES.includes(other.family)) return null;
  const draws = needs.map((need) => [drawOf(other, need, now[need][other.id] || 0), drawOf(other, need, without[need][other.id] || 0)]).filter(([, before]) => before > 0);
  if (draws.length === 0) return null;
  return draws.some(([after, before]) => before > after) ? 'saves' : 'least';
}

// residents: [{key, at, perks, wants, hates}]; traits: every trait of the piece; lights: its own light sources
// extras: {now, without} for savingOf; service: {range, served} of an amenity
// Returns {areas: [{kind, cells, hate}], lights, modules, least, residents, tone}, least: pieces already at the minimum, or null without a range
export function pieceReach(id, instance, { modules, residents = [], traits = [], rarity = 'common', lights = [], extras = NO_EXTRAS, service = null }) {
  if (!hasReach(id, instance)) return null;
  const geo = geometry(modules);
  const areas = [];
  const pieces = new Set();
  const people = new Set();
  const least = [];
  const isHome = (other) => residentCapacity(other) > 0;
  const addPeople = (list) => { for (const resident of list) { people.add(resident.key); pieces.add(resident.at.id); } };
  const addPieces = (list) => { for (const other of list) pieces.add(other.id); };
  // Homes, and the residents living in them
  const addHomes = (list) => {
    addPieces(list);
    const ids = new Set(list.map((other) => other.id));
    addPeople(residents.filter((resident) => ids.has(resident.at.id)));
  };
  const within = (cells, list = residents) => list.filter((resident) => cellDistance(instance, resident.at) <= cells);
  const beside = () => {
    const cells = aroundOf(id, traits);
    areas.push(cells ? { kind: 'box', cells } : { kind: 'touch' });
    return besidePieces(geo, modules, instance, cells);
  };
  // Pieces with a cell inside these light or heat sources
  const coveredBy = (sources) => {
    const keys = new Set(litCells(sources, Math.max(0, ...modules.map((other) => other.z + other.h))).map((cell) => cell.join()));
    return modules.filter((other) => geo.voxels(other).some((cell) => keys.has(cell.join())));
  };
  const shine = () => {
    const lit = lights.filter((source) => source.lit);
    addHomes(coveredBy(lit).filter(isHome));
    return lit;
  };
  let shown = [];
  let tone = 'want';
  const trait = PIECE_TRAITS[id];
  if (trait) {
    if (trait.cells) {
      areas.push({ kind: 'sphere', cells: trait.cells });
      const reached = traitWorks(trait, instance, modules) ? traitResidents(instance, trait, residents) : [];
      addPeople(trait.perResident ? paidResidents(instance, trait, reached) : reached);
    }
    if (trait.touch || trait.around) {
      const near = beside();
      if (trait.less) {
        const saving = new Map(near.map((other) => [other, savingOf(other, trait.needs, extras)]));
        const saves = near.filter((other) => saving.get(other) === 'saves');
        addPieces(saves);
        addHomes(saves.filter(isHome));
        least.push(...near.filter((other) => saving.get(other) === 'least').map((other) => other.id));
      } else addPieces(near.filter((other) => variantMounts(other).some((port) => ['water', 'power'].includes(port.type))));
    }
    if (trait.lamp) shown = shine();
    if (trait.warmth) {
      areas.push({ kind: 'warmth', cells: trait.warmth });
      const warm = coveredBy([{ point: centreOf(instance), radius: trait.warmth, lit: true }]).filter((other) => other.id !== instance.id);
      addPieces(warm);
      addHomes(warm.filter(isHome));
    }
  } else if (id === MODULE_HAPPY) {
    const { reach } = festiveModule(instance.fv);
    areas.push({ kind: 'box', cells: reach });
    addPeople(residents.filter((resident) => geo.gap(instance, resident.at) <= reach));
  } else if (id === COMPANION) {
    const { cells, happy } = WORKSHOP_COMPANIONS[instance.fv];
    areas.push({ kind: 'sphere', cells: SPECIAL_NEAR_CELLS });
    addPieces(modules.filter((other) => festiveOf(other) === WORKSHOP && cellDistance(instance, other) <= SPECIAL_NEAR_CELLS));
    if (happy) {
      areas.push({ kind: 'sphere', cells });
      addPeople(within(cells));
    }
  } else if (id === 'sunterrace') {
    addHomes(beside().filter(isHome));
  } else if (TOUCHING.includes(id)) {
    addPieces(beside());
  } else if (SERVED.includes(id) || RANGE_MODIFIERS[id]) {
    if (!service) return null;
    areas.push({ kind: 'sphere', cells: service.range });
    addPeople(residents.filter((resident) => service.served.includes(resident.key)));
  } else if (PIECES[id]) {
    const { box, test } = PIECES[id];
    const cells = functionValue(id, 'cells', rarity);
    areas.push({ kind: box ? 'box' : 'sphere', cells });
    addPieces(modules.filter((other) => other.id !== instance.id && test(other, instance) && (box ? geo.gap(instance, other) : cellDistance(instance, other)) <= cells));
  } else {
    const bright = LIGHTS.includes(id) || id === BOOST;
    if (bright) shown = shine();
    if (PEOPLE[id]) {
      const { stat, hate = false, test = () => true } = PEOPLE[id];
      const cells = functionValue(id, stat, rarity);
      areas.push({ kind: 'sphere', cells, hate });
      addPeople(within(cells).filter(test));
      if (hate && !bright) tone = 'hate';
    }
  }
  return { areas, lights: shown, modules: [...pieces], least, residents: [...people], tone };
}
