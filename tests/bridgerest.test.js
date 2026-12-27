import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BRIDGE_REST, BRIDGE_REST_TRIAL_DAY, LADDER } from '../js/config.js';
import { parsePuzzle } from '../js/core/daily.js';
import { needsBridge, withBridgeRest, bridgeTrialTray, bridgeTrialFits } from '../js/core/bridgerest.js';
import { scorePuzzleLayout, unusedTrayPieces } from '../js/core/puzzle.js';
import { canSupport } from '../js/core/catalog.js';

// Bridge rests (Run FL1): a bridge dream brings a free pier; today's Daily gets it only off the old-floor list
const fileText = readFileSync(new URL(`../puzzles/${BRIDGE_REST_TRIAL_DAY}.json`, import.meta.url), 'utf8');
const today = () => parsePuzzle(fileText);

test('the pier is a free-standing piece that carries, added once and only for a bridge dream', () => {
  const puzzle = today();
  assert.ok(needsBridge(puzzle), 'the trial Daily has a bridge dream');
  const added = withBridgeRest(puzzle);
  const rests = added.tray.filter((entry) => entry.rest);
  assert.equal(rests.length, 1);
  assert.deepEqual([rests[0].variant.family, rests[0].variant.fp, rests[0].variant.h, rests[0].count], [BRIDGE_REST.family, BRIDGE_REST.fp, BRIDGE_REST.h, 1]);
  assert.ok(canSupport(rests[0].variant), 'it carries a bridge end');
  assert.ok(!puzzle.tray.some((entry) => entry.key === rests[0].key), 'its key is its own');
  assert.equal(withBridgeRest(added), added, 'never twice');
  const plain = { ...puzzle, residents: puzzle.residents.map((resident) => ({ ...resident, dream: null })) };
  assert.equal(withBridgeRest(plain), plain, 'no bridge dream, no pier');
});

// Rungs and Dailies after the trial day take the rule; Infinite and older Dailies keep their puzzles
const ruled = (puzzle) => (typeof puzzle.date === 'string' ? puzzle.date > BRIDGE_REST_TRIAL_DAY : String(puzzle.id).startsWith(`${LADDER.event}-`));

test('the generator puts the pier in every saved rung or new Daily with a bridge dream, and only there', () => {
  const folder = new URL('./fixtures/puzzles/', import.meta.url);
  let seen = 0;
  for (const name of readdirSync(folder).filter((file) => file.endsWith('.json'))) {
    const puzzle = parsePuzzle(readFileSync(new URL(name, folder), 'utf8'));
    if (!puzzle) continue;
    assert.equal(puzzle.tray.some((entry) => entry.rest), ruled(puzzle) && needsBridge(puzzle), name);
    if (ruled(puzzle) && needsBridge(puzzle)) seen += 1;
  }
  assert.ok(seen > 0, 'some saved puzzle has a bridge dream');
});

test('today: the pier for accounts off the old-floor list, the stored file for those on it; par and the file unchanged', () => {
  const puzzle = today();
  const off = bridgeTrialTray(puzzle, false);
  assert.equal(off.tray.filter((entry) => entry.rest).length, 1);
  assert.equal(bridgeTrialTray(puzzle, true), puzzle, 'on the list: unchanged');
  assert.equal(bridgeTrialTray(off, true).tray.length, puzzle.tray.length, 'a stored copy with the pier loses it on the list');
  assert.ok(bridgeTrialFits(off, false) && !bridgeTrialFits(off, true));
  assert.equal(off.par.points, puzzle.par.points);
  assert.equal(readFileSync(new URL(`../puzzles/${BRIDGE_REST_TRIAL_DAY}.json`, import.meta.url), 'utf8'), fileText);
  // The pier is optional: left on the tray it is never unused, so par scores the same
  assert.equal(unusedTrayPieces(off, puzzle.par.layout), unusedTrayPieces(puzzle, puzzle.par.layout));
  assert.equal(scorePuzzleLayout(off, puzzle.par.layout).score.points, puzzle.par.points);
  const other = { ...puzzle, date: '2026-12-28' };
  assert.equal(bridgeTrialTray(other, false), other, 'any other day as stored');
});
