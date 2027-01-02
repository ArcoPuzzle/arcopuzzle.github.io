import { CELL_MM, STORY_MM, CAMERA_AZIMUTH_DEG } from '../config.js';
import { SIDES, instanceCells, instancePose, poseApply, poseUndo } from './grid.js';
import { AMENITY_IDS } from './catalog.js';
import { groupAt } from './kit.js';
import { buildRecipe } from './recipes.js';
import { wholeLook, coverBoxes, isCovered } from './joinedlook.js';
import { variantMounts } from './mounts.js';
import { meshKey } from './amenityfit.js';

// A festive piece's Porch lamp: a wreath on its real wall with a lantern, or a lantern post on its real roof
const HEIGHTS_MM = [17, 16, 18, 15, 19, 14, 20, 13, 12, 11, 10, 9]; // wreath middle over the story's floor, best first
const SLIDE_MM = 1.5; // step along the wall between tries
const EDGE_KEEP_MM = 3; // wreath middle this far from the cell's corner
const OUT_MM = 2; // start feeling this far outside the cell
const DEEPEST_MM = 9; // farthest set back wall a lamp sits on
const STEP_MM = 0.2; // step while feeling for a wall or roof
const WREATH_MM = 1.6; // wreath radius that must rest on the wall
const SLACK_MM = 0.7; // most gap behind the wreath's rim
const THICK_MM = 1; // wall this deep behind the wreath, so no thin ornament holds it
const REACH_MM = 3.4; // lantern this far off the wall
const HANG_MM = 2.6; // lantern middle under the wreath's middle
const LANTERN_MM = [1.3, 1.9]; // half width and half height kept clear round the lantern
const PORT_KEEP_MM = 5; // wreath this far from a port
const POST_MM = 6; // lantern height over the roof
const ROOF_STEP_MM = 1.5; // grid of post spots tried over a cell
const ROOF_EDGE_MM = 2; // post kept this far in from the cell edge
const SKY_MM = 2.4; // open air kept round a post and its lantern
const POST_SINK_MM = 0.5; // post foot this far into the roof
const HIGH_GAIN = 0.4; // a higher roof counts this much a mm
const DEPTH_COST = 0.6; // a set back wall counts this much a mm
const RIM_MM = 0.5; // roof felt this far round a post's foot
const SLIDE_COST = 0.3; // so does a step from the wall's middle
const BARE = /glass|glow|water|dark|pane|soot|ember|flame|leafGreen|festiveGreen|lit|bis/; // groups that hold no lamp: windows, doors, fire, greenery
const FACING = [Math.sin((CAMERA_AZIMUTH_DEG * Math.PI) / 180), -Math.cos((CAMERA_AZIMUTH_DEG * Math.PI) / 180)]; // ground direction toward the home camera

const shapes = new Map(); // solid test and ports by piece look

// The piece as drawn, in its own frame
function shapeOf(instance) {
  const key = meshKey(instance);
  if (!shapes.has(key)) {
    const amenity = AMENITY_IDS.includes(instance.family);
    const ports = variantMounts(instance);
    const { ops } = buildRecipe(amenity ? wholeLook(instance) : instance, undefined, { dress: true, forms: true, ports, display: amenity });
    const covers = amenity ? coverBoxes(instance) : [];
    shapes.set(key, { at: (point) => (isCovered(covers, point) ? null : groupAt(ops, point)), ports, spots: new Map() });
  }
  return shapes.get(key);
}

// Best spot on one cell's wall in the piece's frame, or null; middle: wall middle at the cell edge, out: way out
function wallSpot(shape, middle, out, floor) {
  const along = [-out[1], out[0]];
  let best = null;
  for (const [rank, tall] of HEIGHTS_MM.entries()) {
    for (let slide = 0; slide <= CELL_MM / 2 - EDGE_KEEP_MM; slide += SLIDE_MM) for (const off of slide ? [slide, -slide] : [0]) {
      const least = rank / 2 + slide * SLIDE_COST;
      if (best && least >= best.cost) continue;
      const point = (depth, side = 0, up = 0) => [middle[0] - out[0] * depth + along[0] * (off + side), middle[1] - out[1] * depth + along[1] * (off + side), floor + tall + up];
      const first = (side, up, from, to) => {
        for (let depth = from; depth <= to; depth += STEP_MM) if (shape.at(point(depth, side, up))) return depth;
        return null;
      };
      const depth = first(0, 0, -OUT_MM, DEEPEST_MM);
      if (depth === null || depth <= -OUT_MM) continue;
      const group = shape.at(point(depth));
      if (BARE.test(group) || !shape.at(point(depth + THICK_MM)) || BARE.test(shape.at(point(depth + THICK_MM)))) continue;
      const cost = least + Math.max(0, depth) * DEPTH_COST;
      if (best && cost >= best.cost) continue;
      const rests = [[WREATH_MM, 0], [-WREATH_MM, 0], [0, WREATH_MM], [0, -WREATH_MM]].every(([side, up]) => {
        const rim = first(side, up, depth - SLACK_MM, depth + SLACK_MM);
        return rim !== null && rim > depth - SLACK_MM && !BARE.test(shape.at(point(rim, side, up)));
      });
      if (!rests) continue;
      const [half, high] = LANTERN_MM;
      const free = [REACH_MM - half, REACH_MM, REACH_MM + half].every((far) => [-half, 0, half].every((side) => [0, -HANG_MM + high, -HANG_MM, -HANG_MM - high].every((up) => !shape.at(point(depth - far, side, up)))));
      const wall = point(depth);
      if (!free || shape.ports.some((port) => Math.hypot(...port.position.map((value, axis) => value - wall[axis])) < PORT_KEEP_MM)) continue;
      best = { cost, wall };
    }
  }
  return best && best.wall;
}

// The best open roof spot for a post, in the piece's frame: high, near a cell's middle, with only sky round the lantern
function roofSpot(shape, middles, top) {
  const height = (x, y) => {
    for (let z = top + STORY_MM / 2; z > 0; z -= STEP_MM * 2) if (shape.at([x, y, z])) return z;
    return null;
  };
  const round = [0, 1, 2, 3, 4, 5, 6, 7].map((turn) => [Math.cos((turn * Math.PI) / 4), Math.sin((turn * Math.PI) / 4)]);
  const reach = CELL_MM / 2 - ROOF_EDGE_MM;
  let best = null;
  for (const [x, y] of middles) for (let dx = -reach; dx <= reach; dx += ROOF_STEP_MM) for (let dy = -reach; dy <= reach; dy += ROOF_STEP_MM) {
    const spot = [x + dx, y + dy];
    const at = height(...spot);
    if (at === null || BARE.test(shape.at([...spot, at]))) continue;
    const score = at * HIGH_GAIN - Math.hypot(dx, dy);
    if (best && score <= best.score) continue;
    if (!round.every(([stepX, stepY]) => shape.at([spot[0] + stepX * RIM_MM, spot[1] + stepY * RIM_MM, at - SLACK_MM * 2]))) continue;
    // Nothing beside the lantern or over it
    let open = true;
    for (let z = at + POST_MM / 2; open && z < top + STORY_MM / 2; z += ROOF_STEP_MM) open = round.every(([stepX, stepY]) => !shape.at([spot[0] + stepX * SKY_MM, spot[1] + stepY * SKY_MM, z]));
    if (open) best = { score, spot: [...spot, at - POST_SINK_MM] };
  }
  return best && best.spot;
}

// Fixture in world mm: the open wall that faces the home camera most, else the roof; null when neither holds one
export function festiveFixture(instance, taken = new Set()) {
  const shape = shapeOf(instance);
  const pose = instancePose(instance);
  const local = (x, y) => poseUndo(pose, x, y);
  const cells = instanceCells(instance);
  const own = new Set(cells.map(([x, y]) => `${x},${y}`));
  const faces = [];
  for (const [x, y] of cells) for (const [dx, dy] of SIDES) for (let story = instance.h - 1; story >= 0; story--) {
    if (own.has(`${x + dx},${y + dy}`) || taken.has(`${x + dx},${y + dy},${instance.z + story}`)) continue;
    faces.push({ x, y, dx, dy, story, score: dx * FACING[0] + dy * FACING[1] + ((x + 0.5) * FACING[0] + (y + 0.5) * FACING[1]) * 1e-3 - story * 1e-4 });
  }
  faces.sort((first, second) => second.score - first.score);
  for (const { x, y, dx, dy, story } of faces) {
    const middle = local((x + 0.5 + dx / 2) * CELL_MM, (y + 0.5 + dy / 2) * CELL_MM);
    const past = local((x + 0.5 + dx / 2) * CELL_MM + dx, (y + 0.5 + dy / 2) * CELL_MM + dy);
    const out = [Math.round(past[0] - middle[0]), Math.round(past[1] - middle[1])];
    const key = `${middle.map((value) => value.toFixed(1))}|${out}|${story}`;
    if (!shape.spots.has(key)) shape.spots.set(key, wallSpot(shape, middle, out, story * STORY_MM));
    const spot = shape.spots.get(key);
    if (!spot) continue;
    const wall = poseApply(pose, ...spot);
    return { kind: 'wall', festive: true, wall, normal: [dx, dy], bulb: [wall[0] + dx * REACH_MM, wall[1] + dy * REACH_MM, wall[2] - HANG_MM] };
  }
  if (!shape.spots.has('roof')) shape.spots.set('roof', roofSpot(shape, cells.map(([x, y]) => local((x + 0.5) * CELL_MM, (y + 0.5) * CELL_MM)), instance.h * STORY_MM));
  const roof = shape.spots.get('roof');
  if (!roof) return null;
  const base = poseApply(pose, ...roof);
  return { kind: 'post', festive: true, base, bulb: [base[0], base[1], base[2] + POST_MM] };
}
