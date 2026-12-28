import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';
import { COPY } from '../js/ui/copy.js';

installFakeDom();
const { deviceKind, openDeviceNote, DEVICE_NOTE_KEY } = await import('../js/ui/phonecard.js');
const { setupTouchTip, TOUCH_TIP_KEY } = await import('../js/ui/touchtip.js');

const memory = () => {
  const kept = new Map();
  return { getItem: (key) => (kept.has(key) ? kept.get(key) : null), setItem: (key, value) => kept.set(key, String(value)), kept };
};
const switchOf = (on = false) => ({ value: on, on() { return this.value; }, set(next) { this.value = next; } });
const settle = () => new Promise((done) => setImmediate(done));

// Ken, Run L1B: a phone is a touch device with a shorter side under 600 CSS px, a tablet one at or above it
test('phones, tablets and computers are told apart by touch and the shorter screen side', () => {
  assert.equal(deviceKind({ coarse: true, width: 390, height: 844 }), 'phone');
  assert.equal(deviceKind({ coarse: true, width: 932, height: 430 }), 'phone', 'on its side');
  assert.equal(deviceKind({ coarse: true, width: 599, height: 960 }), 'phone');
  assert.equal(deviceKind({ coarse: true, width: 600, height: 960 }), 'tablet');
  assert.equal(deviceKind({ coarse: true, width: 744, height: 1133 }), 'tablet', 'iPad mini');
  assert.equal(deviceKind({ coarse: true, width: 1366, height: 1024 }), 'tablet');
  assert.equal(deviceKind({ coarse: false, width: 390, height: 700 }), null, 'a mouse is a computer at any size');
  assert.equal(deviceKind({ coarse: false, width: 1366, height: 768 }), null);
  const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
  assert.equal(deviceKind({ coarse: true, width: 1366, height: 768, agent: windows }), null, 'a touchscreen laptop');
  assert.equal(deviceKind({ coarse: true, width: 1024, height: 1366, agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15' }), 'tablet', 'an iPad calls itself a Mac');
});

test('a phone gets the strong note with the link to copy or send, once', async () => {
  const storage = memory();
  const copied = [];
  const sent = [];
  const hooks = { storage, controls: switchOf(), link: 'https://arco.example/', copy: async (text) => copied.push(text) > 0, share: async (data) => sent.push(data.url) };
  const note = openDeviceNote('phone', hooks);
  assert.ok(note.body.textContent.includes(COPY.phoneNoteTitle) && note.body.textContent.includes(COPY.phoneNoteText));
  note.body.querySelector('.device-copy').click();
  await settle();
  note.body.querySelector('.device-share').click();
  assert.deepEqual([copied, sent], [['https://arco.example/'], ['https://arco.example/']]);
  assert.ok(note.body.textContent.includes(COPY.phoneLinkCopied));
  assert.equal(storage.kept.has(DEVICE_NOTE_KEY), false, 'kept only once it is closed');
  note.body.querySelector('.device-continue').click();
  assert.equal(note.isOpen(), false);
  assert.equal(openDeviceNote('phone', hooks), null, 'remembered');
  const plain = openDeviceNote('phone', { ...hooks, storage: memory(), share: null });
  assert.equal(plain.body.querySelector('.device-share'), null, 'no share sheet, no button');
  plain.close();
});

test('a tablet gets the friendly note with the on-screen controls tip folded in; a computer gets nothing', () => {
  const storage = memory();
  const controls = switchOf();
  const note = openDeviceNote('tablet', { storage, controls, link: '', copy: async () => true });
  assert.ok(note.body.textContent.includes(COPY.tabletNoteTitle) && note.body.textContent.includes(COPY.touchTipText));
  note.body.querySelector('.device-controls').click();
  assert.equal(controls.value, true);
  assert.equal(note.isOpen(), true, 'Continue closes it');
  note.body.querySelector('.device-continue').click();
  assert.ok(storage.kept.has(TOUCH_TIP_KEY), 'no second message about touch');
  assert.equal(openDeviceNote(null, { storage: memory(), controls }), null);
  const blocked = openDeviceNote('tablet', { storage: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } }, controls, link: '', copy: async () => true });
  blocked.close();
});

test('the first touch in a play screen shows the tip once and can turn the controls on', () => {
  const storage = memory();
  const controls = switchOf();
  let listener = null;
  let ready = false;
  const target = { addEventListener: (type, heard) => { listener = heard; } };
  const tip = setupTouchTip({ storage, controls, ready: () => ready, target });
  listener({ pointerType: 'touch' });
  assert.equal(tip.isShown(), false, 'waits for a play screen');
  ready = true;
  listener({ pointerType: 'mouse' });
  assert.equal(tip.isShown(), false, 'a mouse never brings it');
  listener({ pointerType: 'touch' });
  assert.equal(tip.isShown(), true);
  document.body.querySelector('.touch-tip-on').click();
  assert.deepEqual([controls.value, tip.isShown()], [true, false]);
  listener({ pointerType: 'touch' });
  assert.equal(tip.isShown(), false);
  const again = setupTouchTip({ storage, controls: switchOf(), ready: () => true, target });
  listener({ pointerType: 'touch' });
  assert.equal(again.isShown(), false, 'once per device');
});
