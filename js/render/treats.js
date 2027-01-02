import * as THREE from '../../vendor/three/three.module.min.js';
import { instancePose, poseApply } from '../core/grid.js';
import { MILK_SPOT, MILK_SPARKLES, OVEN_SPOT, COOKIE_CRUMBS } from '../core/treatspots.js';
import { sharedUniforms, sectionPlanes } from './materials.js';

// Supplied milk and cookies: a rippling shine with sparkles, a warm oven with steam and crumbs; drawn only
const SHINE = { ripple: 0.3, speed: 0.22, blue: 0x8fc4e6, strength: 0.6 }; // rings per mm, cycles a second, ring colour and strength
const GLOW = { color: 0xff8a1f, size: 15, alpha: 0.85, pulse: 1.7 }; // oven light: colour, width in mm, strength, flicker speed
const KINDS = {
  sparkle: { color: 0xffffff, edge: 0x4fa3d8, size: [3.4, 3.4], rise: 0, drift: 0, life: 2.6, alpha: 1, star: true, each: 1 },
  steam: { color: 0xe9ddcc, edge: 0xcdb99f, size: [1.8, 5.2], rise: 15, drift: 3, life: 4.2, alpha: 0.6, star: false, each: 6 },
  crumb: { color: 0xa8693a, edge: 0x7a4520, size: [1.3, 0.7], rise: 11, drift: 5, life: 3.6, alpha: 0.95, star: false, each: 3 },
}; // sizes, rise and drift in mm, life in seconds, each: points per spot
const GOLDEN = 0.618034; // spreads point seeds over 0 to 1
const glsl = (value) => value.toFixed(3);
const LIFT = 3; // drawn after the modules

const shared = () => ({ uTime: sharedUniforms.uTime, uEffects: sharedUniforms.uEffects });
const clipped = { transparent: true, depthWrite: false, clipping: true, clippingPlanes: sectionPlanes };

const shineMaterial = () => new THREE.ShaderMaterial({
  ...clipped,
  side: THREE.DoubleSide,
  uniforms: { ...shared(), uBlue: { value: new THREE.Color(SHINE.blue) } },
  vertexShader: `attribute vec2 aSpot;
varying vec2 vSpot;
#include <clipping_planes_pars_vertex>
void main() {
  vSpot = aSpot;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  #include <clipping_planes_vertex>
  gl_Position = projectionMatrix * mvPosition;
}`,
  fragmentShader: `uniform float uTime;
uniform float uEffects;
uniform vec3 uBlue;
varying vec2 vSpot;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  float time = uTime * uEffects * ${glsl(SHINE.speed)};
  float near = length(vSpot - vec2(3.0, -2.0));
  float ring = 0.5 + 0.5 * sin((near * ${glsl(SHINE.ripple)} - time) * 6.2831853 + sin(vSpot.x * 0.7) * 0.5);
  float band = abs(fract((vSpot.x + vSpot.y) * 0.022 - time * 0.5) - 0.5);
  float gloss = 1.0 - smoothstep(0.03, 0.1, band);
  float line = smoothstep(0.45, 0.95, ring) * ${glsl(SHINE.strength)};
  gl_FragColor = vec4(mix(uBlue, vec3(1.0), gloss), max(line, gloss * 0.95));
}`,
});

const glowMaterial = () => new THREE.ShaderMaterial({
  ...clipped,
  uniforms: { ...shared(), uColor: { value: new THREE.Color(GLOW.color) } },
  vertexShader: `attribute vec2 aSpot;
varying vec2 vSpot;
#include <clipping_planes_pars_vertex>
void main() {
  vSpot = aSpot;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  mvPosition.xy += aSpot * ${glsl(GLOW.size / 2)};
  #include <clipping_planes_vertex>
  mvPosition.z += 4.0;
  gl_Position = projectionMatrix * mvPosition;
}`,
  fragmentShader: `uniform float uTime;
uniform float uEffects;
uniform vec3 uColor;
varying vec2 vSpot;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  float time = uTime * uEffects * ${glsl(GLOW.pulse)};
  float flicker = 0.88 + 0.08 * sin(time * 2.0) + 0.04 * sin(time * 5.3);
  float soft = 1.0 - smoothstep(0.0, 1.0, length(vSpot));
  gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.86, 0.45), soft * soft), soft * ${glsl(GLOW.alpha)} * flicker);
}`,
});

const pointMaterial = (kind, scale) => new THREE.ShaderMaterial({
  ...clipped,
  uniforms: { ...shared(), uScale: scale, uColor: { value: new THREE.Color(kind.color) }, uEdge: { value: new THREE.Color(kind.edge) } },
  vertexShader: `uniform float uTime;
uniform float uScale;
attribute float aSeed;
varying float vAlpha;
#include <clipping_planes_pars_vertex>
void main() {
  float age = fract(uTime / ${glsl(kind.life)} + aSeed);
  vec3 spot = position;
  spot.z += ${glsl(kind.rise)} * age;
  spot.xy += (vec2(fract(aSeed * 91.7), fract(aSeed * 53.3)) - 0.5) * ${glsl(kind.drift)} * age;
  vAlpha = ${glsl(kind.alpha)} * ${kind.star ? 'pow(max(0.0, sin(age * 3.1415927)), 4.0)' : 'smoothstep(0.0, 0.15, age) * (1.0 - smoothstep(0.5, 1.0, age))'};
  vec4 mvPosition = modelViewMatrix * vec4(spot, 1.0);
  #include <clipping_planes_vertex>
  gl_Position = projectionMatrix * mvPosition;
  float depth = projectionMatrix[2][3] < -0.5 ? -mvPosition.z : 1.0;
  gl_PointSize = mix(${glsl(kind.size[0])}, ${glsl(kind.size[1])}, age) * projectionMatrix[1][1] * uScale / depth;
}`,
  fragmentShader: `uniform vec3 uColor;
uniform vec3 uEdge;
varying float vAlpha;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  vec2 spot = abs(gl_PointCoord - 0.5) * 2.0;
  float reach = ${kind.star ? 'pow(pow(spot.x, 0.55) + pow(spot.y, 0.55), 1.8)' : 'length(spot)'};
  float alpha = vAlpha * (1.0 - smoothstep(${kind.star ? '0.8' : '0.4'}, 1.0, reach));
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(mix(uColor, uEdge, smoothstep(0.15, 0.75, reach)), alpha);
}`,
});

// Flat corners with their place on the piece, for the two sheets
function sheet(corners, spots) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  geometry.setAttribute('aSpot', new THREE.Float32BufferAttribute(spots.flat(), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}
function points(spots, each) {
  const geometry = new THREE.BufferGeometry();
  const all = spots.flatMap((spot) => Array.from({ length: each }, () => spot));
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(all.flat(), 3));
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(all.map((unused, index) => ((index + 1) * GOLDEN) % 1), 1));
  return geometry;
}
const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

export function createTreats(view) {
  const group = new THREE.Group();
  view.scene.add(group);
  const scale = { value: 1 };
  view.onResize((width, height) => { scale.value = (height * view.renderer.getPixelRatio()) / 2; });
  const materials = { shine: shineMaterial(), glow: glowMaterial(), ...Object.fromEntries(Object.entries(KINDS).map(([id, kind]) => [id, pointMaterial(kind, scale)])) };
  let shownKey = '';
  const add = (made) => {
    made.frustumCulled = false;
    made.renderOrder = LIFT;
    made.raycast = () => {};
    group.add(made);
  };
  const moving = () => group.visible && group.children.length > 0 && sharedUniforms.uEffects.value > 0;

  return {
    group,
    // Supplied pieces only: [{fv, x, y, z, rot, fp}]
    set(instances) {
      const key = JSON.stringify(instances.map(({ fv, x, y, z, rot }) => [fv, x, y, z, rot]));
      if (key === shownKey) return;
      shownKey = key;
      for (const child of [...group.children]) {
        group.remove(child);
        child.geometry.dispose();
      }
      for (const instance of instances) {
        const pose = instancePose(instance);
        const placed = (spots) => spots.map((spot) => poseApply(pose, ...spot));
        if (instance.fv === 'milk') {
          const { min, max, z } = MILK_SPOT;
          const corners = [[min[0], min[1]], [max[0], min[1]], [max[0], max[1]], [min[0], max[1]]];
          const middle = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
          add(new THREE.Mesh(sheet(placed(corners.map((corner) => [...corner, z])), corners.map(([x, y]) => [x - middle[0], y - middle[1]])), materials.shine));
          add(new THREE.Points(points(placed(MILK_SPARKLES), KINDS.sparkle.each), materials.sparkle));
        } else {
          const mouth = placed([OVEN_SPOT.mouth])[0];
          add(new THREE.Mesh(sheet(SQUARE.map(() => mouth), SQUARE), materials.glow));
          add(new THREE.Points(points(placed([OVEN_SPOT.flue]), KINDS.steam.each), materials.steam));
          add(new THREE.Points(points(placed(COOKIE_CRUMBS), KINDS.crumb.each), materials.crumb));
        }
      }
      view.requestRender();
    },
    // still: Effects off, so only the shine and the glow stay
    setShown(on, still) {
      group.visible = on;
      for (const child of group.children) if (child.isPoints) child.visible = !still;
      view.requestRender();
    },
    moving,
  };
}
