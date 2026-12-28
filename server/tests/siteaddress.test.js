import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker, { loadSiteFile } from '../src/index.js';
import { SITE_ORIGINS } from '../src/config.js';
import { SITE_URL } from '../../js/config.js';

const env = { PUZZLE_BASE: 'https://new.example/puzzles/', PUZZLE_BASE_OLD: 'https://old.example/Arco/puzzles/' };
const ask = () => new Request('http://worker/submit', { method: 'POST' });

// Answers for each address; asked lists the calls
async function withSite(answer, work) {
  const real = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (url) => {
    asked.push(url);
    return answer(url) ? new Response('{}') : new Response('', { status: 404 });
  };
  try {
    return { text: await work(), asked };
  } finally {
    globalThis.fetch = real;
  }
}

test('both the new and the old address may call the Worker, and nobody else', async () => {
  assert.ok(SITE_ORIGINS.includes(new URL(SITE_URL).origin));
  for (const origin of ['https://arcopuzzle.github.io', 'https://kenchollacoop2005.github.io', 'http://localhost:8080']) {
    const answer = await worker.fetch(new Request('http://worker/health', { headers: { Origin: origin } }), {});
    assert.equal(answer.headers.get('Access-Control-Allow-Origin'), origin);
  }
  for (const origin of ['https://arcopuzzle.github.io.evil.com', 'http://arcopuzzle.github.io', 'https://example.com']) {
    const answer = await worker.fetch(new Request('http://worker/signin', { method: 'OPTIONS', headers: { Origin: origin } }), {});
    assert.equal(answer.status, 403, origin);
  }
});

test('puzzle files come from the new address, or the old one until the move', async () => {
  const load = () => loadSiteFile(env, 'a.json', ask());
  const after = await withSite((url) => url.startsWith(env.PUZZLE_BASE), load);
  assert.deepEqual(after, { text: '{}', asked: ['https://new.example/puzzles/a.json'] });
  const before = await withSite((url) => url.startsWith(env.PUZZLE_BASE_OLD), load);
  assert.deepEqual(before, { text: '{}', asked: ['https://new.example/puzzles/a.json', 'https://old.example/Arco/puzzles/a.json'] });
  // Right after the move the edge may still hold the new address's 404
  const during = await withSite((url) => url.endsWith('?fresh'), load);
  assert.equal(during.text, '{}');
  assert.equal((await withSite(() => false, load)).text, null, 'a missing day stays missing');
});

test('the deployed settings name both addresses; the dev Worker never reads the live site', () => {
  const [live, dev] = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8').split('[env.dev.vars]');
  assert.ok(live.includes(`PUZZLE_BASE = "${SITE_URL}puzzles/"`));
  assert.ok(live.includes('PUZZLE_BASE_OLD = "https://kenchollacoop2005.github.io/Arco/puzzles/"'));
  assert.doesNotMatch(dev, /github\.io/);
});
