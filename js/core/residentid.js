import { hashString, makeRng } from './rng.js';
import { signaturePath } from './signature.js';

export { signaturePath, signatureHand, SIGN_INKS } from './signature.js';

export const ID_NUMBER_CHARS = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O, they read as 1 and 0
export const ID_MRZ_LENGTH = 36; // machine line length, like a passport line
export const ID_MRZ_FILL = '<'; // machine line filler
export const ID_HOLO_RARITIES = ['landmark', 'exotic']; // later: holographic shimmer on the band
export const STAMP_TURN_DEG = [-12, 12]; // stamp rotation range
export const STAMP_SPOT_X = [0, 1]; // stamp offset across the corner's slack, share
export const STAMP_SPOT_Y = [0, 1]; // stamp offset up the corner's slack, share
export const EXTRA_AREA = [236, 76]; // stamp area in the card's bottom-right corner, px at full size
export const OFFICE_STAMP = 74; // office stamp, px at full size
export const OFFICE_SLACK = [12, 2]; // office stamp wanders this far in from the corner, across and up, px
export const EXTRA_OVERLAP = 0.12; // most of a stamp another may lie over, share of the smaller
const EXTRA_TOUCH = 0.02; // least an extra stamp lies over the pile, so they crowd together
const EXTRA_TURN_GAP = 5; // degrees two extra stamps differ by at least
const EXTRA_TWIN_TURN = 0.15; // how much a near equal turn counts against a spot, as overlap
const EXTRA_TRIES = 1500; // spots tried before the least crowded one is taken
const EXTRA_FADED = [2, 4]; // worn patches per stamp
const EXTRA_DOTS = [3, 5]; // stray ink dots per stamp
export const SPLAT_COUNT = [7, 12]; // ink drops thrown outside each stamp
export const SPLAT_OUT = [1.5, 8]; // how far past the edge a drop lands, px
const SPLAT_SIZE = [0.4, 1.5]; // drop radius, px; smaller further out
const SPLAT_STRETCH = [1, 1.9]; // drop length along its throw, in radii
const SPLAT_TRIES = 12; // spots tried per drop before it is left out
const SPLAT_SPILL = 2; // drops may leave the stamp area by this much, px
export const NOTICE_OVERLAP = 0.2; // share of the office stamp's width the notice lies over
export const NOTICE_SIZE = [1.9, 0.62]; // notice width and height, in office stamp sizes
export const NOTICE_TURN_DEG = [-15, -8]; // notice slam angle range
export const NOTICE_RISE = [-0.12, 0.12]; // notice shift up or down, in office stamp sizes
export const NOTICE_SPLATS = [6, 11]; // ink drops thrown off the notice
export const NOTICE_BLOTS = 2; // heavy ink pools on the notice edge
export const NOTICE_VIEW = [190, 62]; // notice view box, units, same shape as NOTICE_SIZE

const rngFor = (key) => makeRng(hashString(key));

// Resident number from the looks seed, like RES-2612-04K7
export function residentNumber(looks) {
  const rng = rngFor(`resident-number:${looks}`);
  const pick = (chars) => chars[Math.floor(rng.next() * chars.length)];
  const digits = Array.from({ length: 4 }, () => pick('0123456789')).join('');
  const tail = Array.from({ length: 4 }, () => pick(ID_NUMBER_CHARS)).join('');
  return `RES-${digits}-${tail}`;
}

// Name as machine words: A to Z, a hyphen or apostrophe read as the filler
const machineWords = (name) => String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/\s+/)
  .map((word) => word.replace(/[^A-Z]+/g, ID_MRZ_FILL).replace(/^<+|<+$/g, '')).filter(Boolean);

// Passport style machine line: <<SURNAME<<GIVEN<<<<RES number as on the card head, filled to length
export function machineLine(name, number) {
  const words = machineWords(name);
  const surname = words.length > 0 ? words[words.length - 1] : '';
  const given = words.slice(0, -1).join(ID_MRZ_FILL);
  const code = number.replace(/-/g, '');
  const tail = `${ID_MRZ_FILL.repeat(4)}${code}`;
  const room = ID_MRZ_LENGTH - tail.length - 2;
  const names = `${surname}${given ? ID_MRZ_FILL.repeat(2) + given : ''}`.slice(0, room);
  const line = `${ID_MRZ_FILL.repeat(2)}${names}${tail}`;
  return line.padEnd(ID_MRZ_LENGTH, ID_MRZ_FILL);
}

const two = (value) => Math.round(value * 100) / 100;

// Where the office stamp lands in the card's bottom-right corner: turn and offset shares
export function stampSpot(looks) {
  const rng = rngFor(`stamp:${looks}`);
  const share = (range) => two(rng.range(...range));
  return { turn: Math.round(rng.range(...STAMP_TURN_DEG)), x: share(STAMP_SPOT_X), y: share(STAMP_SPOT_Y) };
}

// Share of the smaller of two placed stamps that lies under the other
export function stampOverlap(first, second) {
  const across = (axis) => Math.max(0, Math.min(first.at[axis] + first.size[axis], second.at[axis] + second.size[axis]) - Math.max(first.at[axis], second.at[axis]));
  return (across(0) * across(1)) / Math.min(first.size[0] * first.size[1], second.size[0] * second.size[1]);
}

// The office stamp's place in the stamp area, as the extra stamps see it
export function officeSpot(looks) {
  const { turn, x, y } = stampSpot(looks);
  return { turn, size: [OFFICE_STAMP, OFFICE_STAMP], at: [EXTRA_AREA[0] - OFFICE_STAMP - x * OFFICE_SLACK[0], EXTRA_AREA[1] - OFFICE_STAMP - y * OFFICE_SLACK[1]] };
}

// Room a turned stamp takes past its own box, each way
function turnedRoom([width, height], turn) {
  const angle = (Math.abs(turn) * Math.PI) / 180;
  return width === height ? [0, 0] : [(width * Math.cos(angle) + height * Math.sin(angle) - width) / 2, (width * Math.sin(angle) + height * Math.cos(angle) - height) / 2];
}

// Ink drops just outside a stamp, in its own px; none strays from the stamp area onto the card's text
function splatter(rng, { at, size, turn }, round) {
  const [width, height] = size;
  const angle = (turn * Math.PI) / 180;
  const half = [width / 2, height / 2];
  const onArea = ([x, y]) => {
    const [dx, dy] = [x - half[0], y - half[1]];
    const spot = [at[0] + half[0] + dx * Math.cos(angle) - dy * Math.sin(angle), at[1] + half[1] + dx * Math.sin(angle) + dy * Math.cos(angle)];
    return spot.every((value, axis) => value >= -SPLAT_SPILL && value <= EXTRA_AREA[axis] + SPLAT_SPILL);
  };
  const drop = () => {
    const far = rng.next() ** 2;
    const out = SPLAT_OUT[0] + far * (SPLAT_OUT[1] - SPLAT_OUT[0]);
    const r = two((SPLAT_SIZE[1] - far * (SPLAT_SIZE[1] - SPLAT_SIZE[0])) * rng.range(0.5, 1));
    const way = rng.range(0, Math.PI * 2);
    const [dx, dy] = [Math.cos(way), Math.sin(way)];
    const reach = round ? half[0] : Math.min(half[0] / Math.max(1e-6, Math.abs(dx)), half[1] / Math.max(1e-6, Math.abs(dy)));
    return { x: two(half[0] + dx * (reach + out)), y: two(half[1] + dy * (reach + out)), r, long: two(r * rng.range(...SPLAT_STRETCH)), way: Math.round((way * 180) / Math.PI) };
  };
  const drops = [];
  for (let left = rng.int(...SPLAT_COUNT); left > 0; left--) {
    for (let tries = 0; tries < SPLAT_TRIES; tries++) {
      const found = drop();
      if (!onArea([found.x, found.y])) continue;
      drops.push(found);
      break;
    }
  }
  return drops;
}

// The office stamp's ink drops, in px at full size
export const officeSplats = (looks) => splatter(rngFor(`stamp-splat:${looks}`), officeSpot(looks), true);

// Extra stamps, pressed by hand onto the office stamp's pile: each its own spot, turn and ink, the same on every load
export function extraSpots(looks, stamps) {
  const office = officeSpot(looks);
  const placed = [];
  for (const { id, size, round = false } of stamps) {
    const rng = rngFor(`extra-stamp:${id}:${looks}`);
    let best = null;
    for (let tries = 0; tries < EXTRA_TRIES; tries++) {
      const turn = Math.round(rng.range(...STAMP_TURN_DEG));
      const room = turnedRoom(size, turn);
      const spot = { id, size, turn, at: size.map((length, axis) => two(rng.range(room[axis], EXTRA_AREA[axis] - length - room[axis]))) };
      const overs = [office, ...placed].map((other) => stampOverlap(spot, other));
      const over = Math.max(...overs);
      const free = [office, ...placed].every((other) => Math.abs(other.turn - turn) >= EXTRA_TURN_GAP);
      const crowd = over + (free ? 0 : EXTRA_TWIN_TURN);
      if (!best || crowd < best.crowd) best = { ...spot, over, free, crowd };
      if (free && over <= EXTRA_OVERLAP && over >= EXTRA_TOUCH) {
        best = { ...spot, over, free, crowd };
        break;
      }
    }
    const ink = rngFor(`extra-ink:${id}:${looks}`);
    const near = (low, high) => two(ink.range(low, high));
    placed.push({
      ...best,
      slip: near(0, Math.PI * 2),
      faded: Array.from({ length: ink.int(...EXTRA_FADED) }, () => ({ x: near(0.05, 0.95), y: near(0.05, 0.95), rx: near(0.1, 0.24), ry: near(0.06, 0.18), lost: near(0.25, 0.5) })),
      dots: Array.from({ length: ink.int(...EXTRA_DOTS) }, () => ({ x: near(0, 1), y: near(0, 1), r: near(0.5, 1.2) })),
      splats: splatter(rngFor(`extra-splat:${id}:${looks}`), best, round),
    });
  }
  return placed;
}

// Notice to vacate: slam angle, rise, ink drops and pools, the same on every load
export function noticeSpot(looks) {
  const rng = rngFor(`notice:${looks}`);
  const [width, height] = NOTICE_VIEW;
  const turn = Math.round(rng.range(...NOTICE_TURN_DEG));
  const rise = two(rng.range(...NOTICE_RISE));
  // Drops land just outside the frame, thrown along the slam
  const splats = Array.from({ length: rng.int(...NOTICE_SPLATS) }, () => {
    const side = rng.int(0, 3);
    const along = rng.next();
    const out = rng.range(2, 12);
    const x = side === 1 ? width + out : side === 3 ? -out : along * width;
    const y = side === 0 ? -out : side === 2 ? height + out : along * height;
    return { x: two(x), y: two(y), r: two(rng.range(0.6, 2.4)) };
  });
  const blots = Array.from({ length: NOTICE_BLOTS }, () => ({ x: two(rng.range(4, width - 4)), y: rng.chance(0.5) ? 5 : height - 5, rx: two(rng.range(5, 14)), ry: two(rng.range(1.5, 3.5)) }));
  return { turn, rise, splats, blots };
}

// Share of the office stamp's square the notice can cover, worst case over its slam angle
export function noticeCover(turnDeg = Math.max(...NOTICE_TURN_DEG.map(Math.abs)), rise = 0) {
  const [width, height] = NOTICE_SIZE;
  const angle = (Math.abs(turnDeg) * Math.PI) / 180;
  const boxWidth = width * Math.cos(angle) + height * Math.sin(angle);
  const boxHeight = width * Math.sin(angle) + height * Math.cos(angle);
  const across = Math.min(1, NOTICE_OVERLAP + (boxWidth - width) / 2);
  const top = rise + (1 + boxHeight) / 2;
  const bottom = rise + (1 - boxHeight) / 2;
  const up = Math.max(0, Math.min(1, top) - Math.max(0, bottom));
  return across * up;
}

// Everything the ID card draws for one resident, the same on every load
export function residentId(record, rarity) {
  const number = residentNumber(record.looks);
  return {
    number,
    machine: machineLine(record.name, number),
    signature: signaturePath(record.name, record.looks),
    stamp: stampSpot(record.looks),
    holo: ID_HOLO_RARITIES.includes(rarity),
  };
}
