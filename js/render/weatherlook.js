import * as THREE from '../../vendor/three/three.module.min.js';
import { CELL_MM, STORY_MM, WEATHER_LOOKS, WEATHER_LOOK_SLOTS } from '../config.js';
import { sharedUniforms } from './materials.js';
import { warmSources, warmthPlan, isWarm, centreOf } from '../core/warmth.js';
import { instanceCells } from '../core/grid.js';

// Each weather card's look (Run FL2): light, backdrop, frost, snow, water, haze and the special's spotlight
const CONE_SIDES = 48; // roundness of the spotlight's beam
const CONE_LIFT_CELLS = 7; // beam height over the special, cells
const EDGE_STEPS = 3; // drip points along one cell of roof edge
const EDGE_OUT_MM = 0.8; // drips fall just clear of the wall
const PANEL_FAMILY = 'solar'; // pieces whose panels snow over

// Box of a piece in mm, a touch larger than the piece
function boxOf(instance, pad = 1) {
  const cells = instanceCells(instance);
  const [xs, ys] = [cells.map(([x]) => x), cells.map(([, y]) => y)];
  return {
    min: [Math.min(...xs) * CELL_MM - pad, Math.min(...ys) * CELL_MM - pad, instance.z * STORY_MM - pad],
    max: [(Math.max(...xs) + 1) * CELL_MM + pad, (Math.max(...ys) + 1) * CELL_MM + pad, (instance.z + (instance.h || 1)) * STORY_MM + pad],
  };
}

// Boxes of the solar pieces a warm spot keeps clear of snow
export function clearPanels(modules, warmHomes = []) {
  const solar = modules.filter((instance) => instance.family === PANEL_FAMILY);
  if (solar.length === 0) return [];
  const plan = warmthPlan(modules, warmHomes);
  return solar.filter((instance) => isWarm(plan, instance)).map((instance) => boxOf(instance));
}

// Warm spheres in mm, widest first
export const warmSpheres = (modules) => warmSources(modules).map(({ point, radius }) => [...point, radius * CELL_MM]).sort((first, second) => second[3] - first[3]);

// Points along open roof edges, where meltwater drips
export function roofEdges(modules) {
  const filled = new Set(modules.flatMap((instance) => instanceCells(instance).flatMap(([x, y]) => Array.from({ length: instance.h || 1 }, (unused, step) => `${x},${y},${instance.z + step}`))));
  const out = [];
  for (const instance of modules) {
    const top = instance.z + (instance.h || 1);
    for (const [x, y] of instanceCells(instance)) {
      if (filled.has(`${x},${y},${top}`)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (filled.has(`${x + dx},${y + dy},${top - 1}`)) continue;
        for (let step = 0; step < EDGE_STEPS; step++) {
          const along = (step + 0.5) / EDGE_STEPS - 0.5;
          out.push([(x + 0.5 + dx * 0.5 + dy * along) * CELL_MM + dx * EDGE_OUT_MM, (y + 0.5 + dy * 0.5 + dx * along) * CELL_MM + dy * EDGE_OUT_MM, top * STORY_MM]);
        }
      }
    }
  }
  return out;
}

// The spotlight's beam: a soft warm cone, brightest at the lamp
function beam(color, strength) {
  const geometry = new THREE.ConeGeometry(1, 1, CONE_SIDES, 1, true);
  geometry.rotateX(Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    vertexShader: 'varying float vRise;\nvoid main() {\n  vRise = position.z + 0.5;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
    fragmentShader: 'uniform vec3 uColor;\nuniform float uStrength;\nvarying float vRise;\nvoid main() {\n  gl_FragColor = vec4(uColor, uStrength * vRise * vRise);\n}',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

export function createWeatherLook(view) {
  let cone = null;
  const color = (uniform, hex) => uniform.value.setHex(hex);

  function aimSpot(look, instance) {
    const on = !!(look.spot && instance);
    sharedUniforms.uSpot.value.w = 0;
    if (cone) cone.visible = on;
    if (!on) return;
    const point = centreOf(instance);
    const cells = instanceCells(instance).length;
    const reach = CELL_MM * (0.75 + Math.sqrt(cells) * look.spot.reach);
    sharedUniforms.uSpot.value.set(point[0], point[1], instance.z * STORY_MM, reach);
    color(sharedUniforms.uSpotColor, look.spot.color);
    if (!cone) {
      cone = beam(look.spot.color, look.spot.beam);
      view.scene.add(cone);
    }
    const height = CONE_LIFT_CELLS * CELL_MM + (instance.h || 1) * STORY_MM;
    cone.scale.set(reach, reach, height);
    cone.position.set(point[0], point[1], instance.z * STORY_MM + height / 2);
  }

  return {
    // card: a weather card or null; modules: the pieces on the plinth; special: the placed special piece or null
    set(card, { modules = [], special = null } = {}) {
      const look = WEATHER_LOOKS[card] || {};
      document.body.dataset.weather = WEATHER_LOOKS[card] ? card : '';
      sharedUniforms.uFrost.value = look.frost || 0;
      sharedUniforms.uLineFrost.value = look.lines || 0;
      sharedUniforms.uPanelSnow.value = look.panels ? 1 : 0;
      sharedUniforms.uWet.value = look.wet || 0;
      sharedUniforms.uCandle.value = look.candle || 0;
      sharedUniforms.uHaze.value.set(...(look.haze ? look.haze.amount : [0, 0]));
      if (look.haze) color(sharedUniforms.uHazeColor, look.haze.color);
      const clear = look.panels ? clearPanels(modules).slice(0, WEATHER_LOOK_SLOTS) : [];
      const warm = look.warmth ? warmSpheres(modules).slice(0, WEATHER_LOOK_SLOTS) : [];
      sharedUniforms.uWarmth.value = look.warmth || 0;
      for (let slot = 0; slot < WEATHER_LOOK_SLOTS; slot++) {
        const box = clear[slot] || { min: [1, 1, 1], max: [-1, -1, -1] };
        sharedUniforms.uClearMin.value[slot].set(...box.min);
        sharedUniforms.uClearMax.value[slot].set(...box.max);
        sharedUniforms.uWarmAt.value[slot].set(...(warm[slot] || [0, 0, 0, 0]));
      }
      aimSpot(look, special);
      view.setWeatherLight(look.light || null, look.moon || null);
      view.requestRender();
    },
    // Floor being built on, in mm, kept clear of haze and flakes; null when nothing is carried
    keepClear(level) {
      sharedUniforms.uKeep.value.set(level === null ? 0 : (level + 0.5) * STORY_MM, level === null ? 0 : 1);
      view.requestRender();
    },
  };
}
