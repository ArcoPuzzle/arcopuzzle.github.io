import * as THREE from '../../vendor/three/three.module.min.js';
import { WEATHER_PARTICLES, WEATHER_BOX, WEATHER_GLINT_S, DRIP_FALL_MM, DRIP_WAIT_S, PARTICLE_LIGHT_SHARE, CELL_MM, STORY_MM, PLINTH_DIAMETER_CELLS } from '../config.js';
import { sharedUniforms } from './materials.js';

// Ladder weather (Frost Line, Run E2): one sparse point cloud per card, drawn behind the puzzle's own pieces
const GOLDEN = 0.618034; // spreads seeds over 0 to 1
const glsl = (value) => value.toFixed(3);

const VERTEX = (spec, half, height) => `
uniform float uTime;
uniform float uScale;
attribute float aSeed;
varying float vAlpha;
varying vec2 vAlong;
uniform vec2 uKeep;
void main() {
  float t = uTime;
  vec3 path = vec3(0.0, 0.0, -1.0);
  vec3 spot = position;
  float pace = 0.7 + 0.6 * fract(aSeed * 13.1);
  ${spec.kind === 'glint' ? `
  float wave = sin(t * ${glsl((2 * Math.PI) / WEATHER_GLINT_S)} * pace + aSeed * 40.0);
  vAlpha = ${glsl(spec.alpha)} * pow(max(0.0, wave), 14.0);` : spec.kind === 'drip' ? `
  float wait = mix(${glsl(DRIP_WAIT_S[0])}, ${glsl(DRIP_WAIT_S[1])}, fract(aSeed * 7.7));
  float since = fract(t / wait + aSeed * 19.0) * wait;
  float drop = 0.5 * ${glsl(DRIP_FALL_MM)} * since * since;
  vAlpha = ${glsl(spec.alpha)} * step(drop, position.z);
  spot.z = max(0.0, position.z - drop);` : `
  path = normalize(vec3(${glsl(spec.wind)}, 0.0, ${glsl(-spec.fall)}));
  spot.z = mod(spot.z - ${glsl(spec.fall)} * t * pace, ${glsl(height)});
  float sway = sin(t * 0.8 * pace + aSeed * 31.0) * ${glsl(spec.sway)};
  spot.x = mod(spot.x + ${glsl(spec.wind)} * t * pace + sway + ${glsl(half)}, ${glsl(half * 2)}) - ${glsl(half)};
  vAlpha = ${glsl(spec.alpha)} * smoothstep(0.0, ${glsl(height * 0.1)}, spot.z) * (1.0 - smoothstep(${glsl(height * 0.8)}, ${glsl(height)}, spot.z));`}
  // Flakes thin out round the floor being built on
  vAlpha *= 1.0 - 0.8 * uKeep.y * (1.0 - smoothstep(${glsl(STORY_MM * 0.6)}, ${glsl(STORY_MM * 1.4)}, abs(spot.z - uKeep.x)));
  // The path on screen, for flakes that smear along it
  vAlong = normalize((modelViewMatrix * vec4(path, 0.0)).xy + vec2(0.0001, 0.0));
  vec4 mvPosition = modelViewMatrix * vec4(spot, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float depth = projectionMatrix[2][3] < -0.5 ? -mvPosition.z : 1.0;
  gl_PointSize = ${glsl(spec.size * (spec.streak || 1))} * projectionMatrix[1][1] * uScale / depth;
}
`;

// A pale core with a soft darker rim, so it reads on a light backdrop
const FRAGMENT = (spec) => `
uniform vec3 uColor;
uniform vec3 uRim;
varying float vAlpha;
varying vec2 vAlong;
void main() {
  vec2 at = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
  float edge = length(vec2(dot(at, vAlong), (at.x * vAlong.y - at.y * vAlong.x) * ${glsl(spec.streak || 1)}));
  float core = 1.0 - smoothstep(0.35, 0.72, edge);
  float alpha = vAlpha * max(core, 0.55 * (1.0 - smoothstep(0.6, 1.0, edge)));
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(uRim, uColor, core), alpha);
}
`;

// Seeded spots in a box round the plinth; glints sit low, the rest fill the height
function cloud(spec, count, half, height) {
  const positions = [];
  const seeds = [];
  for (let index = 0; index < count; index++) {
    const seed = ((index + 1) * GOLDEN) % 1;
    const angle = seed * Math.PI * 2 * 97.3;
    const radius = half * Math.sqrt(((index * 0.7548777) % 1));
    const z = spec.kind === 'glint' ? ((index * 0.5698403) % 1) * STORY_MM * 3 : ((index * 0.5698403) % 1) * height;
    positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
    seeds.push(seed);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
  return geometry;
}

// Drips start on roof edges: spots picked evenly from the list
function dripCloud(edges, count) {
  const spots = edges.length > count ? Array.from({ length: count }, (unused, index) => edges[Math.floor((index * edges.length) / count)]) : edges;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots.flat(), 3));
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(spots.map((unused, index) => ((index + 1) * GOLDEN) % 1), 1));
  return geometry;
}

// shade: an element over the stage, under the panels, for the Long night's dim
export function createWeather(view, light, shade = null) {
  const group = new THREE.Group();
  view.scene.add(group);
  const scale = { value: 1 };
  view.onResize((width, height) => {
    scale.value = (height * view.renderer.getPixelRatio()) / 2;
  });
  const half = (PLINTH_DIAMETER_CELLS * CELL_MM * WEATHER_BOX.reach) / 2;
  const height = WEATHER_BOX.stories * STORY_MM;
  let points = null;
  let card = null;
  let edges = [];

  function clear() {
    if (!points) return;
    group.remove(points);
    points.geometry.dispose();
    points.material.dispose();
    points = null;
  }

  return {
    group,
    // The card on show, or null for none
    // roofEdges: drip spots, read only by a card that drips
    set(next, roofEdges = []) {
      const drips = !!next && (WEATHER_PARTICLES[next] || {}).kind === 'drip';
      if (next === card && (!drips || JSON.stringify(roofEdges) === JSON.stringify(edges))) return;
      edges = drips ? roofEdges : [];
      card = next;
      clear();
      const spec = WEATHER_PARTICLES[card];
      if (shade) shade.style.setProperty('--weather-dim', String(spec && spec.dim ? spec.dim : 0));
      if (!spec) {
        view.requestRender();
        return;
      }
      const count = Math.round(spec.count * (light ? PARTICLE_LIGHT_SHARE : 1));
      const material = new THREE.ShaderMaterial({
        uniforms: { uTime: sharedUniforms.uTime, uScale: scale, uKeep: sharedUniforms.uKeep, uColor: { value: new THREE.Color(spec.color) }, uRim: { value: new THREE.Color(spec.rim) } },
        vertexShader: VERTEX(spec, half, height),
        fragmentShader: FRAGMENT(spec),
        transparent: true,
        depthWrite: false,
      });
      points = new THREE.Points(spec.kind === 'drip' ? dripCloud(edges, count) : cloud(spec, count, half, height), material);
      points.frustumCulled = false;
      points.renderOrder = 3;
      group.add(points);
      view.requestRender();
    },
    setShown(on) {
      group.visible = on;
      if (shade) shade.hidden = !on || !card || !(WEATHER_PARTICLES[card] || {}).dim;
      view.requestRender();
    },
    // True while flakes need frames
    moving: () => !!points && group.visible,
  };
}
