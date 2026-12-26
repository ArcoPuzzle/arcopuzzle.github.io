import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename, dirname, relative, resolve } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url)); // repo root
// Suites: folder, its test folder
const SUITES = [{ root: ROOT, tests: 'tests' }, { root: resolve(ROOT, 'server'), tests: 'tests' }];
// Fast checks that always run: copy rules, plurals, ports, the Tenancy form
export const SMOKE = ['tests/strings.test.js', 'tests/plurals.test.js', 'tests/portview.test.js', 'tests/application.test.js'];
// Imported almost everywhere: a change runs the smoke set, not every importer
export const HUBS = ['js/config.js', 'js/ui/copy.js', 'server/src/config.js'];

const git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').map((line) => line.trim()).filter(Boolean);

// Run start marker, local to this clone
export const RUN_START_FILE = resolve(ROOT, '.git', 'arco-run-start');

// Commit the current run started from, or null
export function runStart() {
  if (!existsSync(RUN_START_FILE)) return null;
  const commit = readFileSync(RUN_START_FILE, 'utf8').trim();
  return commit || null;
}

// Changed since a commit, uncommitted and untracked included
export function touchedFiles(since = runStart()) {
  const untracked = git(['ls-files', '--others', '--exclude-standard']);
  if (since) return [...new Set([...git(['diff', '--name-only', since]), ...untracked])];
  const open = [...git(['diff', '--name-only', 'HEAD']), ...untracked];
  return open.length > 0 ? open : git(['diff', '--name-only', 'HEAD~1', 'HEAD']);
}

// Paths a test file imports, repo relative
function importsOf(file) {
  const text = readFileSync(resolve(ROOT, file), 'utf8');
  const found = [...text.matchAll(/(?:from\s+|import\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)].map((match) => match[1]);
  return found.map((path) => relative(ROOT, resolve(dirname(resolve(ROOT, file)), path)).replace(/\\/g, '/'));
}

// Test files for the touched files: the tests themselves, tests that import them, the smoke set
export function testsFor(files) {
  const touched = new Set(files.map((file) => file.replace(/\\/g, '/')));
  const picked = new Set(SMOKE.filter((file) => existsSync(resolve(ROOT, file))));
  for (const suite of SUITES) {
    const folder = relative(ROOT, resolve(suite.root, suite.tests)).replace(/\\/g, '/');
    if (!existsSync(resolve(ROOT, folder))) continue;
    for (const name of readdirSync(resolve(ROOT, folder)).filter((entry) => entry.endsWith('.test.js'))) {
      const file = `${folder}/${name}`;
      if (touched.has(file) || importsOf(file).some((path) => touched.has(path) && !HUBS.includes(path))) picked.add(file);
    }
  }
  return [...picked].sort();
}

function run() {
  if (process.argv.includes('--start')) {
    const head = git(['rev-parse', 'HEAD'])[0];
    writeFileSync(RUN_START_FILE, head + '\n');
    console.log(`run start set to ${head.slice(0, 7)}`);
    return;
  }
  const since = process.argv.find((arg) => arg.startsWith('--since='))?.slice(8) || runStart();
  if (since) console.log(`changes since ${since.slice(0, 7)}`);
  const files = testsFor(touchedFiles(since));
  const list = process.argv.includes('--list');
  console.log(`${files.length} test files${list ? ':' : ''}`);
  if (list) for (const file of files) console.log(`  ${file}`);
  if (list || files.length === 0) return;
  // Client and Worker files run in their own folder, 4 files at once (8 GB machine)
  let failed = 0;
  for (const suite of SUITES) {
    const prefix = relative(ROOT, suite.root).replace(/\\/g, '/');
    const mine = files.filter((file) => (prefix ? file.startsWith(prefix + '/') : !file.startsWith('server/'))).map((file) => (prefix ? file.slice(prefix.length + 1) : file));
    if (mine.length === 0) continue;
    const result = spawnSync(process.execPath, ['--test', '--test-concurrency=4', '--test-reporter=dot', ...mine], { cwd: suite.root, stdio: 'inherit' });
    failed += result.status === 0 ? 0 : 1;
    console.log(`${basename(suite.root)}: ${mine.length} files ${result.status === 0 ? 'passed' : 'FAILED'}`);
  }
  process.exitCode = failed > 0 ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) run();
