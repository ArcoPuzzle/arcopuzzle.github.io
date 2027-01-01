import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { formatPlayerId } from '../js/core/playerid.js';
import { EXCLUSIVE_BADGES } from '../server/src/config.js';

// The First Landmark plaques: who holds the earliest Landmark module and resident, and their award
const USAGE = `node tools/first-landmark.js --dry
node tools/first-landmark.js module
node tools/first-landmark.js resident
--dry shows who would get each and changes nothing. --local uses the dev database.`;
const ROOT = fileURLToPath(new URL('..', import.meta.url)); // repo root
const SERVER = resolve(ROOT, 'server'); // wrangler project
const DATABASE = 'arco'; // D1 database name
const SHOWN = 3; // earliest records listed, so a close call is plain to see

// Former residents stay in the table, so a resident who left still counts
export const AWARDS = {
  module: { badge: 'first-landmark-module', sql: `SELECT owned_pieces.id, owned_pieces.user_id, users.username, owned_pieces.family AS what, owned_pieces.acquired FROM owned_pieces JOIN users ON users.id = owned_pieces.user_id WHERE owned_pieces.rarity = 'landmark' ORDER BY owned_pieces.acquired, owned_pieces.id LIMIT ${SHOWN}` },
  resident: { badge: 'first-landmark-resident', sql: `SELECT owned_residents.id, owned_residents.user_id, users.username, json_extract(owned_residents.data, '$.name') AS what, owned_residents.acquired FROM owned_residents JOIN users ON users.id = owned_residents.user_id WHERE owned_residents.rarity = 'landmark' ORDER BY owned_residents.acquired, owned_residents.id LIMIT ${SHOWN}` },
};

// The one write: a plaque already held stays as it is
export const grantSql = (badge, userId, now = Date.now()) => `INSERT OR IGNORE INTO user_badges (user_id, badge_id, granted) SELECT ${Number(userId)}, badges.id, ${Number(now)} FROM badges WHERE badges.id = '${badge}' RETURNING user_id`;

// Why a plaque cannot go to this player, or null
export function awardProblem(kind, first, owners = EXCLUSIVE_BADGES) {
  if (!first) return `No Landmark ${kind} is owned yet.`;
  const allowed = owners[AWARDS[kind].badge] || [];
  return allowed.includes(first.user_id) ? null : `The server keeps this plaque for ${allowed.map(formatPlayerId).join(', ') || 'nobody'}, not ${formatPlayerId(first.user_id)}. Check EXCLUSIVE_BADGES first.`;
}

// Wrangler's own script, so no shell reads the SQL
function d1(sql, local) {
  const wrangler = resolve(SERVER, 'node_modules/wrangler/bin/wrangler.js');
  const text = execFileSync(process.execPath, [wrangler, 'd1', 'execute', DATABASE, ...(local ? ['--local', '--env', 'dev'] : ['--remote']), '--json', '--command', sql], { cwd: SERVER, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  return JSON.parse(text.slice(text.indexOf('['))).flatMap((part) => part.results || []);
}

const lineOf = (row) => `${new Date(row.acquired).toISOString()}  ${formatPlayerId(row.user_id)} (${row.username}), ${row.what}, record ${row.id}`;

function run() {
  const args = process.argv.slice(2);
  const [dry, local] = [args.includes('--dry'), args.includes('--local')];
  const named = args.filter((arg) => !arg.startsWith('--'));
  if ((named.length === 0 && !dry) || named.some((kind) => !Object.hasOwn(AWARDS, kind)) || args.some((arg) => arg.startsWith('--') && !['--dry', '--local'].includes(arg))) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  for (const kind of named.length > 0 ? named : Object.keys(AWARDS)) {
    const { badge, sql } = AWARDS[kind];
    const rows = d1(sql, local);
    const problem = awardProblem(kind, rows[0]);
    console.log(`First Landmark ${kind}:`);
    rows.forEach((row, index) => console.log(`  ${index === 0 ? 'FIRST' : 'later'}  ${lineOf(row)}`));
    if (problem) {
      console.log(`  ${problem}`);
      process.exitCode = 1;
    } else if (dry) console.log(`  Dry run: ${badge} would go to ${formatPlayerId(rows[0].user_id)}. Nothing changed.`);
    else console.log(d1(grantSql(badge, rows[0].user_id), local).length > 0 ? `  Awarded ${badge} to ${formatPlayerId(rows[0].user_id)}.` : '  Nothing changed: already held, or the migration has not run.');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) run();
