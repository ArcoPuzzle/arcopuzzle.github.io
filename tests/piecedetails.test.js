import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';

installFakeDom();
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { DELIVERY_FAMILIES, FESTIVE_MODULES, FESTIVE_SUPPLY_FROM } = await import('../js/config.js');
const { pieceInfo } = await import('../js/ui/ownedarchive.js');
const { renderBuildCards } = await import('../js/ui/cards.js');
const { festiveTipText } = await import('../js/ui/festivetip.js');
const { festiveVariant, TRAY_FESTIVE_IDS } = await import('../js/core/festive.js');
const { normalizeVariant } = await import('../js/core/catalog.js');
const { sampleRewards } = await import('../js/core/ladderrewards.js');
const { COPY } = await import('../js/ui/copy.js');

const wordsOf = (value) => (typeof value === 'string' ? value : value && typeof value === 'object' ? Object.values(value).map(wordsOf).join(' ') : '');
const GINGERBREAD = { id: 20, family: 'housing', fp: '1x2', rarity: 'rare', fv: 'gingerbreadhouse', seed: 5 };

test('every piece a player can own says what it is, with no gap in the words', () => {
  const festive = TRAY_FESTIVE_IDS.map((fv) => ({ ...FESTIVE_MODULES[fv], fv }));
  for (const [index, entry] of [...DELIVERY_FAMILIES.map((family) => ({ family, fp: '1x1' })), ...festive].entries()) {
    for (const rarity of ['common', 'rare', 'landmark', 'exotic']) {
      const lines = pieceInfo({ id: 100 + index, family: entry.family, fp: entry.fp, rarity, seed: 7, ...(entry.fv ? { fv: entry.fv } : {}) });
      const text = wordsOf(lines);
      assert.ok(lines.length >= 2, `${entry.fv || entry.family} ${rarity}: ${text}`);
      assert.doesNotMatch(text, /[{}]|undefined|NaN/, `${entry.fv || entry.family} ${rarity}`);
    }
  }
});

test('the Gingerbread house card: homes, who loves it, rent, traits and what the Frost Line tag gives', () => {
  const live = wordsOf(pieceInfo(GINGERBREAD, { live: true }));
  for (const part of ['Gingerbread residents love living here', COPY.rentHome, 'Permit Delivery chance', COPY.traitNames.cistern, COPY.traitNames.festivecheer]) assert.ok(live.includes(part), `${part}: ${live}`);
  const off = wordsOf(pieceInfo(GINGERBREAD, { live: false }));
  assert.ok(off.includes(COPY.frostTagDormant), off);
});

test('a tray card the player cannot afford opens its details with the reason instead of being picked', () => {
  const list = document.createElement('ul');
  const seen = [];
  const entry = { key: 'hearth', variant: normalizeVariant(festiveVariant('hearth', 5)), count: 1, refused: 'Not enough Bricks', thumb: '' };
  renderBuildCards(list, [entry], { onPick: () => seen.push('pick'), onRefuse: (item) => seen.push(item.refused) });
  const card = list.children[0];
  assert.notEqual(card.getAttribute('aria-disabled'), 'true');
  card.click();
  assert.deepEqual(seen, ['Not enough Bricks']);
  // The page keeps the card's reason beside the details
  const source = readFileSync(new URL('../js/arco.js', import.meta.url), 'utf8');
  assert.match(source, /previewOf\(shown\.variant, refusedEntry \? refusedEntry\.refused : ''\)/);
});

test('dry milk or cookies say why no roll came, and the tip names the rule from its first date only', () => {
  const residents = [{ id: 'r1', name: 'Ada Stone', looks: 3 }];
  for (const treat of ['milk', 'cookies']) {
    const base = { residents, percent: 110, now: 0, treat };
    const dry = sampleRewards({ ...base, date: FESTIVE_SUPPLY_FROM, supplied: false });
    assert.deepEqual([dry.dry, dry.festive], [treat, undefined]);
    assert.ok(sampleRewards({ ...base, date: FESTIVE_SUPPLY_FROM, supplied: true }).festive);
    const old = sampleRewards({ ...base, date: '2026-12-29', supplied: false });
    assert.ok(old.festive && !old.dry, 'earlier Dailies keep the old rule');
    assert.ok(festiveTipText(treat, FESTIVE_SUPPLY_FROM).includes(COPY.festiveNeedsSupply[treat]));
    assert.ok(!festiveTipText(treat, '2026-12-29').includes(COPY.festiveNeedsSupply[treat]));
  }
});

test('Collection pictures are looked up by the key the parts are kept under, which a detailed piece changes', () => {
  const source = readFileSync(new URL('../js/ui/ownedarchive.js', import.meta.url), 'utf8');
  assert.match(source, /thumbs\.get\(meshKey\(cardVariant\(piece\)\)\)/);
  assert.match(source, /pieceWindow\.shown\(\)\.map\(cardVariant\)[^;]*\[meshKey\(variant\), variant\]/);
  assert.doesNotMatch(source, /partOf\(variantKey/);
});

test('details: facts on one line, then every trait as a named row with a tier, best first', async () => {
  const { createInspector } = await import('../js/ui/inspector.js');
  const { pieceVariant } = await import('../js/core/owned.js');
  const order = ['top', 'strong', 'common', 'festive'];
  const families = [...DELIVERY_FAMILIES.map((family) => ({ family, fp: '1x1' })), { family: 'housing', fp: '1x2', fv: 'gingerbreadhouse' }];
  for (const [index, entry] of families.entries()) for (const rarity of ['common', 'landmark']) {
    const piece = { id: 200 + index, rarity, seed: 7, ...entry };
    const lines = pieceInfo(piece);
    const name = `${entry.fv || entry.family} ${rarity}`;
    assert.match(lines[0].head.facts, /^\d×\d×\d · Costs \d+ Bricks?$/, name);
    const { rows, note, summary } = lines.find((line) => line.traits).traits;
    for (const row of rows) assert.ok(row.name && row.effect && COPY.traitTiers[row.tier], `${name}: ${row.id}`);
    const tiers = rows.map((row) => order.indexOf(row.tier));
    assert.deepEqual(tiers, [...tiers].sort(), name);
    assert.ok(summary && !/[{}]|undefined|NaN/.test(summary), `${name}: ${summary}`);
    assert.ok(note === '' || note === COPY.rentTraits);
    const body = document.createElement('div');
    createInspector(body, 'test.inspector', { fresh: () => true }).render({ printOf: () => null, socketsOf: () => null, pieceLines: lines }, pieceVariant(piece));
    const titles = body.querySelectorAll('.inspector-section-title').map((title) => title.textContent);
    assert.equal(body.querySelector('.inspector-sub').textContent, lines[0].head.facts, name);
    assert.equal(body.querySelector('.piece-section').open, false, 'traits start closed');
    assert.ok(titles.includes(`Traits · ${rows.length}`), `${name}: ${titles}`);
    assert.equal(body.querySelectorAll('.piece-trait').length, rows.length, name);
  }
});

test('a generator with Clean burn does not say it counts as industry; others do', async () => {
  const { pieceFunction } = await import('../js/core/piecefacts.js');
  const seen = { clean: 0, other: 0 };
  for (let id = 1; id < 200; id++) {
    const piece = { id, family: 'generator', fp: '1x1', rarity: 'landmark', seed: 7 };
    const clean = pieceFunction(piece) === 'cleanburn';
    seen[clean ? 'clean' : 'other']++;
    assert.equal(wordsOf(pieceInfo(piece)).includes(COPY.roleIndustry), !clean, `piece ${id}`);
  }
  assert.ok(seen.clean > 0 && seen.other > 0);
});

test('the closed Traits line adds up what counts for the piece and names the rest', async () => {
  const { traitSummary } = await import('../js/ui/traitsummary.js');
  const row = (id) => ({ id, name: COPY.traitNames[id] || COPY.moduleFunctionNames[id] || COPY.rangeModifierNames[id] });
  assert.equal(traitSummary({ rows: ['community', 'lowdraw', 'close'].map(row), fn: 'community', mod: 'close', needs: ['water', 'power'] }), 'serves +0 · \u22121 range · \u22120.25 water and power needed · free to place');
  assert.equal(traitSummary({ rows: ['billboard', 'courtyard', 'smalllet', 'pleasant', 'thickwalls'].map(row), fn: 'billboard', rarity: 'landmark' }), '+5 rent · +0.45 happiness nearby · Billboard · Thick walls');
  assert.equal(traitSummary({ rows: [{ id: 'boost', name: 'High output' }, row('easybuild')], boost: { share: 0.5, stat: 'power' } }), '+50% power · \u22121 Brick to place');
});
