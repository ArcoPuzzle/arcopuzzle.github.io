import { CELL_MM } from '../config.js';

// Lying snow: a soft layer over the top of everything, worked out on a grid from the drawn shapes (drawn only)
export const SNOW_STEP_MM = 1.25; // grid spacing, a whole share of a cell
const PER_CELL = CELL_MM / SNOW_STEP_MM; // grid steps in a cell
const STEP_JOIN_MM = 2.3; // steeper than this between two spots is an edge
const LEAST_SPOTS = 24; // smaller tops hold no snow
const BASE_LOW_MM = 3; // a shape starting under this stands on the ground
const SLAB_TOP_MM = 4; // lower slabs lie under the ground's own snow
const FLAT_MM = 0.5; // higher than this is a slab
export const SNOW_FREE = { tops: 1, all: 2 }; // a piece's tops stay bare, or all of it
const EDGE_MM = 4.5; // snow rounds off over this far to an edge
const EDGE_SHARE = 0.42; // depth left right at an edge
const DEPTH_MM = { ground: 2, roof: 2.3 }; // usual depth
const SWELL_MM = [42, 15, 5]; // sizes of the ground's swells, dips and ripples
const SWELL_SHARE = [0.95, 0.6, 0.16]; // how much each changes the depth
const HEAP_MM = { ground: 5.5, roof: 1.4 }; // the odd heap's height
const HEAP_SIZE_MM = 33; // spacing of heaps
const DRIFT_MM = { ground: 4.6, roof: 2 }; // snow banked against a wall
const DRIFT_REACH_MM = 5.5; // how far a bank runs out
const LOW_TOP_MM = 9; // decks and ledges lower than this keep a thin layer
const LOW_SHARE = 0.4; // its share of the usual depth
const FULL_SPOTS = 160; // a smaller top holds less
const SHELTER_SHARE = 0.4; // depth under a bridge or overhang
const LEAST_MM = 0.25; // thinnest snow
const LIP_OUT_MM = 0.7; // snow reaches this far past an edge
const LIP_DROP_MM = 0.55; // and sags this much there
const HANG_MM = [0.7, 3]; // shortest and longest snow hanging off an edge
const RIM_OUT_MM = 1.1; // snow past the plinth's rim
const RIM_HANG_MM = [1.4, 6]; // and down its side
const REACH_STEPS = 12; // edges and walls are felt this many steps away
const NONE = -1e6; // no surface here

const fract = (value) => value - Math.floor(value);
export const snowHash = (x, y, salt = 0) => fract(Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453);
const smooth = (share) => share * share * (3 - 2 * share);
export function snowNoise(x, y, salt = 0) {
  const [cellX, cellY] = [Math.floor(x), Math.floor(y)];
  const [partX, partY] = [smooth(x - cellX), smooth(y - cellY)];
  const low = snowHash(cellX, cellY, salt) * (1 - partX) + snowHash(cellX + 1, cellY, salt) * partX;
  const high = snowHash(cellX, cellY + 1, salt) * (1 - partX) + snowHash(cellX + 1, cellY + 1, salt) * partX;
  return low * (1 - partY) + high * partY;
}

// Highest and lowest surface over a grid patch; triangles(emit) calls emit(ax, ay, az, bx, by, bz, cx, cy, cz, bare)
export function rasterTops(triangles, bounds) {
  const x0 = Math.floor(bounds[0] / SNOW_STEP_MM) - 1;
  const y0 = Math.floor(bounds[1] / SNOW_STEP_MM) - 1;
  const width = Math.ceil(bounds[2] / SNOW_STEP_MM) + 1 - x0;
  const depth = Math.ceil(bounds[3] / SNOW_STEP_MM) + 1 - y0;
  const top = new Float32Array(width * depth).fill(NONE);
  const low = new Float32Array(width * depth).fill(-NONE);
  const bare = new Uint8Array(width * depth);
  triangles((ax, ay, az, bx, by, bz, cx, cy, cz, keep) => {
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-6) return;
    const fromX = Math.max(0, Math.ceil(Math.min(ax, bx, cx) / SNOW_STEP_MM - 0.5) - x0);
    const toX = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) / SNOW_STEP_MM - 0.5) - x0);
    const fromY = Math.max(0, Math.ceil(Math.min(ay, by, cy) / SNOW_STEP_MM - 0.5) - y0);
    const toY = Math.min(depth - 1, Math.floor(Math.max(ay, by, cy) / SNOW_STEP_MM - 0.5) - y0);
    for (let row = fromY; row <= toY; row++) {
      const y = (row + y0 + 0.5) * SNOW_STEP_MM;
      for (let column = fromX; column <= toX; column++) {
        const x = (column + x0 + 0.5) * SNOW_STEP_MM;
        const second = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area;
        const third = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area;
        if (second < -1e-4 || third < -1e-4 || second + third > 1.0001) continue;
        const z = az + (bz - az) * second + (cz - az) * third;
        const at = row * width + column;
        if (z > top[at]) {
          top[at] = z;
          bare[at] = keep ? 1 : 0;
        }
        if (z < low[at]) low[at] = z;
      }
    }
  });
  return { x0, y0, width, depth, top, low, bare };
}

// Everything on the plinth laid together; patches: [{patch, x, y, z, bare}] in whole cells and mm; clear: [x, y, reach] spots kept free
export function snowScene(radius, patches, clear = []) {
  const half = Math.ceil((radius + 4) / SNOW_STEP_MM);
  const size = half * 2;
  const top = new Float32Array(size * size).fill(NONE);
  const low = new Float32Array(size * size).fill(-NONE);
  const bare = new Uint8Array(size * size);
  for (const { patch, x = 0, y = 0, z = 0, bare: kept = 0 } of patches) {
    const [shiftX, shiftY] = [x * PER_CELL + patch.x0 + half, y * PER_CELL + patch.y0 + half];
    for (let row = 0; row < patch.depth; row++) {
      if (row + shiftY < 0 || row + shiftY >= size) continue;
      for (let column = 0; column < patch.width; column++) {
        if (column + shiftX < 0 || column + shiftX >= size) continue;
        const from = row * patch.width + column;
        if (patch.top[from] === NONE) continue;
        const at = (row + shiftY) * size + column + shiftX;
        if (patch.top[from] + z > top[at]) {
          top[at] = patch.top[from] + z;
          bare[at] = kept || patch.bare[from];
        }
        low[at] = Math.min(low[at], patch.low[from] + z);
      }
    }
  }
  const free = new Uint8Array(size * size);
  for (const [x, y, reach] of clear) {
    const steps = Math.ceil(reach / SNOW_STEP_MM);
    const [midX, midY] = [Math.floor(x / SNOW_STEP_MM) + half, Math.floor(y / SNOW_STEP_MM) + half];
    for (let row = Math.max(0, midY - steps); row <= Math.min(size - 1, midY + steps); row++) for (let column = Math.max(0, midX - steps); column <= Math.min(size - 1, midX + steps); column++) free[row * size + column] = 1;
  }
  return { radius, half, size, top, low, bare, free };
}

const placeOf = (scene, index) => (index - scene.half + 0.5) * SNOW_STEP_MM;

// Ground free of anything: spots snow lies on straight from the plinth
function groundOf(scene) {
  const { size, radius, top, low, free, bare } = scene;
  const height = new Float32Array(size * size).fill(NONE);
  for (let row = 0; row < size; row++) for (let column = 0; column < size; column++) {
    const at = row * size + column;
    if (free[at] || Math.hypot(placeOf(scene, column), placeOf(scene, row)) > radius - SNOW_STEP_MM * 0.3) continue;
    if (low[at] < BASE_LOW_MM && (top[at] > SLAB_TOP_MM || bare[at] === SNOW_FREE.all)) continue;
    height[at] = low[at] < BASE_LOW_MM ? Math.max(0, top[at]) : 0;
  }
  return height;
}

// Tops of pieces that hold snow
function roofsOf(scene) {
  const { size, top, low, bare } = scene;
  const height = new Float32Array(size * size).fill(NONE);
  for (let at = 0; at < size * size; at++) if (!bare[at] && (top[at] > SLAB_TOP_MM || (top[at] > NONE && low[at] >= BASE_LOW_MM))) height[at] = top[at];
  return height;
}

// Areas that join without a step, small ones left out; 0 is none
function areasOf(height, size) {
  const area = new Int32Array(size * size);
  const solid = new Uint8Array(size * size);
  const around = [0, 1, -1, size, -size, size + 1, size - 1, 1 - size, -size - 1];
  const stack = [];
  const sizes = [0];
  let count = 0;
  for (let start = 0; start < area.length; start++) {
    if (height[start] === NONE || area[start] !== 0) continue;
    count += 1;
    const own = [start];
    area[start] = count;
    stack.push(start);
    while (stack.length > 0) {
      const at = stack.pop();
      for (const next of [at - 1, at + 1, at - size, at + size]) {
        if (next < 0 || next >= area.length || area[next] !== 0 || height[next] === NONE || Math.abs(height[next] - height[at]) > STEP_JOIN_MM) continue;
        area[next] = count;
        own.push(next);
        stack.push(next);
      }
    }
    sizes.push(own.length);
    // Rails, cords and wires are too thin to hold any
    for (const at of own) if (around.every((step) => area[at + step] === count)) for (const step of around) solid[at + step] = 1;
    for (const at of own) if (own.length < LEAST_SPOTS || !solid[at]) area[at] = -1;
  }
  return { area, sizes };
}

// Steps from each spot to the nearest marked one, inside its own area
function spread(near, area, size) {
  const relax = (at, next, cost) => {
    if (area[next] === area[at] && near[next] + cost < near[at]) near[at] = near[next] + cost;
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let at = size + 1; at < near.length - size - 1; at++) if (area[at] > 0) {
      relax(at, at - 1, 1);
      relax(at, at - size, 1);
      relax(at, at - size - 1, 1.41);
      relax(at, at - size + 1, 1.41);
    }
    for (let at = near.length - size - 2; at > size; at--) if (area[at] > 0) {
      relax(at, at + 1, 1);
      relax(at, at + size, 1);
      relax(at, at + size + 1, 1.41);
      relax(at, at + size - 1, 1.41);
    }
  }
  return near;
}

// Mesh of one layer: {positions, index}, with lifts: height over the bare surface at each point
function layerMesh(scene, height, kind, mounds) {
  const { size, top, low, free, radius } = scene;
  const ground = kind === 'ground';
  const { area, sizes } = areasOf(height, size);
  const drop = new Float32Array(size * size).fill(REACH_STEPS);
  const wall = new Float32Array(size * size).fill(REACH_STEPS);
  // What lies past an edge of an area: a wall going up, or a drop
  const isWall = (at, next) => !free[next] && (ground ? top[next] > height[at] + STEP_JOIN_MM * 0.5 && low[next] < BASE_LOW_MM : top[next] > height[at] + STEP_JOIN_MM * 0.5);
  for (let at = size; at < size * size - size; at++) {
    if (area[at] <= 0) continue;
    for (const next of [at - 1, at + 1, at - size, at + size]) {
      if (area[next] === area[at]) continue;
      if (isWall(at, next)) wall[at] = 0.5;
      else drop[at] = 0.5;
    }
  }
  spread(drop, area, size);
  spread(wall, area, size);
  // Softened surface, never under the real one
  let soft = height.slice();
  for (let pass = 0; pass < 3; pass++) {
    const next = soft.slice();
    for (let at = size; at < size * size - size; at++) {
      if (area[at] <= 0) continue;
      let sum = soft[at] * 2;
      let weight = 2;
      for (const other of [at - 1, at + 1, at - size, at + size]) if (area[other] === area[at]) {
        sum += soft[other];
        weight += 1;
      }
      next[at] = Math.max(height[at], sum / weight);
    }
    soft = next;
  }
  const lift = new Float32Array(size * size);
  const salt = ground ? 1 : 2;
  for (let at = 0; at < size * size; at++) {
    if (area[at] <= 0) continue;
    const [x, y] = [placeOf(scene, at % size), placeOf(scene, Math.floor(at / size))];
    const level = ground ? 0 : Math.round(height[at] / 40);
    const swell = SWELL_MM.reduce((sum, wide, order) => sum + (snowNoise(x / wide, y / wide, salt + order * 5 + level) - 0.5) * SWELL_SHARE[order], 0);
    const heap = Math.max(0, snowNoise(x / HEAP_SIZE_MM, y / HEAP_SIZE_MM, salt + 31) - 0.55) / 0.45;
    // Banks are uneven: deep on one side of a wall, thin on another
    const bank = smooth(Math.min(1, Math.max(0, snowNoise(x / 30, y / 30, salt + 47) * 1.5 - 0.3)));
    let depth = DEPTH_MM[kind] * Math.max(0.25, 1 + swell * 1.35) + HEAP_MM[kind] * heap * heap;
    depth += DRIFT_MM[kind] * bank * Math.exp((-wall[at] * SNOW_STEP_MM) / DRIFT_REACH_MM) * (wall[at] < REACH_STEPS ? 1 : 0);
    if (ground && [0, 3, -3, 3 * size, -3 * size].every((step) => low[at + step] >= BASE_LOW_MM && top[at + step] > BASE_LOW_MM)) depth *= SHELTER_SHARE;
    else if (ground && height[at] > FLAT_MM) depth *= LOW_SHARE;
    if (!ground) depth *= (height[at] < LOW_TOP_MM ? LOW_SHARE : 1) * (0.4 + 0.6 * Math.min(1, sizes[area[at]] / FULL_SPOTS));
    const inward = Math.min(1, (drop[at] * SNOW_STEP_MM) / EDGE_MM);
    depth *= EDGE_SHARE + (1 - EDGE_SHARE) * Math.sqrt(1 - (1 - inward) ** 2);
    if (ground) for (const mound of mounds) {
      const off = ((x - mound.x) ** 2 + (y - mound.y) ** 2) / mound.wide ** 2;
      if (off < 6) depth += mound.tall * Math.exp(-off);
    }
    lift[at] = Math.max(LEAST_MM, depth) + soft[at] - height[at];
  }

  const positions = [];
  const lifts = [];
  const index = [];
  const lips = new Map(); // point number to its edge
  const known = new Map();
  // A point of an area's sheet: on the area, one step into a wall, or one step out over an edge
  function pointOf(own, at) {
    const key = own * size * size + at;
    if (known.has(key)) return known.get(key);
    let [x, y] = [placeOf(scene, at % size), placeOf(scene, Math.floor(at / size))];
    let z;
    let over;
    let lip = null;
    if (area[at] === own) {
      z = height[at] + lift[at];
      over = lift[at];
    } else {
      let [sum, count, outX, outY, base, up, melt] = [0, 0, 0, 0, 0, false, false];
      for (const [stepX, stepY] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const near = at + stepX + stepY * size;
        if (area[near] !== own) continue;
        sum += height[near] + lift[near];
        base += height[near];
        outX -= stepX;
        outY -= stepY;
        count += 1;
        if (isWall(near, at)) up = true;
      }
      melt = free[at] === 1;
      if (count === 0) return -1;
      z = sum / count;
      over = z - base / count;
      if (!up) {
        const long = Math.hypot(outX, outY) || 1;
        const rough = snowNoise(x / 7, y / 7, 61) * 0.7 + snowNoise(x / 2.6, y / 2.6, 67) * 0.3;
        const rim = ground && !melt && Math.hypot(x, y) > radius - SNOW_STEP_MM * 2;
        if (rim) {
          const reach = (radius + RIM_OUT_MM * (0.5 + rough)) / Math.hypot(x, y);
          [x, y] = [x * reach, y * reach];
        } else {
          // The true edge is up to a step away: come back most of it
          const back = LIP_OUT_MM * (0.6 + rough * 0.8) - SNOW_STEP_MM * 0.5;
          x += (outX / long) * (melt ? -SNOW_STEP_MM * 0.5 : back);
          y += (outY / long) * (melt ? -SNOW_STEP_MM * 0.5 : back);
        }
        z = melt ? base / count + 0.02 : base / count + Math.max(0.1, over - LIP_DROP_MM);
        const [short, longest] = rim ? RIM_HANG_MM : HANG_MM;
        if (!melt) lip = { z: base / count - short - (longest - short) * rough ** 3, x: -outX / long, y: -outY / long, rim };
      }
    }
    const number = positions.length / 3;
    positions.push(x, y, z);
    lifts.push(Math.max(0, over));
    known.set(key, number);
    if (lip) lips.set(number, lip);
    return number;
  }
  const edges = new Map();
  const EDGE_KEY = 2 ** 26; // more points than any sheet has
  // Only edges between two hanging points matter
  const addEdge = (from, to) => {
    if (!lips.has(from) || !lips.has(to)) return;
    const back = to * EDGE_KEY + from;
    if (edges.has(back)) edges.delete(back);
    else edges.set(from * EDGE_KEY + to, [from, to]);
  };
  for (let row = 1; row < size - 2; row++) for (let column = 1; column < size - 2; column++) {
    const at = row * size + column;
    const corners = [at, at + 1, at + size + 1, at + size];
    let last = 0;
    for (const corner of corners) {
      const own = area[corner];
      if (own <= 0 || own === last) continue;
      // Each area at this square draws its own sheet once
      if (corners.slice(0, corners.indexOf(corner)).some((other) => area[other] === own)) continue;
      last = own;
      const points = corners.map((other) => pointOf(own, other));
      if (points.includes(-1)) {
        const three = points.filter((point) => point >= 0);
        if (three.length === 3) {
          index.push(...three);
          three.forEach((point, order) => addEdge(point, three[(order + 1) % 3]));
        }
        continue;
      }
      index.push(points[0], points[1], points[2], points[0], points[2], points[3]);
      points.forEach((point, order) => addEdge(point, points[(order + 1) % 4]));
    }
  }
  // The outline eased, so it never shows the grid
  const beside = new Map();
  for (const [from, to] of edges.values()) {
    beside.set(from, [...(beside.get(from) || []), to]);
    beside.set(to, [...(beside.get(to) || []), from]);
  }
  for (let pass = 0; pass < 2; pass++) {
    const moved = [];
    for (const [point, others] of beside) if (others.length === 2) for (const axis of [0, 1, 2]) moved.push([point * 3 + axis, positions[point * 3 + axis] * 0.5 + (positions[others[0] * 3 + axis] + positions[others[1] * 3 + axis]) * 0.25]);
    for (const [at, value] of moved) positions[at] = value;
  }
  // Snow hanging over each edge, tucked back to the wall
  const hung = new Map();
  const hang = (point) => {
    if (hung.has(point)) return hung.get(point);
    const lip = lips.get(point);
    const [x, y, z] = positions.slice(point * 3, point * 3 + 3);
    const belly = positions.length / 3;
    const tuck = lip.rim ? 0.9 : 0.75;
    positions.push(x + lip.x * 0.05, y + lip.y * 0.05, Math.min(z - 0.2, z * 0.45 + lip.z * 0.55), x + lip.x * tuck, y + lip.y * tuck, lip.z);
    lifts.push(0, 0);
    hung.set(point, belly);
    return belly;
  };
  for (const [from, to] of edges.values()) {
    const [first, second] = [hang(from), hang(to)];
    index.push(from, first, to, to, first, second, first, first + 1, second, second, first + 1, second + 1);
  }
  return { positions: Float32Array.from(positions), lifts: Float32Array.from(lifts), index: Uint32Array.from(index), lift, drop, wall, area };
}

const PROP_CELL_MM = CELL_MM; // one thing a cell at most
const PROP_KEEP_STEPS = 7; // things stand this many steps from an edge or a wall
const PROP_ODDS = [['snowman', 0.09], ['shovel', 0.09], ['snowballs', 0.06], ['sled', 0.04]]; // chance on each free cell
const PROP_MOST = { snowman: 3, shovel: 3, snowballs: 2, sled: 1 }; // most of each on the plinth
const PROP_MOUND = { snowman: [1.2, 5], shovel: [4.4, 5], snowballs: [0.8, 5], sled: [0.4, 6] }; // height and width of the snow round each

// Things left out in the snow, the same for the same layout of free ground
export function snowProps(scene) {
  const { size, half } = scene;
  const height = groundOf(scene);
  const spots = [];
  const cells = Math.floor((half * SNOW_STEP_MM) / PROP_CELL_MM);
  for (let row = -cells; row < cells; row++) for (let column = -cells; column < cells; column++) {
    const x = (column + 0.32 + snowHash(column, row, 3) * 0.36) * PROP_CELL_MM;
    const y = (row + 0.32 + snowHash(column, row, 5) * 0.36) * PROP_CELL_MM;
    const [midX, midY] = [Math.floor(x / SNOW_STEP_MM) + half, Math.floor(y / SNOW_STEP_MM) + half];
    let open = midX > PROP_KEEP_STEPS && midY > PROP_KEEP_STEPS && midX < size - PROP_KEEP_STEPS && midY < size - PROP_KEEP_STEPS;
    for (let stepY = -PROP_KEEP_STEPS; open && stepY <= PROP_KEEP_STEPS; stepY++) for (let stepX = -PROP_KEEP_STEPS; open && stepX <= PROP_KEEP_STEPS; stepX++) {
      const at = (midY + stepY) * size + midX + stepX;
      open = height[at] !== NONE && scene.top[at] < BASE_LOW_MM;
    }
    if (open) spots.push({ x, y, roll: snowHash(column, row, 11), turn: snowHash(column, row, 13), pick: snowHash(column, row, 17) });
  }
  const left = { ...PROP_MOST };
  const props = [];
  const add = (type, { x, y, turn, pick }) => {
    left[type] -= 1;
    const [tall, wide] = PROP_MOUND[type];
    props.push({ type, x, y, turn: turn * Math.PI * 2, pick, tall, wide });
  };
  for (const spot of [...spots].sort((first, second) => first.pick - second.pick)) {
    let from = 0;
    for (const [type, odds] of PROP_ODDS) {
      if (spot.roll >= from && spot.roll < from + odds && left[type] > 0) add(type, spot);
      from += odds;
    }
  }
  // One snowman wherever there is room for him
  if (spots.length > 0 && !props.some((prop) => prop.type === 'snowman')) {
    const spot = spots.reduce((best, other) => (other.pick < best.pick ? other : best));
    const taken = props.findIndex((prop) => prop.x === spot.x && prop.y === spot.y);
    if (taken >= 0) props.splice(taken, 1);
    add('snowman', spot);
  }
  return props;
}

// All the snow of a scene: a sheet for the ground, one for the tops, and the things standing in it with their heights
export function snowSheets(scene) {
  const props = snowProps(scene);
  const ground = layerMesh(scene, groundOf(scene), 'ground', props);
  const roofs = layerMesh(scene, roofsOf(scene), 'roof', []);
  const depthAt = (x, y) => {
    const at = (Math.floor(y / SNOW_STEP_MM) + scene.half) * scene.size + Math.floor(x / SNOW_STEP_MM) + scene.half;
    return ground.lift[at] || 0;
  };
  return { ground, roofs, props: props.map((prop) => ({ ...prop, z: depthAt(prop.x, prop.y) })) };
}
