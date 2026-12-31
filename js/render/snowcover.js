import * as THREE from '../../vendor/three/three.module.min.js';
import { CELL_MM } from '../config.js';
import { instancePose } from '../core/grid.js';
import { SNOW_FREE, SNOW_STEP_MM, rasterTops } from '../core/snowfield.js';
import { sectionPlanes, sharedUniforms } from './materials.js';
import { plinthEdgeMm } from './scene.js';

// The Snow machine's lying snow with a few things left in it, drawn only
const SNOW_COLOR = 0xe3e9f0; // snow in the light
const SNOW_SHADE = 'vec3(0.6, 0.71, 0.86)'; // its blue tint on slopes and thin edges
const SNOW_SUN = 'vec2(-0.55, -0.83)'; // slopes facing away from here take more of it
const SNOW_ROUGHNESS = 0.82; // soft, with a faint shine
const SPIN_KIND = 2.5; // moving parts from this kind up hold no snow
const SETTLE_MS = 700; // new pieces finish building before snow lies on them
const CHANGE_MS = 60; // quiet time before a change is worked out
const RETRY_MS = 300; // wait for a piece's mesh
const LINE_CLEAR_MM = 1; // bare ground each side of a pipe or cable
const LINE_TOP_MM = 5; // lines higher than this leave the ground alone
const FLAT_SHARE = 0.85; // snow presses down this much while a range shows
const BARE_PIECES = { snowmachine: SNOW_FREE.tops, igloo: SNOW_FREE.tops, snowfence: SNOW_FREE.all, snowglobe: SNOW_FREE.tops, icerink: SNOW_FREE.all }; // pieces of snow and ice, and the machine that blows it off itself
const TONES = { snow: SNOW_COLOR, coal: 0x2b2a29, carrot: 0xe07a2c, red: 0xb8302c, green: 0x2f6b46, wood: 0x8a6240, steel: 0x9aa3ab }; // paints of the things in the snow

// Triangles of a mesh for the grid, in the frame of a matrix
function trianglesOf(geometry, matrix) {
  const position = geometry.getAttribute('position');
  const meta = geometry.getAttribute('aMeta');
  const index = geometry.getIndex();
  const at = new Float32Array(position.count * 3);
  const spot = new THREE.Vector3();
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (let vertex = 0; vertex < position.count; vertex++) {
    spot.fromBufferAttribute(position, vertex).applyMatrix4(matrix);
    at.set([spot.x, spot.y, spot.z], vertex * 3);
    bounds[0] = Math.min(bounds[0], spot.x);
    bounds[1] = Math.min(bounds[1], spot.y);
    bounds[2] = Math.max(bounds[2], spot.x);
    bounds[3] = Math.max(bounds[3], spot.y);
  }
  const count = index ? index.count : position.count;
  const corner = (order) => (index ? index.getX(order) : order);
  return {
    at,
    bounds,
    each(emit) {
      for (let order = 0; order < count; order += 3) {
        const [a, b, c] = [corner(order), corner(order + 1), corner(order + 2)];
        if (meta && meta.getX(a) > SPIN_KIND) continue;
        const panel = !!meta && meta.getX(a) > 0.5 && meta.getX(a) < 1.5 && meta.getY(a) > 0.5;
        emit(at[a * 3], at[a * 3 + 1], at[a * 3 + 2], at[b * 3], at[b * 3 + 1], at[b * 3 + 2], at[c * 3], at[c * 3 + 1], at[c * 3 + 2], panel);
      }
    },
  };
}

// Shown meshes of a group with each copy's place
function eachMesh(group, visit) {
  const matrix = new THREE.Matrix4();
  group.updateWorldMatrix(true, true);
  group.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    if (!mesh.isInstancedMesh) return visit(mesh, mesh.matrixWorld);
    for (let copy = 0; copy < mesh.count; copy++) {
      mesh.getMatrixAt(copy, matrix);
      visit(mesh, matrix.premultiply(mesh.matrixWorld));
    }
  });
}

function snowMaterial() {
  const material = new THREE.MeshStandardMaterial({ color: SNOW_COLOR, roughness: SNOW_ROUGHNESS, side: THREE.DoubleSide, clippingPlanes: sectionPlanes });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFocus = sharedUniforms.uFocus;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLift;\nuniform float uFocus;\nvarying float vLift;\nvarying vec3 vSnow;\nvarying vec3 vRise;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRise = normal;\nvLift = aLift;\ntransformed.z -= aLift * uFocus * ${FLAT_SHARE.toFixed(2)};\nvSnow = transformed;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLift;\nvarying vec3 vSnow;\nvarying vec3 vRise;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 snowRise = normalize(vRise);
        float snowSteep = clamp(1.0 - abs(snowRise.z) + 0.9 * max(0.0, -dot(snowRise.xy, ${SNOW_SUN})), 0.0, 1.0);
        diffuseColor.rgb *= mix(vec3(1.0), ${SNOW_SHADE}, clamp(snowSteep * 1.1 + (1.0 - smoothstep(0.2, 1.8, vLift)) * 0.12, 0.0, 1.0));
        diffuseColor.rgb += (fract(sin(dot(floor(vSnow.xy * 2.6), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.022;`);
  };
  material.customProgramCacheKey = () => 'arco:snow';
  return material;
}

const ball = (radius) => new THREE.SphereGeometry(radius, 14, 10);
const rod = (radius, long, sides = 7) => new THREE.CylinderGeometry(radius, radius, long, sides).rotateX(Math.PI / 2);
const slab = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// Each thing as [paint, shape, place, turn], standing on the snow, its front toward -y
const THINGS = {
  snowman: (pick) => [
    ['snow', ball(2.9), [0, 0, 1.9]], ['snow', ball(2.15), [0, 0, 5.5]], ['snow', ball(1.6), [0, 0, 8.4]],
    ['carrot', new THREE.ConeGeometry(0.3, 1.7, 7).rotateX(Math.PI), [0, -2.2, 8.4]],
    ...[-0.55, 0.55].map((x) => ['coal', ball(0.24), [x, -1.42, 8.9]]),
    ...[4.7, 5.6, 6.5].map((z) => ['coal', ball(0.24), [0, -(2.12 - Math.abs(z - 5.5) * 0.25), z]]),
    [pick < 0.5 ? 'red' : 'green', new THREE.TorusGeometry(1.35, 0.42, 7, 16), [0, 0, 7.15]],
    [pick < 0.5 ? 'red' : 'green', slab(0.8, 0.4, 2), [0.9, -1.75, 6], [0.15, 0, 0]],
    ...(pick < 0.7 ? [['coal', new THREE.CylinderGeometry(1.75, 1.75, 0.25, 14).rotateX(Math.PI / 2), [0, 0, 9.65]], ['coal', new THREE.CylinderGeometry(1.15, 1.2, 1.7, 14).rotateX(Math.PI / 2), [0, 0, 10.5]], ['red', new THREE.CylinderGeometry(1.24, 1.24, 0.4, 14).rotateX(Math.PI / 2), [0, 0, 9.95]]] : []),
    ...[-1, 1].flatMap((side) => [['wood', rod(0.17, 3.6), [side * 3.2, 0, 6.6], [0, side * 1.05, 0]], ['wood', rod(0.13, 1.1), [side * 4.3, 0, 7.5], [0, side * 0.35, 0]]]),
  ],
  // Stuck upright in its own heap
  shovel: () => [
    ['steel', slab(2.9, 0.35, 3.2), [0, 0, 0.4], [0.24, 0, 0]], ['wood', rod(0.32, 8), [0, -1.2, 5.6], [0.24, 0, 0]], ['red', new THREE.CylinderGeometry(0.34, 0.34, 2.1, 8).rotateZ(Math.PI / 2), [0, -2.2, 9.5], [0.24, 0, 0]],
  ],
  snowballs: () => [[-1.3, 0, 0.8], [1.3, 0.2, 0.8], [0.1, 1.8, 0.8], [0, 0.7, 2.3], [3.4, -1.6, 0.5]].map((at, order) => ['snow', ball(order === 4 ? 0.9 : 1.15), at]),
  sled: () => [
    ...[-1.1, 0, 1.1].map((x) => ['red', slab(0.85, 7, 0.3), [x, 0, 1.5]]), ...[-2, 2].map((y) => ['wood', slab(3.4, 0.6, 0.3), [0, y, 1.2]]),
    ...[-1.4, 1.4].flatMap((x) => [['steel', slab(0.25, 7.6, 0.3), [x, 0, 0.35]], ['steel', slab(0.25, 0.3, 1.9), [x, -3.9, 1.2], [0.35, 0, 0]], ...[-2, 2].map((y) => ['steel', slab(0.2, 0.25, 0.9), [x, y, 0.8]])]),
  ],
};

// worker: client that works the snow out
export function createSnowCover(view, { modules, lines, water, site, worker }) {
  const group = new THREE.Group();
  group.visible = false;
  view.scene.add(group);
  const material = snowMaterial();
  const paints = Object.fromEntries(Object.entries(TONES).map(([name, color]) => [name, new THREE.MeshStandardMaterial({ color, roughness: SNOW_ROUGHNESS, clippingPlanes: sectionPlanes })]));
  const patches = new Map(); // tops of a mesh by its id and turn
  const turned = new THREE.Matrix4();
  let wanted = null; // pieces under snow, or null
  let laid = new Set(); // pieces already under snow
  let timer = 0;
  let round = 0; // only the last laying asked for is shown
  let shown = false;

  function patchOf(geometry, matrix, key) {
    if (!patches.has(key)) {
      const { each, bounds } = trianglesOf(geometry, matrix);
      patches.set(key, rasterTops(each, bounds));
    }
    return patches.get(key);
  }

  function clear() {
    for (const mesh of [...group.children]) {
      group.remove(mesh);
      mesh.geometry.dispose();
    }
  }

  function sheet({ positions, lifts, index }) {
    if (index.length === 0) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aLift', new THREE.BufferAttribute(lifts, 1));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function stand({ type, x, y, z, turn, pick }) {
    const place = new THREE.Matrix4().makeRotationZ(turn).setPosition(x, y, z);
    for (const [paint, geometry, at, tilt = [0, 0, 0]] of THINGS[type](pick)) {
      const mesh = new THREE.Mesh(geometry, paints[paint]);
      mesh.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(...at).premultiply(place));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  // Bare strips along water, pipes and cables that lie on the ground
  function clearSpots() {
    const spots = new Map();
    const mark = (source, reach, most) => {
      if (!source || !source.visible) return;
      eachMesh(source, (mesh, matrix) => {
        const { each } = trianglesOf(mesh.geometry, matrix);
        each((ax, ay, az, bx, by, bz, cx, cy, cz) => {
          if (Math.min(az, bz, cz) > most) return;
          const steps = Math.max(1, Math.ceil(Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay)) / 1.2));
          for (let first = 0; first <= steps; first++) for (let second = 0; second <= steps - first; second++) {
            const [u, v] = [first / steps, second / steps];
            const [x, y] = [ax + (bx - ax) * u + (cx - ax) * v, ay + (by - ay) * u + (cy - ay) * v];
            spots.set(`${Math.floor(x / SNOW_STEP_MM)},${Math.floor(y / SNOW_STEP_MM)}`, [x, y, reach]);
          }
        });
      });
    };
    mark(water, LINE_CLEAR_MM * 0.5, 1.5);
    mark(lines, LINE_CLEAR_MM, LINE_TOP_MM);
    return [...spots.values()];
  }

  // Lays the snow; true when every piece's mesh was there
  async function lay(list) {
    const own = ++round;
    const placed = [];
    let whole = true;
    for (const instance of list) {
      const part = modules.partFor(instance);
      if (!part) {
        whole = false;
        continue;
      }
      const pose = instancePose(instance);
      turned.makeRotationZ((pose.turns * Math.PI) / 2);
      // The turned piece shifted by whole cells
      placed.push({ patch: patchOf(part.geometry, turned, `${part.geometry.uuid}:${pose.turns}`), x: Math.round(pose.x / CELL_MM), y: Math.round(pose.y / CELL_MM), z: pose.z, bare: BARE_PIECES[instance.fv] || 0 });
    }
    if (site && site.visible) eachMesh(site, (mesh, matrix) => {
      if (mesh.material.transparent) return;
      placed.push({ patch: patchOf(mesh.geometry, matrix, `${mesh.uuid}:${matrix.elements.map((value) => value.toFixed(2)).join()}`) });
    });
    let sheets = null;
    await worker.call({ radius: plinthEdgeMm(), placed, clear: clearSpots() }, (part) => { sheets = part; });
    if (own !== round || !wanted || !sheets) return true;
    clear();
    sheet(sheets.ground);
    sheet(sheets.roofs);
    sheets.props.forEach(stand);
    laid = new Set(list.map(placeKey));
    view.requestRender();
    return whole;
  }

  const placeKey = (instance) => [instance.id, instance.family, instance.x, instance.y, instance.z, instance.rot].join();
  function later(wait) {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!wanted) return;
      // New pieces stay bare until they are built
      const known = wanted.filter((instance) => laid.has(placeKey(instance)));
      const fresh = known.length < wanted.length && wait === CHANGE_MS;
      const asked = wanted;
      const whole = await lay(fresh ? known : wanted);
      if (asked !== wanted) return;
      if (fresh) later(SETTLE_MS);
      else if (!whole) later(RETRY_MS);
    }, wait);
  }

  return {
    group,
    warm: [{ material, kind: 'mesh' }],
    // Pieces to lay snow on, or null for none
    set(list) {
      if (!list) {
        clearTimeout(timer);
        wanted = null;
        round += 1;
        laid = new Set();
        clear();
      } else if (list !== wanted) {
        wanted = list;
        later(CHANGE_MS);
      }
      view.requestRender();
    },
    // Lines or water moved
    refresh() {
      if (wanted) later(CHANGE_MS);
    },
    setShown(on) {
      if (on === shown) return;
      shown = on;
      group.visible = on;
      view.requestRender();
    },
  };
}
