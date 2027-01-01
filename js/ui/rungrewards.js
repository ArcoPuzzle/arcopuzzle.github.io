import { COPY } from './copy.js';
import { cropById } from '../core/crops.js';
import { FLAKES_MOST } from '../core/ladder.js';
import { cropIcon, cropName } from './garden.js';
import { flakeRow } from './deskart.js';
import { node, fill } from './svgkit.js';

// What a finished rung brought: snowflakes earned and a winter seed packet
const PACKET_PX = 46; // plant on the packet, as in the tin
const FLAKE_PX = 18; // snowflake marks

// flakes: earned on this rung; seed: crop id or null; known: the seed was already in the tin
export function rungRewards({ flakes = 0, seed = null, known = false }) {
  const out = [];
  const earned = node('div', 'rung-reward-flakes');
  earned.append(flakeRow(flakes, FLAKES_MOST, FLAKE_PX), node('span', '', fill(flakes === 1 ? COPY.rungFlakeOne : COPY.rungFlakes, { count: flakes })));
  out.push(earned);
  if (!seed) return out;
  const card = node('div', 'rung-packet');
  const pot = node('span', 'tin-plant');
  pot.append(cropIcon(seed, PACKET_PX));
  const words = node('div', 'tin-words');
  words.append(node('strong', 'tin-name', cropName(seed)), node('span', 'tin-state', COPY.tinTiers[cropById(seed).tier]), node('span', 'tin-about', known ? COPY.rungSeedKnown : COPY.rungSeedNew));
  card.append(pot, words);
  out.push(card);
  return out;
}
