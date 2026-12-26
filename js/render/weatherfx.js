import * as THREE from '../../vendor/three/three.module.min.js';
import { WEATHER_PARTICLES, WEATHER_BOX, WEATHER_GLINT_S, PARTICLE_LIGHT_SHARE, CELL_MM, STORY_MM, PLINTH_DIAMETER_CELLS } from '../config.js';
import { sharedUniforms } from './materials.js';

// Ladder weather (Frost Line, Run E2): one sparse point cloud per card, drawn behind the puzzle's own pieces
const GOLDEN = 0.618034; // spreads seeds over 0 to 1
const glsl = (value) => value.toFixed(3);

const VERTEX = (spec, half, height) => `
uniform float uTime;
uniform float uScale;
attribute float aSeed;
varying float vAlpha;
void main() {
  float t = uTime;
  vec3 spot = position;
  float pace = 0.7 + 0.6 * fract(aSeed * 13.1);
  ${spec.kind === 'glint' ? `
  float wave = sin(t * ${glsl((2 * Math.PI) / WEATHER_GLINT_S)} * pace + aSeed * 40.0);
  vAlpha = ${glsl(spec.alpha)} * pow(max(0.0, wave), 14.0);` : `
  spot.z = mod(spot.z - ${glsl(spec.fall)} * t * pace, ${glsl(height)});
  float sway = sin(t * 0.8 * pace + aSeed * 31.0) * ${glsl(spec.sway)};
  spot.x = mod(spot.x + ${glsl(spec.wind)} * t * pace + sway + ${glsl(half)}, ${glsl(half * 2)}) - ${glsl(half)};
  vAlpha = ${glsl(spec.alpha)} * smoothstep(0.0, ${glsl(height * 0.1)}, spot.z) * (1.0 - smoothstep(${glsl(height * 0.8)}, ${glsl(height)}, spot.z));`}
  vec4 mvPosition = modelViewMatrix * vec4(spot, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float depth = projectionMatrix[2][3] < -0.5 ? -mvPosition.z : 1.0;
  gl_PointSize = ${glsl(spec.size)} * projectionMatrix[1][1] * uScale / depth;
}
`;

const FRAGMENT = `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float edge = length(gl_PointCoord - 0.5) * 2.0;
  float alpha = vAlpha * (1.0 - smoothstep(0.4, 1.0, edge));
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uColor, alpha);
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
    set(next) {
      if (next === card) return;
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
        uniforms: { uTime: sharedUniforms.uTime, uScale: scale, uColor: { value: new THREE.Color(spec.color) } },
        vertexShader: VERTEX(spec, half, height),
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: spec.kind === 'glint' ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      points = new THREE.Points(cloud(spec, count, half, height), material);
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
