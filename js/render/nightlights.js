import * as THREE from '../../vendor/three/three.module.min.js';
import {
  POOL_RADIUS_MM, POOL_STRENGTH, WINDOW_GLOW, NIGHT_POINT_LIGHTS, POINT_LIGHT_STRENGTH, POINT_LIGHT_REACH_MM, POINT_CLUSTER_MM,
  STRING_BULB_GAP_MM, STRING_BULB_MM, LAMP_GLOW_STRENGTH, LAMP_DAY_GLOW,
  TRAIT_LAMP_SHARE, TRAIT_POINT_SHARE, BALCONY_POINT_SHARE,
} from '../config.js';
import { sectionPlanes } from './materials.js';

const POOL_TEXTURE_PX = 128; // light pool texture size
const POOL_LIFT_MM = 0.4; // pool sits this far above the surface
const POOL_COLOR = 0xffc27a; // warm pool tint
const BULB_COLOR = 0xffd9a0; // lit bulb colour
const BULB_OFF_COLOR = 0x6f6a62; // unlit bulb colour
const CORD_COLOR = 0x2d2b2a; // string light cord colour
const POINT_COLOR = 0xffb86b; // point light colour
const POINT_DUSK_SHARE = 0.35; // point light strength at dusk, share of night
const POINT_LIFT_MM = 4; // point light sits above its lamps
const BALCONY_LIFT_MM = { hang: 0, post: 3, down: -2 }; // balcony light source over its bulb, by fixture
const WALL_CLEAR_MM = 6; // wall lamp's light source this far out from the wall
const HALO_MM = 11; // soft glow round a balcony bulb
const STAR_HALO_MM = 22; // soft glow round the plaza tree's star
const POINT_DECAY = 2; // physical falloff
const FIXTURE_COLOR = 0x3b3a37; // lamp bracket and post steel
const PLATE_MM = [0.6, 2.2, 3]; // wall plate depth, width, height
const ARM_MM = 0.6; // bracket arm thickness
const POST_RADIUS_MM = 0.55; // roof lamp post radius
const FIXTURE_BULB_MM = 1.2; // Lamp function bulb radius
const BALCONY_BULB_MM = 0.8; // balcony light bulb radius
const BALCONY_POST_MM = 0.35; // balcony lamp post radius
const CORD_MM = 0.15; // hanging lamp cord radius
const SHADE_MM = [1.4, 0.4, 1.1]; // lamp shade radius low and high, height
const DOWN_PLATE_MM = [0.5, 1.4, 2]; // balcony wall plate depth, width, height
const DOWN_LIFT_MM = 1.2; // plate middle over the bulb
const FESTIVE_COLORS = { red: 0xb8302c, white: 0xf3efe6, green: 0x2f5d3a, gold: 0xc9a24a }; // festive lamp paints
const WREATH_MM = [1.5, 0.5]; // wreath ring and thickness
const BERRIES = [[0, -1], [0.87, 0.5], [-0.87, 0.5]]; // berries round the wreath, as shares of its ring
const BERRY_MM = 0.36; // berry radius
const LANTERN_MM = [0.95, 0.95]; // lantern half width and half height
const LANTERN_CAP_MM = 0.7; // lantern cap height
const LANTERN_RING_MM = 0.32; // ring the lantern hangs by
const CANE_MM = 0.36; // candy cane rod radius
const CANE_STRIPE_MM = 0.8; // stripe length
const ARM_LIFT_MM = 0; // cane arm over the wreath's middle

function poolTexture() {
  const size = POOL_TEXTURE_PX;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.35)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// Lamps clustered greedily, brightest first
function clusters(points, cap) {
  const left = points.slice();
  const found = [];
  while (left.length > 0 && found.length < cap) {
    let best = null;
    for (const point of left) {
      const near = left.filter((other) => point.distanceTo(other) <= POINT_CLUSTER_MM);
      if (!best || near.length > best.length) best = near;
    }
    const middle = new THREE.Vector3();
    for (const point of best) middle.add(point);
    middle.divideScalar(best.length);
    // Light comes from a real lamp, never from between two
    const centre = best.reduce((near, point) => (point.distanceTo(middle) < near.distanceTo(middle) ? point : near));
    found.push({ centre, share: centre.share });
    for (const point of best) left.splice(left.indexOf(point), 1);
  }
  // Spare lights go to more balcony lamps, farthest from the lit ones first
  const spare = points.filter((point) => point.balcony && !found.some(({ centre }) => centre === point));
  while (spare.length > 0 && found.length < cap) {
    const apart = (point) => Math.min(...found.map(({ centre }) => centre.distanceTo(point)));
    const next = spare.reduce((far, point) => (apart(point) > apart(far) ? point : far));
    found.push({ centre: next, share: next.share });
    spare.splice(spare.indexOf(next), 1);
  }
  return found;
}

// Light pools, string lights and a few real point lights, render only
export function createNightLights(view, light) {
  const group = new THREE.Group();
  view.scene.add(group);
  const poolMaterial = new THREE.MeshBasicMaterial({
    map: poolTexture(), color: POOL_COLOR, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, clippingPlanes: sectionPlanes,
  });
  const poolGeometry = new THREE.PlaneGeometry(POOL_RADIUS_MM * 2, POOL_RADIUS_MM * 2);
  const bulbGeometry = new THREE.IcosahedronGeometry(STRING_BULB_MM, 0);
  const bulbOn = new THREE.MeshStandardMaterial({ color: BULB_COLOR, emissive: BULB_COLOR, emissiveIntensity: 0, roughness: 0.6, clippingPlanes: sectionPlanes });
  // A trait's own lamps are set apart from lamp posts and string lights
  const traitPool = poolMaterial.clone();
  const traitBulb = bulbOn.clone();
  const haloMaterial = new THREE.SpriteMaterial({ map: poolMaterial.map, color: POOL_COLOR, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: sectionPlanes });
  const bulbOff = new THREE.MeshStandardMaterial({ color: BULB_OFF_COLOR, roughness: 0.6, clippingPlanes: sectionPlanes });
  const cordMaterial = new THREE.LineBasicMaterial({ color: CORD_COLOR, clippingPlanes: sectionPlanes });
  const fixtureMaterial = new THREE.MeshStandardMaterial({ color: FIXTURE_COLOR, roughness: 0.7, metalness: 0.2, clippingPlanes: sectionPlanes });
  const fixtureBulb = new THREE.SphereGeometry(FIXTURE_BULB_MM, 10, 8);
  const balconyBulb = new THREE.SphereGeometry(BALCONY_BULB_MM, 10, 8);
  const festiveMaterials = Object.fromEntries(Object.entries(FESTIVE_COLORS).map(([name, color]) => [name, new THREE.MeshStandardMaterial({ color, roughness: 0.7, clippingPlanes: sectionPlanes })]));
  const points = [];
  let parts = [];
  let time = 'day';
  let lampSpots = [];

  function clear() {
    for (const part of parts) {
      group.remove(part);
      if (part.geometry !== poolGeometry && part.geometry !== bulbGeometry && part.geometry !== fixtureBulb && part.geometry !== balconyBulb && !part.isSprite) part.geometry.dispose();
      if (part.dispose) part.dispose();
    }
    parts = [];
  }

  function add(part) {
    group.add(part);
    parts.push(part);
  }

  // A lantern round a warm light: red cap and foot, a gold ring on top
  function addLantern([x, y, z]) {
    const [half, high] = LANTERN_MM;
    const put = (geometry, material, at) => {
      const part = new THREE.Mesh(geometry, material);
      part.rotation.x = Math.PI / 2;
      part.position.set(x, y, at);
      add(part);
    };
    put(new THREE.CylinderGeometry(half * 0.8, half * 0.8, high * 2, 6), traitBulb, z);
    put(new THREE.CylinderGeometry(half * 0.35, half * 1.3, LANTERN_CAP_MM, 6), festiveMaterials.red, z + high + LANTERN_CAP_MM / 2);
    put(new THREE.CylinderGeometry(half * 1.1, half * 1.1, LANTERN_CAP_MM / 2, 6), festiveMaterials.red, z - high - LANTERN_CAP_MM / 4);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(LANTERN_RING_MM, 0.12, 5, 10), festiveMaterials.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z + high + LANTERN_CAP_MM + LANTERN_RING_MM * 0.7);
    add(ring);
  }

  // Red and white striped rod between two points
  function addCane(from, to) {
    const [start, end] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    const length = start.distanceTo(end);
    const stripes = Math.max(3, Math.round(length / CANE_STRIPE_MM));
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
    for (let stripe = 0; stripe < stripes; stripe++) {
      const part = new THREE.Mesh(new THREE.CylinderGeometry(CANE_MM, CANE_MM, length / stripes, 8), stripe % 2 ? festiveMaterials.white : festiveMaterials.red);
      part.quaternion.copy(turn);
      part.position.copy(start).lerp(end, (stripe + 0.5) / stripes);
      add(part);
    }
  }

  // A festive piece's light: a wreath on the wall with a cane arm and a lantern, or a lantern on a cane post
  function addFestiveLight(fixture) {
    addLantern(fixture.bulb);
    const [x, y, z] = fixture.bulb;
    if (fixture.kind === 'post') return addCane(fixture.base, [x, y, z - LANTERN_MM[1] - LANTERN_CAP_MM / 2]);
    const [dx, dy] = fixture.normal;
    const [wallX, wallY, wallZ] = fixture.wall;
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(WREATH_MM[0], WREATH_MM[1], 7, 16), festiveMaterials.green);
    wreath.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx, dy, 0));
    wreath.position.set(wallX + dx * WREATH_MM[1] * 0.5, wallY + dy * WREATH_MM[1] * 0.5, wallZ);
    add(wreath);
    for (const [side, up] of BERRIES) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(BERRY_MM, 6, 5), festiveMaterials.red);
      berry.position.set(wallX + dx * WREATH_MM[1] * 1.3 - dy * side * WREATH_MM[0], wallY + dy * WREATH_MM[1] * 1.3 + dx * side * WREATH_MM[0], wallZ + up * WREATH_MM[0]);
      add(berry);
    }
    addCane([wallX - dx * CANE_MM, wallY - dy * CANE_MM, wallZ + ARM_LIFT_MM], [x + dx * CANE_MM, y + dy * CANE_MM, wallZ + ARM_LIFT_MM]);
  }

  // Upright round part of a fixture
  function addRod(low, high, x, y, from, to) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(high, low, to - from, 10), fixtureMaterial);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(x, y, (from + to) / 2);
    add(rod);
  }

  // Light on a balcony's deck: centred under the bulb, cut at the deck's edges
  function addDeckPool({ at, radius, deck: [minX, minY, maxX, maxY] }) {
    const [x0, y0, x1, y1] = [Math.max(minX, at[0] - radius), Math.max(minY, at[1] - radius), Math.min(maxX, at[0] + radius), Math.min(maxY, at[1] + radius)];
    const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([x, y]) => [x, y, at[2] + POOL_LIFT_MM]), 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(corners.flatMap(() => [0, 0, 1]), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap(([x, y]) => [(x - at[0]) / (2 * radius) + 0.5, (y - at[1]) / (2 * radius) + 0.5]), 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const pool = new THREE.Mesh(geometry, traitPool);
    pool.renderOrder = 1;
    add(pool);
  }

  function addHalo([x, y, z], size = HALO_MM) {
    const halo = new THREE.Sprite(haloMaterial);
    halo.position.set(x, y, z);
    halo.scale.setScalar(size);
    halo.renderOrder = 2;
    add(halo);
  }

  // A balcony's light: a cord and shade under a beam, a shaded lamp on the wall, or a post on the railing
  function addBalconyLight(fixture) {
    const [x, y, z] = fixture.bulb;
    const bulb = new THREE.Mesh(balconyBulb, traitBulb);
    bulb.position.set(x, y, z);
    add(bulb);
    if (fixture.kind === 'post') return addRod(BALCONY_POST_MM, BALCONY_POST_MM, x, y, fixture.base[2] - POOL_LIFT_MM, z);
    addRod(SHADE_MM[0], SHADE_MM[1], x, y, z + BALCONY_BULB_MM / 2, z + BALCONY_BULB_MM / 2 + SHADE_MM[2]);
    if (fixture.kind === 'hang') return addRod(CORD_MM, CORD_MM, x, y, z + SHADE_MM[2], fixture.base[2] + POOL_LIFT_MM);
    const across = fixture.normal[0] !== 0;
    const [deep, wide, tall] = DOWN_PLATE_MM;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(across ? deep : wide, across ? wide : deep, tall), fixtureMaterial);
    plate.position.set(fixture.wall[0], fixture.wall[1], z + DOWN_LIFT_MM);
    add(plate);
    const reach = Math.hypot(x - fixture.wall[0], y - fixture.wall[1]);
    const stub = new THREE.Mesh(new THREE.BoxGeometry(across ? reach : ARM_MM, across ? ARM_MM : reach, ARM_MM), fixtureMaterial);
    stub.position.set((fixture.wall[0] + x) / 2, (fixture.wall[1] + y) / 2, z + DOWN_LIFT_MM);
    add(stub);
  }

  // A Lamp function's own light: wall plate, arm and bulb, or a short post on the roof
  function addFixture(fixture) {
    if (fixture.pool) return addBalconyLight(fixture);
    if (fixture.festive) return addFestiveLight(fixture);
    const bulb = new THREE.Mesh(fixtureBulb, traitBulb);
    bulb.position.set(...fixture.bulb);
    add(bulb);
    if (fixture.kind === 'post') {
      const height = fixture.bulb[2] - fixture.base[2];
      const post = new THREE.Mesh(new THREE.CylinderGeometry(POST_RADIUS_MM, POST_RADIUS_MM, height, 8), fixtureMaterial);
      post.rotation.x = Math.PI / 2;
      post.position.set(fixture.base[0], fixture.base[1], fixture.base[2] + height / 2);
      add(post);
      return;
    }
    const [dx, dy] = fixture.normal;
    const across = dx !== 0;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(across ? PLATE_MM[0] : PLATE_MM[1], across ? PLATE_MM[1] : PLATE_MM[0], PLATE_MM[2]), fixtureMaterial);
    plate.position.set(fixture.wall[0], fixture.wall[1], fixture.wall[2] + FIXTURE_BULB_MM);
    add(plate);
    const reach = Math.hypot(fixture.bulb[0] - fixture.wall[0], fixture.bulb[1] - fixture.wall[1]);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(across ? reach : ARM_MM, across ? ARM_MM : reach, ARM_MM), fixtureMaterial);
    arm.position.set((fixture.wall[0] + fixture.bulb[0]) / 2, (fixture.wall[1] + fixture.bulb[1]) / 2, fixture.wall[2] + FIXTURE_BULB_MM + ARM_MM / 2);
    add(arm);
  }

  // Real lights only off the light preset, made on first need
  function placePoints() {
    const strength = time === 'night' ? 1 : time === 'dusk' ? POINT_DUSK_SHARE : 0;
    if (light || (strength === 0 && points.length === 0)) return;
    while (points.length < NIGHT_POINT_LIGHTS) {
      const point = new THREE.PointLight(POINT_COLOR, 0, POINT_LIGHT_REACH_MM, POINT_DECAY);
      view.scene.add(point);
      points.push(point);
    }
    const centres = clusters(lampSpots, NIGHT_POINT_LIGHTS);
    points.forEach((point, index) => {
      const { centre = null, share = 0 } = centres[index] || {};
      point.intensity = centre && group.visible ? POINT_LIGHT_STRENGTH * strength * share : 0;
      if (centre) point.position.copy(centre);
    });
  }

  function applyTime() {
    poolMaterial.opacity = POOL_STRENGTH[time];
    traitPool.opacity = POOL_STRENGTH[time] * TRAIT_LAMP_SHARE;
    haloMaterial.opacity = traitPool.opacity;
    bulbOn.emissiveIntensity = Math.max(WINDOW_GLOW[time], LAMP_DAY_GLOW) * LAMP_GLOW_STRENGTH;
    traitBulb.emissiveIntensity = bulbOn.emissiveIntensity * TRAIT_LAMP_SHARE;
    placePoints();
    view.requestRender();
  }

  return {
    group,
    warm: [{ material: poolMaterial, kind: 'mesh' }, { material: traitPool, kind: 'mesh' }, { material: haloMaterial, kind: 'sprite' }, { material: bulbOn, kind: 'instanced' }, { material: traitBulb, kind: 'mesh' }, { material: bulbOff, kind: 'instanced' }, { material: cordMaterial, kind: 'lines' }, { material: fixtureMaterial, kind: 'mesh' }, ...Object.values(festiveMaterials).map((material) => ({ material, kind: 'mesh' }))],
    // plan from lightPlan in core/lights.js
    set(plan) {
      clear();
      lampSpots = [];
      if (plan) {
        for (const source of plan.sources) {
          if (source.fixture) addFixture(source.fixture);
          if (!source.lit || source.base === null) continue;
          // A fixture's pool falls under its bulb, a roof post's on the roof
          const fixture = source.fixture || null;
          const glow = fixture ? fixture.bulb : source.point;
          const balcony = !!(fixture && fixture.pool);
          const spot = new THREE.Vector3(...glow).setZ(glow[2] + (balcony ? BALCONY_LIFT_MM[fixture.kind] : POINT_LIFT_MM));
          // A wall lamp lights the deck before it, not the wall beside it
          if (balcony && fixture.normal) spot.set(fixture.wall[0] + fixture.normal[0] * WALL_CLEAR_MM, fixture.wall[1] + fixture.normal[1] * WALL_CLEAR_MM, spot.z);
          spot.balcony = balcony;
          spot.share = !fixture ? 1 : balcony ? BALCONY_POINT_SHARE[fixture.kind] : TRAIT_POINT_SHARE;
          lampSpots.push(spot);
          if (balcony) {
            addDeckPool(fixture.pool);
            addHalo(glow);
            continue;
          }
          // The plaza tree's star glows softly
          if (source.halo) addHalo([glow[0], glow[1], glow[2] - source.halo], STAR_HALO_MM);
          const pool = new THREE.Mesh(poolGeometry, fixture ? traitPool : poolMaterial);
          pool.position.set(glow[0], glow[1], (fixture && fixture.kind === 'post' ? fixture.base[2] : source.base) + POOL_LIFT_MM);
          pool.renderOrder = 1;
          add(pool);
        }
        const lit = [];
        const dark = [];
        const cord = [];
        for (const run of plan.strings) {
          const along = run.points;
          for (let index = 1; index < along.length; index++) cord.push(...along[index - 1], ...along[index]);
          let walked = 0;
          let next = STRING_BULB_GAP_MM / 2;
          for (let index = 2; index < along.length - 1; index++) {
            const from = new THREE.Vector3(...along[index - 1]);
            const to = new THREE.Vector3(...along[index]);
            const piece = from.distanceTo(to);
            while (next <= walked + piece) {
              (run.lit ? lit : dark).push(from.clone().lerp(to, (next - walked) / piece));
              next += STRING_BULB_GAP_MM;
            }
            walked += piece;
          }
        }
        if (cord.length > 0) {
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
          add(new THREE.LineSegments(geometry, cordMaterial));
        }
        for (const [spots, material] of [[lit, bulbOn], [dark, bulbOff]]) {
          if (spots.length === 0) continue;
          const mesh = new THREE.InstancedMesh(bulbGeometry, material, spots.length);
          const matrix = new THREE.Matrix4();
          spots.forEach((spot, index) => mesh.setMatrixAt(index, matrix.makeTranslation(spot.x, spot.y, spot.z)));
          add(mesh);
        }
      }
      applyTime();
    },
    setTime(next) {
      time = next;
      applyTime();
    },
    setShown(on) {
      group.visible = on;
      placePoints();
      view.requestRender();
    },
  };
}
