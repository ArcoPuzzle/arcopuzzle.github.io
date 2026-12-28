import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { freemem } from 'node:os';

export const WIDTH = 2; // test files at once (8 GB machine)
const LOW_MB = 1536; // free memory below this: one file at a time
const RETRIES = 2; // runs a killed file gets again, alone
const PAUSE_MS = 5000; // wait before each, for memory to come back
const FAILED = 1; // exit code of a file with a failed check

const countOf = (text, word) => Number((text.match(new RegExp(`^\\S+ ${word} (\\d+)$`, 'm')) || [])[1] || 0);

// One test file in its own process: its exit code, counts and output
export const runFile = (cwd, file, command = process.execPath) => new Promise((done) => {
  let text = '';
  const child = spawn(command, ['--test-reporter=spec', file], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (part) => { text += part; });
  child.stderr.on('data', (part) => { text += part; });
  child.on('error', (error) => done({ file, code: null, text: String(error), tests: 0, failed: 0 }));
  child.on('close', (code) => done({ file, code, text, tests: countOf(text, 'tests'), failed: countOf(text, 'fail') }));
});

// The process died before its checks finished, as when the machine runs out of memory
export const died = (result) => result.code !== 0 && result.code !== FAILED && result.failed === 0;

const roomFor = () => (freemem() / 2 ** 20 < LOW_MB ? 1 : WIDTH);

// Runs every file; one whose process died runs again alone, a failed check never does
export async function runFiles(cwd, files, { width = WIDTH, one = runFile, say = console.log, room = roomFor, pause = PAUSE_MS } = {}) {
  const waiting = [...files];
  const results = [];
  // Lanes past the first rest while memory is short
  await Promise.all(Array.from({ length: width }, async (unused, lane) => {
    while (waiting.length > 0) {
      if (lane < room()) results.push(await one(cwd, waiting.shift()));
      else await new Promise((done) => setTimeout(done, pause));
    }
  }));
  for (const index of results.keys()) {
    for (let tries = 0; tries < RETRIES && died(results[index]); tries += 1) {
      say(`${results[index].file}: process died (exit ${results[index].code}), running it again alone`);
      await new Promise((done) => setTimeout(done, pause));
      results[index] = await one(cwd, results[index].file);
    }
  }
  const bad = results.filter((result) => result.code !== 0);
  for (const result of bad) {
    const from = result.text.search(/^\S+ failing tests:/m);
    say(`FAILED ${result.file} (exit ${result.code})\n${result.text.slice(from >= 0 ? from : -3000)}`);
  }
  const sum = (key) => results.reduce((total, result) => total + result[key], 0);
  say(`${files.length} files, ${sum('tests')} tests, ${bad.length} files failed, ${sum('failed')} tests failed`);
  return bad.length === 0 && results.length === files.length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const cwd = process.cwd();
  const named = process.argv.slice(2);
  const files = named.length > 0 ? named : readdirSync(resolve(cwd, 'tests')).filter((name) => name.endsWith('.test.js')).sort().map((name) => `tests/${name}`);
  process.exitCode = (await runFiles(cwd, files)) ? 0 : 1;
}
