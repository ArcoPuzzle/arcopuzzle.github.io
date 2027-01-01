import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { figureParams } from '../js/core/figure.js';

const SERVER = fileURLToPath(new URL('../server/', import.meta.url)); // wrangler project
const DATABASE = 'arco'; // D1 database name
const SQL_DIR = fileURLToPath(new URL('../server/.wrangler/', import.meta.url)); // scratch SQL files, git ignored
const WRONG_ITEM = 'dog'; // the held item their File showed by mistake
export const SELECT_SQL = "SELECT id, user_id, status, json_extract(data, '$.looks') AS looks, json_extract(data, '$.name') AS name, json_extract(data, '$.festive') AS festive, json_extract(data, '$.ghostDog') AS stamped FROM owned_residents WHERE json_extract(data, '$.festive') IS NOT NULL ORDER BY id;";

// Festive residents whose File showed a dog, from their stored looks seed
export const ghostDogs = (rows) => rows.filter((row) => row.festive && figureParams(row.looks).accessory === WRONG_ITEM);

// Stamped once, ever: a later run would reach residents signed after the fix
export const alreadyRun = (rows) => rows.some((row) => row.stamped);

// One UPDATE for them all; the rest of the record stays as it is
export const stampSql = (rows) => `UPDATE owned_residents SET data = json_set(data, '$.ghostDog', json('true')) WHERE id IN (${rows.map((row) => Number(row.id)).join(', ')});`;

// Runs SQL through wrangler, local or remote; a read goes as one command so its rows come back
function d1(name, sql, where, persistTo, read = false) {
  mkdirSync(SQL_DIR, { recursive: true });
  const file = SQL_DIR + name;
  writeFileSync(file, sql);
  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const source = read ? ['--command', `"${sql}"`] : ['--file', file];
  const args = ['wrangler', 'd1', 'execute', DATABASE, where, '--json', ...source, ...(persistTo ? ['--persist-to', persistTo] : [])];
  const output = execFileSync(command, args, { cwd: SERVER, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 });
  const start = output.search(/^\[/m);
  return JSON.parse(start < 0 ? output : output.slice(start));
}

function run() {
  const flags = new Set(process.argv.slice(2).filter((arg) => !arg.includes('=')));
  const where = flags.has('--local') ? '--local' : '--remote';
  const persistTo = process.argv.find((arg) => arg.startsWith('--persist-to='))?.slice(13);
  const [rows] = d1('ghost-dog-select.sql', SELECT_SQL, where, persistTo, true).map((part) => part.results);
  if (alreadyRun(rows)) {
    console.log(`Already stamped: ${rows.filter((row) => row.stamped).length} residents. Nothing changed.`);
    return;
  }
  const found = ghostDogs(rows);
  for (const row of found) console.log(`#${row.id} ${row.name} (player ${row.user_id}${row.status === 'former' ? ', former' : ''})`);
  console.log(`${found.length} of ${rows.length} festive residents get the Ghost dog stamp`);
  if (found.length === 0 || flags.has('--dry')) return;
  d1('ghost-dog-update.sql', stampSql(found), where, persistTo);
  console.log('Stamps written.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) run();
