import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fakedom.js';

installFakeDom();
globalThis.ImageData = globalThis.ImageData || class { constructor(data, width, height) { Object.assign(this, { data, width, height }); } };
const { portraitSoon, cardPortraitSoon, setPortraitWorker, showPicture } = await import('../js/ui/portrait.js');
const { rollRewards } = await import('../js/core/rewards.js');
const { applicationRows } = await import('../js/core/application.js');

test('portraits go to the worker one at a time, the signing form ahead of waiting cards, each drawn once', async () => {
  const sent = [];
  setPortraitWorker({ call: (payload) => new Promise((resolve) => sent.push({ payload, resolve })) });
  const never = () => assert.fail('drawn on the page');
  const cards = [1, 2].map((looks) => cardPortraitSoon(`c${looks}`, { looks, name: 'x', festive: 'elf' }, never));
  const form = portraitSoon('f3', { looks: 3 }, never);
  assert.equal(portraitSoon('f3', { looks: 3 }, never), form, 'asked twice, drawn once');
  assert.deepEqual(sent.map((entry) => entry.payload.record.looks), [1]);
  assert.equal(sent[0].payload.record.festive, 'elf');
  for (const looks of [1, 3, 2]) {
    assert.equal(sent.at(-1).payload.record.looks, looks);
    const { width, height } = sent.at(-1).payload;
    sent.at(-1).resolve(new Uint8ClampedArray(width * height * 4));
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  await Promise.all([...cards, form]);
  assert.equal(typeof portraitSoon('f3', { looks: 3 }, never), 'string', 'at once when cached');
  const image = document.createElement('img');
  showPicture(image, Promise.resolve('data:,a'));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(image.src, 'data:,a');
});

test('after a quick scroll the cards asked for last are drawn first, in their own order, and none is dropped', async () => {
  const sent = [];
  setPortraitWorker({ call: (payload) => new Promise((resolve) => sent.push({ payload, resolve })) });
  const never = () => assert.fail('drawn on the page');
  const tick = () => new Promise((resolve) => setTimeout(resolve, 2));
  const ask = (looks) => cardPortraitSoon(`s${looks}`, { looks }, never);
  const all = [11, 12, 13].map(ask);
  await tick();
  all.push(...[21, 22].map(ask));
  await tick();
  ask(13);
  for (let step = 0; step < 5; step++) {
    const { width, height } = sent.at(-1).payload;
    sent.at(-1).resolve(new Uint8ClampedArray(width * height * 4));
    await tick();
  }
  await Promise.all(all);
  assert.deepEqual(sent.map((entry) => entry.payload.record.looks), [11, 13, 21, 22, 12]);
});

test('a festive resident keeps their kind on the reward and the form', () => {
  const residents = [{ id: 'r1', name: 'Elf Bo', looks: 5, rarity: 'rare', festive: 'elf' }, { id: 'r2', name: 'Bo', looks: 6 }];
  const rolls = rollRewards({ residents, happiness: {}, percent: 100, seed: 9 });
  assert.deepEqual(rolls.residents.map((row) => row.festive), ['elf', undefined]);
  assert.deepEqual(applicationRows(rolls).residents.map((row) => row.festive), ['elf', undefined]);
});

test('a slow frame never skips the walk-on', async () => {
  const { playMoveIn } = await import('../js/ui/movein.js');
  const frames = [];
  const kept = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  globalThis.requestAnimationFrame = (callback) => frames.push(callback);
  globalThis.cancelAnimationFrame = () => {};
  const drawn = [];
  const play = playMoveIn({ name: 'Bo', view: () => ({ draw: (t) => drawn.push(t), hands: () => ({ x: 0, y: 0, figurePx: 1 }), dispose() {} }), duration: 3000, burstAt: 2500, reducedMotion: false });
  // The first drawing stalls for two seconds
  for (const now of [100, 2100, 2116]) frames.shift()(now);
  assert.deepEqual(drawn, [0, 50, 66]);
  play.close();
  await play.done;
  [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = kept;
});
