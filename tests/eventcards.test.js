import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom } from './fakedom.js';

installFakeDom();
const { COPY } = await import('../js/ui/copy.js');
const { eventOf, EVENT_IDS } = await import('../js/core/events.js');
const { festiveVariant, FESTIVE_MODULE_IDS } = await import('../js/core/festive.js');
const { rollFestiveResident } = await import('../js/core/festiveresidents.js');
const { rollResident } = await import('../js/core/residents.js');
const { residentRecord } = await import('../js/core/roster.js');
const { renderBuildCards } = await import('../js/ui/cards.js');
const { renderResidentCards } = await import('../js/ui/residentview.js');
const { renderResidentCard } = await import('../js/ui/residentcard.js');
const { pieceCard } = await import('../js/ui/ownedarchive.js');
const { contactSheet, foundOf } = await import('../js/ui/frostdesk.js');
const { collectionFilterBar, filterOwned, matchesEvent } = await import('../js/ui/collectionfilter.js');
const { eventLine } = await import('../js/ui/eventcard.js');

const snowy = residentRecord(rollFestiveResident(5, 'r1'), null);
const plain = residentRecord(rollResident(5, 'r2', {}), null);
const hearth = festiveVariant('hearth', 7);
const studio = { family: 'studio', fp: '1x1', h: 1, seed: 3, mask: 15, roof: false };
const LINE = 'Frost Line · Winter 26';
const marked = (card) => card.dataset.event === 'frostline' && card.querySelector('.event-line').textContent === LINE && !!card.querySelector('.snowflake');

test('an event item knows its event; everything else has none', () => {
  assert.equal(eventLine('frostline'), LINE);
  for (const fv of FESTIVE_MODULE_IDS) assert.equal(eventOf(festiveVariant(fv, 1)), 'frostline', fv);
  assert.equal(eventOf(snowy), 'frostline');
  for (const item of [null, plain, studio, { event: 'unknown' }]) assert.equal(eventOf(item), null);
  const css = readFileSync(new URL('../css/frost.css', import.meta.url), 'utf8');
  for (const id of EVENT_IDS) {
    assert.ok(COPY.eventNames[id] && COPY.eventEditions[id], id);
    assert.match(css, new RegExp(`\\[data-event='${id}'\\] \\{[^}]*--event-scene: url`), `${id} brings a scene`);
  }
});

test('trays, Collection cards, the contact sheet: the event marks its own cards only, rarity stays', () => {
  const list = document.createElement('ul');
  for (const module of [true, false]) {
    renderBuildCards(list, [{ key: 'a', variant: hearth, module, rarity: 'rare' }, { key: 'b', variant: studio, module, rarity: 'rare' }], { onPick() {} });
    assert.ok(marked(list.children[0]), `module card ${module}`);
    assert.equal(list.children[0].dataset.rarity, 'rare');
    assert.equal(list.children[1].dataset.event, undefined);
    assert.equal(list.children[1].querySelector('.event-mark'), null);
  }
  renderResidentCards(list, [snowy, plain], { evaluationOf: () => null, portrait: () => 'x', nameOf: (id) => id, onPress() {} });
  assert.ok(marked(list.children[0]) && list.children[0].querySelector('.rarity-tag'));
  assert.equal(list.children[1].dataset.event, undefined);
  assert.ok(marked(pieceCard({ id: 1, ...hearth, rarity: 'common' }, () => {})));
  assert.equal(pieceCard({ id: 2, ...studio, rarity: 'common' }, () => {}).dataset.event, undefined);
  const sheet = contactSheet(foundOf({ residents: [], pieces: [{ fv: 'hearth' }], crops: { found: [] } }));
  assert.equal(sheet.querySelectorAll('.event-mark').length, 1, 'only the found print');
});

test('the ID card names the event beside its snowflake stamp', () => {
  const body = document.createElement('div');
  renderResidentCard(body, snowy, { nameOf: (id) => id, equipped: () => false, equip: async () => ({ ok: true }) });
  assert.equal(body.querySelector('.rid-edition').textContent, LINE);
  assert.ok(body.querySelector('.rid-frost').getAttribute('aria-label').startsWith(LINE));
});

test('the Collection filter: All, Events, then only the events the player owns from', () => {
  let picked = null;
  const bar = collectionFilterBar((choice) => { picked = choice; });
  const field = bar.bar.querySelectorAll('select')[2];
  bar.setEvents([plain, studio]);
  assert.deepEqual(field.children.map((option) => option.textContent), [COPY.filterAll, COPY.filterAnyEvent]);
  bar.setEvents([plain, hearth]);
  assert.deepEqual(field.children.map((option) => option.textContent), [COPY.filterAll, COPY.filterAnyEvent, 'Frost Line'], 'a module is enough');
  const owned = [{ id: 1, rarity: 'common', acquired: 1, record: plain }, { id: 2, rarity: 'common', acquired: 2, record: snowy }];
  for (const option of field.children.slice(1)) {
    field.value = option.value;
    field.dispatch('change');
    assert.deepEqual(filterOwned(owned, picked).map((entry) => entry.id), [2]);
    assert.ok(matchesEvent(hearth, picked.event) && !matchesEvent(studio, picked.event));
  }
  bar.setEvents([plain]);
  assert.equal(bar.choice().event, '', 'back to All when the last one is gone');
  assert.equal(filterOwned(owned, bar.choice()).length, 2);
});
