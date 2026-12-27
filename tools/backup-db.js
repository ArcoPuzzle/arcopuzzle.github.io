import { mkdirSync, existsSync, statSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, relative } from 'node:path';

// Live database to a dated SQL file in backups/ (never committed); run before any migration
const ROOT = fileURLToPath(new URL('..', import.meta.url)); // repo root
const SERVER = resolve(ROOT, 'server'); // wrangler project
const DATABASE = 'arco'; // D1 database name
export const BACKUP_DIR = resolve(ROOT, 'backups'); // kept out of git by .git/info/exclude
const TABLE_LINE = /^CREATE TABLE\s+(?:IF NOT EXISTS\s+)?["`]?(\w+)/gim; // table definitions in an export

// File name from the local clock: arco-2026-12-27-1405.sql, local exports marked
export function backupName(now = new Date(), local = false) {
  const two = (value) => String(value).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}`;
  return `arco-${local ? 'local-' : ''}${stamp}.sql`;
}

// Wrangler arguments for one export
export const exportArgs = (file, local = false) => ['wrangler', 'd1', 'export', DATABASE, local ? '--local' : '--remote', ...(local ? ['--env', 'dev'] : []), '--output', file];

// What an export holds: size and table names
export function backupSummary(text) {
  const tables = [...text.matchAll(TABLE_LINE)].map((match) => match[1]);
  return { bytes: Buffer.byteLength(text), tables };
}

// node tools/backup-db.js [--local]
function run() {
  const local = process.argv.includes('--local');
  mkdirSync(BACKUP_DIR, { recursive: true });
  let file = resolve(BACKUP_DIR, backupName(new Date(), local));
  // Two backups in one minute keep both
  for (let copy = 2; existsSync(file); copy += 1) file = resolve(BACKUP_DIR, backupName(new Date(), local).replace('.sql', `-${copy}.sql`));
  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  // Path from the server folder, so the shell sees no spaces
  execFileSync(command, exportArgs(relative(SERVER, file).replaceAll('\\', '/'), local), { cwd: SERVER, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' });
  if (!existsSync(file) || statSync(file).size === 0) throw new Error('export wrote nothing');
  const summary = backupSummary(readFileSync(file, 'utf8'));
  if (!summary.tables.includes('users')) throw new Error(`export has no users table: ${relative(ROOT, file)}`);
  console.log(`Saved ${relative(ROOT, file)} (${Math.ceil(summary.bytes / 1024)} KB, ${summary.tables.length} tables).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) run();
