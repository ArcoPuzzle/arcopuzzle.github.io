import * as THREE from '../../vendor/three/three.module.min.js';
import { figureBatches, patternAt, finishAt, GLASS_OPACITY } from '../core/figuremesh.js';
import { ACCENT_MATERIALS } from '../core/figuretier.js';

const MATTE_ROUGHNESS = 0.85; // painted wood body
const GLOSS_ROUGHNESS = 0.28; // glossy head and hands
const PATTERN_PX = 128; // pattern texture edge
const FINISH_LOOK = {
  metal: { roughness: 0.2, metalness: 0.95, env: 1.4 },
  none: { roughness: 0.95, metalness: 0, env: 0 },
  gloss: { roughness: 0.3, metalness: 0, env: 0.5 },
  enamel: { roughness: 0.16, metalness: 0, env: 0.9, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.45, iridescenceIOR: 1.35 },
}; // material per accent sheen: metal reads gilded, enamel keeps a pearly clear coat; env: reflection strength
const ENV_SIZE = [256, 128]; // accent reflection gradient, width and height
const ENV_STOPS = [[0, '#ffffff'], [0.38, '#f4f1ea'], [0.47, '#ffffff'], [0.5, '#8d8a84'], [0.62, '#cfcbc2'], [1, '#55524d']]; // sky, a bright band at the horizon, floor

// One shared studio gradient the accents reflect, so gilded and enamel read in every 3D view
let environment = null;
function accentEnvironment() {
  if (environment) return environment;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = ENV_SIZE;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, ENV_SIZE[1]);
  for (const [at, colour] of ENV_STOPS) gradient.addColorStop(at, colour);
  context.fillStyle = gradient;
  context.fillRect(0, 0, ...ENV_SIZE);
  environment = new THREE.CanvasTexture(canvas);
  environment.mapping = THREE.EquirectangularReflectionMapping;
  environment.colorSpace = THREE.SRGBColorSpace;
  return environment;
}

// Compiles the slow reflection blur shader in the background, so the first gilded figure does not freeze the page
// Reads the generator's private parts: a three.js without them skips this and compiles on first use
export async function warmReflections(renderer) {
  const generator = new THREE.PMREMGenerator(renderer);
  try {
    generator._setSize(ENV_SIZE[0] / 4);
    const spare = generator._allocateTargets();
    const mesh = new THREE.Mesh(generator._lodMeshes[1].geometry, generator._ggxMaterial);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(generator._pingPongRenderTarget);
    const ready = renderer.compileAsync(mesh, new THREE.OrthographicCamera());
    renderer.setRenderTarget(before);
    spare.dispose();
    await ready;
  } catch { /* compiled on first use instead */ }
  // Kept until the caller is done: the compiled shader lives as long as this
  return () => generator.dispose();
}

// Buffer geometry from one batch of triangles
function batchGeometry(batch) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(batch.normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uvs, 2));
  geometry.setIndex(batch.index);
  geometry.computeBoundingSphere();
  return geometry;
}

// Stripes or dots painted from the shared pattern rule
function patternTexture(pattern) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PATTERN_PX;
  const context = canvas.getContext('2d');
  const image = context.createImageData(PATTERN_PX, PATTERN_PX);
  for (let y = 0; y < PATTERN_PX; y++) {
    for (let x = 0; x < PATTERN_PX; x++) {
      const hex = patternAt(pattern, pattern.base, (x + 0.5) / PATTERN_PX, 1 - (y + 0.5) / PATTERN_PX);
      const spot = (y * PATTERN_PX + x) * 4;
      image.data[spot] = (hex >> 16) & 255;
      image.data[spot + 1] = (hex >> 8) & 255;
      image.data[spot + 2] = hex & 255;
      image.data[spot + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Finish brightness as a grey texture, multiplied into the part's own colour
function finishTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PATTERN_PX;
  const context = canvas.getContext('2d');
  const image = context.createImageData(PATTERN_PX, PATTERN_PX);
  for (let y = 0; y < PATTERN_PX; y++) {
    for (let x = 0; x < PATTERN_PX; x++) {
      const grey = Math.round(255 * finishAt(kind, (x + 0.5) / PATTERN_PX, 1 - (y + 0.5) / PATTERN_PX));
      const spot = (y * PATTERN_PX + x) * 4;
      image.data[spot] = image.data[spot + 1] = image.data[spot + 2] = grey;
      image.data[spot + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Material of a finished part, or of a part that gives light
function finishMaterial(kind) {
  const look = FINISH_LOOK[ACCENT_MATERIALS[kind].sheen];
  const options = { map: finishTexture(kind), vertexColors: true, roughness: ACCENT_MATERIALS[kind].rough ?? look.roughness, metalness: look.metalness, ...(look.env > 0 ? { envMap: accentEnvironment(), envMapIntensity: look.env } : {}) };
  return look.clearcoat ? new THREE.MeshPhysicalMaterial({ ...options, clearcoat: look.clearcoat, clearcoatRoughness: look.clearcoatRoughness, ...(look.iridescence ? { iridescence: look.iridescence, iridescenceIOR: look.iridescenceIOR } : {}) }) : new THREE.MeshStandardMaterial(options);
}
// A tinted lens: see-through with a soft shine
const glassMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: GLASS_OPACITY, depthWrite: false, roughness: 0.18, metalness: 0, envMap: accentEnvironment(), envMapIntensity: 0.6 });
const glowMaterial = () => new THREE.MeshBasicMaterial({ vertexColors: true });

// Sparks off a lit sparkler: one shared set of points, moved in the shader so nothing is rebuilt
const SPARK_COUNT = 34; // sparks in the air at once per sparkler
const SPARK_REACH_MM = 15; // furthest a spark flies, mm
const SPARK_FALL_MM = 7; // drop over a spark's life, mm
const SPARK_RATE = 1.5; // lives a second
const SPARK_PX = 3.2; // spark size, px
let sparks = null;
function sparkParts() {
  if (sparks) return sparks;
  const geometry = new THREE.BufferGeometry();
  const spread = new Float32Array(SPARK_COUNT * 3);
  const phase = new Float32Array(SPARK_COUNT);
  for (let index = 0; index < SPARK_COUNT; index++) {
    const turn = index * 2.39996;
    const rise = 1 - ((index + 0.5) / SPARK_COUNT) * 2;
    const flat = Math.sqrt(1 - rise * rise);
    spread.set([Math.cos(turn) * flat, Math.sin(turn) * flat, rise], index * 3);
    phase[index] = (index * 0.61803) % 1;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(spread, 3));
  geometry.setAttribute('phase', new THREE.BufferAttribute(phase, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uSize: { value: SPARK_PX * Math.min(2, globalThis.devicePixelRatio || 1) } },
    vertexShader: `attribute float phase; uniform float uTime; uniform float uSize; varying float vLife;
      void main() {
        float turn = uTime * ${SPARK_RATE.toFixed(2)} + phase;
        vLife = fract(turn);
        float far = 0.55 + 0.45 * fract(sin((phase + floor(turn)) * 91.7) * 437.5);
        vec3 at = position * ${SPARK_REACH_MM.toFixed(1)} * far * sqrt(vLife);
        at.z -= ${SPARK_FALL_MM.toFixed(1)} * vLife * vLife;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
        gl_PointSize = uSize * (1.0 - vLife * 0.6);
      }`,
    fragmentShader: `varying float vLife;
      void main() {
        if (length(gl_PointCoord - 0.5) > 0.5) discard;
        gl_FragColor = vec4(mix(vec3(1.0, 0.95, 0.75), vec3(1.0, 0.62, 0.12), vLife), 1.0 - vLife * vLife);
      }`,
  });
  sparks = { geometry, material, still: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches };
  return sparks;
}
function sparkPoints(tip) {
  const { geometry, material, still } = sparkParts();
  const points = new THREE.Points(geometry, material);
  points.position.set(...tip);
  points.frustumCulled = false;
  if (!still) points.onBeforeRender = () => {
    material.uniforms.uTime.value = performance.now() / 1000;
    material.uniformsNeedUpdate = true;
  };
  return points;
}

export const figureMaterials = () => ({
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: MATTE_ROUGHNESS, metalness: 0 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: GLOSS_ROUGHNESS, metalness: 0 }),
});

// One group per bone (head, torso, hips, handL, handR), each with its meshes, in model mm
export function figureBones(figure, materials = figureMaterials()) {
  const { bones, pattern, finish } = figureBatches(figure);
  const own = {
    pattern: pattern ? new THREE.MeshStandardMaterial({ map: patternTexture(pattern), vertexColors: true, roughness: MATTE_ROUGHNESS, metalness: 0 }) : null,
    finish: finish ? finishMaterial(finish) : null,
    glow: Object.values(bones).some((batches) => batches.glow.index.length > 0) ? glowMaterial() : null,
    glass: Object.values(bones).some((batches) => batches.glass.index.length > 0) ? glassMaterial() : null,
  };
  for (const material of Object.values(own)) if (material) material.userData.own = true;
  const groups = {};
  for (const [bone, batches] of Object.entries(bones)) {
    const group = new THREE.Group();
    for (const [key, batch] of Object.entries(batches)) {
      if (batch.index.length === 0) continue;
      const mesh = new THREE.Mesh(batchGeometry(batch), own[key] !== undefined ? own[key] : materials[key]);
      mesh.castShadow = true;
      group.add(mesh);
    }
    for (const part of figure.parts) if (part.spark && part.bone === bone) group.add(sparkPoints(part.c));
    groups[bone] = group;
  }
  return groups;
}

// A standing figure facing -y, feet at the origin
export function figureMesh(figure, materials) {
  const root = new THREE.Group();
  for (const group of Object.values(figureBones(figure, materials))) root.add(group);
  root.userData.dispose = () => root.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry.dispose();
    if (child.material.userData.own) {
      if (child.material.map) child.material.map.dispose();
      child.material.dispose();
    }
  });
  return root;
}
