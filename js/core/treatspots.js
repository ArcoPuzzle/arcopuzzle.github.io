import { CELL_MM, SIDE_CLEAR_MM } from '../config.js';
import { POOL_MM, HEAP_MM } from './festiverecipes.js';
import { inner } from './festiveparts.js';

// Where supplied milk shines and a powered oven glows, in the piece's own mm; drawn only
const [x0, y0, x1, y1] = inner({ clear: SIDE_CLEAR_MM, W: CELL_MM, D: CELL_MM });
const SKIN_MM = 0.06; // the shine lies this far over the milk

export const MILK_SPOT = { min: [x0 + POOL_MM.wall, y0 + POOL_MM.wall], max: [x1 - POOL_MM.wall, y1 - POOL_MM.wall], z: POOL_MM.milk + SKIN_MM };
// Open milk between the bottle, the cookie and the straw
export const MILK_SPARKLES = [[x1 - 5, y0 + 5], [(x0 + x1) / 2 + 1, (y0 + y1) / 2], [x0 + 8.5, y1 - 6], [x1 - 3.5, y0 + 9], [(x0 + x1) / 2, y0 + 3.4]].map(([x, y]) => [x, y, POOL_MM.milk + 0.5]);
// The oven's mouth, its light on the cookies in front, and the top of its flue
export const OVEN_SPOT = { mouth: [x0 + 5, y1 - 9.3, 6.2], flue: [x0 + 5, y1 - 3.5, 21] };
export const COOKIE_CRUMBS = [[HEAP_MM.x, HEAP_MM.y, HEAP_MM.tall], [HEAP_MM.x - 4, HEAP_MM.y + 2, HEAP_MM.tall * 0.6], [HEAP_MM.x + 3, HEAP_MM.y - 3, HEAP_MM.tall * 0.6]];
