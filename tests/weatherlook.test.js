import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';
import { WEATHER_CARDS, WEATHER_LOOKS, WEATHER_PARTICLES, WEATHER_LOOK_SLOTS, CELL_MM, STORY_MM } from '../js/config.js';
import { festiveVariant } from '../js/core/festive.js';
import { normalizeVariant } from '../js/core/catalog.js';

installFakeDom();
const THREE = await import('../vendor/three/three.module.min.js');
const { createWeatherLook, clearPanels, warmSpheres, roofEdges } = await import('../js/render/weatherlook.js');
const { createWeather } = await import('../js/render/weatherfx.js');
const { sharedUniforms } = await import('../js/render/materials.js');

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const festive = (fv, id, x, y, z = 0) => ({ ...normalizeVariant(festiveVariant(fv, 99)), id, x, y, z, rot: 0 });
const plain = (family, id, x, y, z = 0) => ({ ...normalizeVariant({ family, fp: '1x1', h: 1, seed: id, mask: 15, roof: false }), id, x, y, z, rot: 0 });
const fakeView = () => {
  const lights = [];
  return { lights, scene: new THREE.Scene(), renderer: { getPixelRatio: () => 1 }, onResize() {}, requestRender() {}, setWeatherLight: (light) => lights.push(light) };
};

test('every card has a look of its own, and a backdrop', () => {
  const css = read('../css/arco.css');
  const looks = WEATHER_CARDS.map((card) => JSON.stringify(WEATHER_LOOKS[card]));
  assert.ok(looks.every(Boolean));
  assert.equal(new Set(looks).size, looks.length);
  for (const card of Object.keys(WEATHER_LOOKS)) assert.ok(css.includes(`body[data-weather='${card}']:not([data-mode='drawing']) .stage`), card);
  for (const [card, spec] of Object.entries(WEATHER_PARTICLES)) assert.ok(spec.rim !== undefined && spec.rim !== spec.color, `${card}: a darker rim`);
  const travel = (card) => WEATHER_PARTICLES[card].wind / Math.max(1, WEATHER_PARTICLES[card].fall);
  assert.ok(travel('snowstorm') > 0.5 && travel('snowstorm') < 1.5, 'the storm falls diagonally');
  assert.ok(travel('blizzard') > 5, 'the blizzard blows sideways');
  assert.ok(WEATHER_PARTICLES.lightsnow.fall < WEATHER_PARTICLES.snowstorm.fall && WEATHER_PARTICLES.lightsnow.size > WEATHER_PARTICLES.snowstorm.size, 'light snow: slow and large');
});

test('setting a card fills the shader values; no card puts every one back', () => {
  const view = fakeView();
  const look = createWeatherLook(view);
  look.set('coldsnap');
  assert.equal(document.body.dataset.weather, 'coldsnap');
  assert.ok(sharedUniforms.uFrost.value > 0 && sharedUniforms.uLineFrost.value > 0);
  look.set('blizzard');
  assert.ok(sharedUniforms.uHaze.value.x > 0 && sharedUniforms.uHaze.value.y > 0);
  look.set('thaw');
  assert.equal(sharedUniforms.uHaze.value.x, 0);
  assert.ok(sharedUniforms.uWet.value > 0);
  look.set(null);
  assert.equal(document.body.dataset.weather, '');
  for (const name of ['uFrost', 'uLineFrost', 'uPanelSnow', 'uWet', 'uCandle', 'uWarmth']) assert.equal(sharedUniforms[name].value, 0, name);
  assert.equal(view.lights.at(-1), null, 'plain daylight again');
});

test('snowstorm: panels are snowed over until something warm is near', () => {
  const panel = plain('solar', 1, 0, 0);
  assert.deepEqual(clearPanels([panel]), []);
  const [box] = clearPanels([panel, festive('hearth', 2, 1, 0)]);
  assert.ok(box.min[0] <= 0 && box.max[0] >= CELL_MM && box.max[2] >= STORY_MM);
  const look = createWeatherLook(fakeView());
  look.set('snowstorm', { modules: [panel, festive('hearth', 2, 1, 0)] });
  assert.equal(sharedUniforms.uPanelSnow.value, 1);
  assert.ok(sharedUniforms.uClearMax.value[0].x >= CELL_MM);
  assert.ok(sharedUniforms.uClearMax.value[1].x < sharedUniforms.uClearMin.value[1].x, 'empty slots hold nothing');
  look.set(null);
});

test('long night: heat ranges glow and the clock is locked', () => {
  const look = createWeatherLook(fakeView());
  const pieces = Array.from({ length: WEATHER_LOOK_SLOTS + 3 }, (unused, index) => festive('hearth', index, index, 0));
  look.set('longnight', { modules: pieces });
  assert.equal(warmSpheres(pieces).length, WEATHER_LOOK_SLOTS + 3);
  assert.ok(sharedUniforms.uWarmAt.value.every((spot) => spot.w > 0), 'as many as there is room for');
  assert.ok(WEATHER_LOOKS.longnight.night);
  look.set(null);
  const app = read('../js/arco.js');
  assert.match(app, /timeOfDay = nightLocked \? 'night' :/);
  assert.match(app, /timeSlider\.disabled = on;/);
  assert.match(read('../index.html'), /id="timeLocked"/);
});

test('thaw: drips start on open roof edges only', () => {
  const alone = roofEdges([plain('housing', 1, 0, 0)]);
  assert.equal(alone.length, 12);
  assert.ok(alone.every(([, , z]) => z === STORY_MM));
  assert.equal(roofEdges([plain('housing', 1, 0, 0), plain('housing', 2, 1, 0)]).length, 18, 'none between neighbours');
  assert.ok(roofEdges([plain('housing', 1, 0, 0), plain('housing', 2, 0, 0, 1)]).every(([, , z]) => z === STORY_MM * 2), 'none under a piece');
  const view = fakeView();
  const weather = createWeather(view, false);
  weather.set('thaw', alone);
  assert.equal(weather.group.children[0].geometry.attributes.position.count, 12);
  weather.set('thaw', []);
  assert.equal(weather.group.children[0].geometry.attributes.position.count, 0);
});

test('special build: a warm spotlight over the special once it is placed', () => {
  const view = fakeView();
  const look = createWeatherLook(view);
  look.set('special', { special: null });
  assert.equal(sharedUniforms.uSpot.value.w, 0);
  look.set('special', { special: festive('snowglobe', 1, 2, 1) });
  assert.ok(sharedUniforms.uSpot.value.w > CELL_MM * 0.5);
  assert.equal(view.scene.children.length, 1);
  assert.ok(view.scene.children[0].visible);
  look.set(null);
  assert.equal(view.scene.children[0].visible, false);
});

test('the floor being built on stays clear of haze and flakes', () => {
  const look = createWeatherLook(fakeView());
  look.keepClear(3);
  assert.deepEqual(sharedUniforms.uKeep.value.toArray(), [3.5 * STORY_MM, 1]);
  look.keepClear(null);
  assert.equal(sharedUniforms.uKeep.value.y, 0);
  assert.match(read('../js/ui/build.js'), /app\.onGhost\(ghost \? ghost\.instance\.z : null\)/);
});
