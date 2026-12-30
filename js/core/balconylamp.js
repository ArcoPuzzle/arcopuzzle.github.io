import { CELL_MM, STORY_MM, CAMERA_AZIMUTH_DEG } from '../config.js';
import { SIDES, instancePose, poseApply, poseUndo } from './grid.js';
import { AMENITY_IDS } from './catalog.js';
import { fitAmenity } from './amenityfit.js';
import { withLooks } from './basiclooks.js';
import { inShape } from './kit.js';
import { wallSides } from './balconyfit.js';
import { buildRecipe, balconyFrame } from './recipes.js';

const HANG_DROP_MM = 7; // bulb this far under its pergola beam
const POST_MM = 5; // post lamp height over the railing
const WALL_LAMP_MM = [16, 18, 20, 21.5, 14]; // wall lamp heights over the balcony's base, best first
const WALL_OUT_MM = 1.3; // bulb this far off the wall
const PLATE_HALF_MM = [0.7, 1]; // wall plate half width and half height
const PLATE_LIFT_MM = 1.2; // plate middle over the bulb
const PROBE_MM = 0.3; // depth a wall is felt behind its face
const FACE_MM = 0.5; // a face this near the cell edge is the wall's front
const SLIDE_MM = 1; // step along the wall between tries
const DEEPEST_MM = 5; // farthest set back face a lamp sits on
const DEPTH_STEP_MM = 0.25; // step into the wall while feeling for it
const POOL_EDGE_MM = 1; // light pool kept inside the deck
const GLASS = ['glass', 'glow', 'water']; // groups that hold no lamp
const FACING = [Math.sin((CAMERA_AZIMUTH_DEG * Math.PI) / 180), -Math.cos((CAMERA_AZIMUTH_DEG * Math.PI) / 180)]; // ground direction toward the home camera

// Solid test on a wall piece as it is drawn, in world mm
function feel(world, holder) {
  const [looked] = withLooks([holder]);
  const fitted = fitAmenity(world, looked);
  const amenity = AMENITY_IDS.includes(fitted.family);
  const shown = (amenity || fitted.df) && !fitted.mask ? { ...fitted, mask: ~(fitted.trim || 0) & 15 } : fitted;
  const { ops } = buildRecipe(shown, undefined, { dress: true, forms: true, display: amenity });
  const pose = instancePose(holder);
  return ([x, y, z]) => {
    const point = [...poseUndo(pose, x, y), z - pose.z];
    const groups = {};
    for (const op of ops) if (inShape(op.shape, point)) groups[op.group] = !op.cut;
    return Object.keys(groups).some((group) => groups[group] && !GLASS.includes(group));
  };
}

// First depth in a range where the wall is solid, or null
function firstSolid(solidAt, least, most) {
  for (let depth = least; depth <= most; depth += DEPTH_STEP_MM) if (solidAt(depth)) return depth;
  return null;
}

// A solid spot on the wall just above the balcony, or null
function wallSpot(world, instance) {
  const ranked = wallSides(world, instance).map((wall) => ({ ...wall, score: -(SIDES[wall.side][0] * FACING[0] + SIDES[wall.side][1] * FACING[1]) })).sort((first, second) => second.score - first.score);
  for (const { side, past, holders } of ranked) {
    const [stepX, stepY] = SIDES[side];
    const [alongX, alongY] = [Math.abs(stepY), Math.abs(stepX)];
    const solids = new Map(holders.map((holder) => [holder.id, feel(world, holder)]));
    const spots = past.flatMap(([x, y], index) => {
      const list = [];
      const reach = CELL_MM / 2 - PLATE_HALF_MM[0] - 1;
      for (let slide = 0; slide <= reach; slide += SLIDE_MM) for (const off of slide ? [slide, -slide] : [0]) {
        const at = [(x + 0.5) * CELL_MM - (stepX * CELL_MM) / 2 + alongX * off, (y + 0.5) * CELL_MM - (stepY * CELL_MM) / 2 + alongY * off];
        const middle = past.reduce((sum, cell) => sum + (alongX ? cell[0] : cell[1]) + 0.5, 0) / past.length * CELL_MM;
        list.push({ at, solid: solids.get(holders[index].id), far: Math.abs((alongX ? at[0] : at[1]) - middle) });
      }
      return list;
    }).sort((first, second) => first.far - second.far);
    const tries = WALL_LAMP_MM.flatMap((tall) => spots.map((spot) => ({ ...spot, z: instance.z * STORY_MM + tall, cost: spot.far + Math.abs(tall - WALL_LAMP_MM[0]) }))).sort((first, second) => first.cost - second.cost);
    // The wall's front first, then faces set back from it
    for (const [least, most] of [[0, FACE_MM], [FACE_MM, DEEPEST_MM]]) {
      for (const { at, solid, z } of tries) {
        const point = (depth, along, up) => [at[0] + stepX * depth + alongX * along, at[1] + stepY * depth + alongY * along, z + PLATE_LIFT_MM + up];
        const depth = firstSolid((deep) => solid(point(deep + PROBE_MM, 0, 0)), least, most);
        if (depth === null) continue;
        const [half, high] = PLATE_HALF_MM;
        const whole = [[-half, -high], [half, -high], [-half, high], [half, high]].every(([along, up]) => solid(point(depth + PROBE_MM, along, up)));
        // Nothing of the wall round the bulb
        if (!whole || solid(point(depth - WALL_OUT_MM, 0, -PLATE_LIFT_MM))) continue;
        const wall = point(depth, 0, -PLATE_LIFT_MM);
        return { kind: 'down', wall, normal: [-stepX, -stepY], bulb: [wall[0] - stepX * WALL_OUT_MM, wall[1] - stepY * WALL_OUT_MM, z] };
      }
    }
  }
  return null;
}

// A balcony's own light, by its look: under a pergola beam, on the wall above it, or a post on a railing corner
export function balconyFixture(world, instance) {
  const fitted = fitAmenity(world, instance);
  const frame = balconyFrame(fitted);
  const pose = instancePose(instance);
  const place = (point) => poseApply(pose, ...point);
  const [minX, minY, maxX, maxY] = frame.deck;
  const pool = { at: place([(minX + maxX) / 2, (minY + maxY) / 2, frame.floor]), radius: Math.min(maxX - minX, maxY - minY) / 2 - POOL_EDGE_MM };
  if (frame.beam) return { kind: 'hang', base: place(frame.beam), bulb: place([frame.beam[0], frame.beam[1], frame.beam[2] - HANG_DROP_MM]), pool };
  const wall = frame.furnished ? null : wallSpot(world, instance);
  if (wall) return { ...wall, pool };
  // The railing corner nearest the home camera, both sides railed first
  const best = frame.corners.map(({ at, rails, rail }) => {
    const base = place([...at, rail]);
    return { base, rails, score: base[0] * FACING[0] + base[1] * FACING[1] };
  }).sort((first, second) => second.rails - first.rails || second.score - first.score)[0];
  return { kind: 'post', base: best.base, bulb: [best.base[0], best.base[1], best.base[2] + POST_MM], pool };
}
