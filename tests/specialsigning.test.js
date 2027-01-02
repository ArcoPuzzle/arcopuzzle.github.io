import test from 'node:test';
import assert from 'node:assert/strict';
import { HOLIDAY_SPIRIT, OFFER_BASE, SPECIAL_SIGN, FESTIVE_MODULES, FROST_SPECIALS } from '../js/config.js';
import { SPECIAL_IDS } from '../js/core/festive.js';
import { specialRolls, ladderRolls, specialChoice, isSpecialChoice } from '../js/core/ladderrewards.js';
import { offerMultiplier, rewardView } from '../js/core/rewards.js';
import { applicationRows, pickState } from '../js/core/application.js';

const SEED = 777; // stored reward seed for these tests
const residents = [{ id: 'a', looks: 1, name: 'Ada' }, { id: 'b', looks: 2, name: 'Bo' }]; // two plain residents
const happiness = { a: 4, b: 2 }; // their happiness on submit

test('a special module signs by its level, not happiness, and par percent applies', () => {
  for (const fv of SPECIAL_IDS) {
    const base = OFFER_BASE[FESTIVE_MODULES[fv].rarity];
    for (const level of ['placed', 'running', 'full']) {
      for (const percent of [60, 100, 120]) {
        const [row] = specialRolls([{ id: 'm1', fv, level }], percent, SEED);
        const chance = Math.min(1, (base + SPECIAL_SIGN[level]) * offerMultiplier(percent));
        assert.equal(row.chance, chance, `${fv} ${level} ${percent}`);
        assert.equal(row.offered, row.roll < chance);
        assert.equal(row.id, specialChoice(fv));
      }
    }
  }
  const [placed] = specialRolls([{ id: 'm1', fv: 'workshop', level: 'placed' }], 100, SEED);
  const [full] = specialRolls([{ id: 'm1', fv: 'workshop', level: 'full' }], 100, SEED);
  assert.ok(full.chance > placed.chance);
});

test('signing carries one starter kit from the Full needs', () => {
  for (const fv of SPECIAL_IDS) {
    const [row] = specialRolls([{ id: 'm1', fv, level: 'full' }], 100, SEED);
    const kit = FROST_SPECIALS[fv].kit;
    if (kit.fv) assert.equal(row.kit.fv, kit.fv);
    else assert.equal(row.kit.crop, kit.seed);
  }
  const [workshop] = specialRolls([{ id: 'm1', fv: 'workshop', level: 'full' }], 100, SEED);
  assert.equal(workshop.kit.fv, 'reindeerstable');
});

test('special rolls leave the residents\' rolls as they were, and visitors never apply', () => {
  const plain = ladderRolls({ residents, happiness, percent: 100, seed: SEED });
  const withSpecial = ladderRolls({ residents, happiness, percent: 100, seed: SEED, specials: [{ id: 'm1', fv: 'toystore', level: 'running' }] });
  assert.deepEqual(withSpecial.residents, plain.residents);
  assert.deepEqual(withSpecial.delivery, plain.delivery);
  assert.deepEqual(withSpecial.seedPacket, plain.seedPacket);
  assert.equal(plain.specials, undefined);
  assert.equal(withSpecial.specials.length, 1);
  const visited = ladderRolls({ residents: [...residents, { id: 's', looks: 3, name: 'Santa', visit: true }], happiness, percent: 100, seed: SEED });
  assert.deepEqual(visited.residents.map((row) => row.id), ['a', 'b']);
});

test('the form lists a signed special after the residents and keeps its seeds on the server', () => {
  let rolls = null;
  for (let seed = 1; seed < 400 && !rolls; seed += 1) {
    const made = ladderRolls({ residents, happiness, percent: 120, seed, specials: [{ id: 'm1', fv: 'icepalace', level: 'full' }] });
    if (made.specials[0].offered) rolls = made;
  }
  assert.ok(rolls, 'some seed offers the special');
  assert.ok(rolls.choices.includes('special:icepalace'));
  const view = rewardView(rolls, { date: 'ladder:frostline:r50', expires: Date.now() + 1000 });
  assert.equal(view.specials[0].seed, undefined);
  assert.deepEqual(view.specials[0].kit, { fv: 'icerink' });
  const rows = applicationRows(view).residents.filter((row) => row.kind === 'special');
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].terms.map((term) => term.kind), ['base', 'level', 'times', 'spirit', 'equals']);
  assert.ok(pickState(view).acceptable.includes('special:icepalace'));
  assert.ok(isSpecialChoice('special:icepalace'));
  assert.equal(isSpecialChoice('a'), false);
});

test('Holiday spirit joins a special module\'s chance after the multiplier, as for residents', () => {
  const special = [{ id: 'm1', fv: 'toystore', level: 'running' }];
  const [plain] = specialRolls(special, 120, SEED);
  const rolls = ladderRolls({ residents, happiness, percent: 120, seed: SEED, specials: special });
  const [row] = rolls.specials;
  assert.equal(row.spirit, HOLIDAY_SPIRIT);
  assert.equal(row.spirit, rolls.residents[0].spirit);
  assert.equal(row.chance, Math.min(1, plain.chance + HOLIDAY_SPIRIT));
  assert.deepEqual([row.roll, row.seed, row.kit], [plain.roll, plain.seed, plain.kit], 'the rolls stay the same');
  assert.equal(plain.spirit, undefined);
});

test('the special module has its own signing beside the one resident', () => {
  const offered = (id) => ({ id, offered: true });
  const reward = { residents: [offered('a'), offered('b')], specials: [offered('special:toystore')], choices: ['a', 'b', 'special:toystore'], picked: null, expires: 10 };
  assert.deepEqual(pickState(reward, 0).acceptable, ['a', 'b', 'special:toystore']);
  assert.deepEqual(pickState({ ...reward, picked: 'a' }, 0).acceptable, ['special:toystore']);
  assert.deepEqual(pickState({ ...reward, specialsPicked: ['special:toystore'] }, 0).acceptable, ['a', 'b']);
  assert.deepEqual(pickState({ ...reward, picked: 'a', specialsPicked: ['special:toystore'] }, 0).acceptable, []);
  assert.deepEqual(pickState({ ...reward, picked: 'a' }, 10).acceptable, [], 'it lapses at midnight too');
});
