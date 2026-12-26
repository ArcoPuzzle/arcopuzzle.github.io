import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { makeRung, rungCount, cardOf } from '../js/core/rungmaker.js';
import { makeSpecialRung, specialOfRung, specialRungCount } from '../js/core/specialrungs.js';
import { rungId, rungPath, indexPath, RUNG_FORMAT } from '../js/core/ladder.js';
import { LADDER, WEATHER_CARDS } from '../js/config.js';

// Ladder rung files (Frost Line, Runs E2 and E3): node tools/gen-ladder.js [--jobs N] [--force] [--only r01,r02] [--index] [--special]
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUZZLES = join(ROOT, 'puzzles');
const exists = (path) => access(path).then(() => true, () => false);
const argOf = (args, name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);

// One rung file, kept unless forced
async function writeRung(index, force) {
  const id = rungId(index);
  const path = join(PUZZLES, rungPath(id));
  if (!force && (await exists(path))) return console.log(`${id} kept`);
  const started = Date.now();
  const rung = specialOfRung(index) ? makeSpecialRung(index) : makeRung(index);
  await writeFile(path, JSON.stringify(rung) + '\n');
  console.log(`${id} ${rung.weather}${rung.special ? ` ${rung.special.fv} ${rung.special.level}` : ''} rerolls ${rung.rerolls} par ${rung.par.points} residents ${rung.residents.length} ${Date.now() - started} ms`);
}

// The pool's index: each rung's id, card, par and resident count
export async function writeIndex(count = rungCount() + specialRungCount()) {
  const rungs = [];
  for (let index = 0; index < count; index++) {
    const id = rungId(index);
    const rung = JSON.parse(await readFile(join(PUZZLES, rungPath(id)), 'utf8'));
    rungs.push({ id, weather: rung.weather, par: rung.par.points, residents: rung.residents.length, ...(rung.special ? { special: rung.special.fv } : {}) });
  }
  await writeFile(join(PUZZLES, indexPath()), JSON.stringify({ event: LADDER.event, format: RUNG_FORMAT, rungs }) + '\n');
  const perCard = Object.fromEntries([...WEATHER_CARDS, 'special'].map((card) => [card, rungs.filter((rung) => rung.weather === card).length]));
  console.log(`index ${rungs.length} rungs ${JSON.stringify(perCard)}`);
}

async function run() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const count = rungCount() + specialRungCount();
  await mkdir(join(PUZZLES, LADDER.folder), { recursive: true });
  if (args.includes('--index')) return writeIndex(count);
  const only = argOf(args, '--only');
  // --special: only the special build rungs, after the weather rungs
  const all = Array.from({ length: count }, (unused, index) => index);
  const indexes = only ? only.split(',').map((id) => Number(id.slice(1)) - 1) : args.includes('--special') ? all.filter((index) => specialOfRung(index)) : all;
  const jobs = Number(argOf(args, '--jobs') || 1);
  const started = Date.now();
  if (jobs <= 1) {
    for (const index of indexes) await writeRung(index, force);
  } else {
    // Each job a child process with its share of the rungs
    const shares = Array.from({ length: jobs }, (unused, job) => indexes.filter((index, place) => place % jobs === job)).filter((share) => share.length > 0);
    await Promise.all(shares.map((share) => new Promise((done, fail) => {
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--only', share.map(rungId).join(','), ...(force ? ['--force'] : [])], { stdio: 'inherit' });
      child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`job exit ${code}`))));
    })));
  }
  if (!only) await writeIndex(count);
  console.log(`${indexes.length} rungs (${indexes.map(cardOf).length}) in ${Math.round((Date.now() - started) / 1000)} s`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await run();
