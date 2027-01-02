import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { FROST_LINE } from '../js/config.js';
import { normalizeCode, rewardsOk, rewardsOf, skinOfReward, promoOrigin, REWARD_HELP, dateOk, CODE_TEXT } from '../js/core/promo.js';

// Promotional codes on the live database (Run FL3)
const USAGE = `node tools/codes.js list
node tools/codes.js add CODE --reward festive-module,festive-resident,skin:frostline [--event frostline] [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--dry]
Rewards: ${REWARD_HELP}
node tools/codes.js reward CODE --reward LIST [--dry]   (changes what a code gives from now on)
node tools/codes.js skins CODE [--dry]   (gives the code's skins to players who already used it; --dry counts them)
node tools/codes.js until CODE --to YYYY-MM-DD [--dry]   (changes a code's last day)
node tools/codes.js off CODE [--dry]
node tools/codes.js on CODE [--dry]
Dates are Eastern and both days count. --local uses the dev database.`;
const ROOT = fileURLToPath(new URL('..', import.meta.url)); // repo root
const SERVER = resolve(ROOT, 'server'); // wrangler project
const DATABASE = 'arco'; // D1 database name
const EVENTS = [FROST_LINE.id]; // events a code can follow
const VALUE_FLAGS = ['--reward', '--event', '--from', '--to']; // flags with a value after them
const PLAIN_FLAGS = ['--dry', '--local']; // flags on their own

const LIST_SQL = 'SELECT code, reward, event, starts, ends, active, (SELECT COUNT(*) FROM promo_claims WHERE promo_claims.code = promo_codes.code) AS claims FROM promo_codes ORDER BY created, code';
const quoted = (value) => (value === null ? 'NULL' : `'${value}'`);

// Players who used a code, and its rewards; then the skins among them, for those without
const owedSql = (code) => `SELECT promo_codes.reward, promo_claims.user_id, (SELECT json_group_array(skin) FROM owned_core_skins WHERE owned_core_skins.user_id = promo_claims.user_id) AS held FROM promo_codes LEFT JOIN promo_claims ON promo_claims.code = promo_codes.code WHERE promo_codes.code = ${quoted(code)}`;
export function skinsOwed(rows) {
  const skins = rows.length > 0 ? (rewardsOf(rows[0].reward) || []).map(skinOfReward).filter(Boolean) : [];
  return rows.filter((row) => row.user_id !== null).flatMap((row) => skins.filter((skin) => !JSON.parse(row.held).includes(skin)).map((skin) => ({ userId: row.user_id, skin })));
}
export const giveSkinsSql = (code, owed, now = Date.now()) => `INSERT OR IGNORE INTO owned_core_skins (user_id, skin, origin, acquired) VALUES ${owed.map(({ userId, skin }) => `(${Number(userId)}, ${quoted(skin)}, ${quoted(promoOrigin(code))}, ${Number(now)})`).join(', ')} RETURNING user_id, skin`;

// What the arguments ask for: {action, sql, dry, local}, or an error; every value is checked before it goes into SQL
export function planOf(args, now = Date.now()) {
  const [action, ...rest] = args;
  const flags = {};
  const names = [];
  for (let index = 0; index < rest.length; index++) {
    if (VALUE_FLAGS.includes(rest[index])) flags[rest[index]] = rest[++index] ?? '';
    else if (PLAIN_FLAGS.includes(rest[index])) flags[rest[index]] = true;
    else if (rest[index].startsWith('--')) return { error: `Unknown option ${rest[index]}` };
    else names.push(rest[index]);
  }
  const shared = { action, dry: !!flags['--dry'], local: !!flags['--local'] };
  if (action === 'list') return { ...shared, sql: LIST_SQL };
  if (!['add', 'reward', 'until', 'skins', 'off', 'on'].includes(action)) return { error: 'Say list, add, reward, until, skins, off or on' };
  const code = normalizeCode(names.join(' '));
  if (!CODE_TEXT.test(code)) return { error: 'A code is 4 to 24 letters, digits and dashes' };
  if (action === 'skins') return { ...shared, code, sql: owedSql(code) };
  if (['off', 'on'].includes(action)) return { ...shared, code, sql: `UPDATE promo_codes SET active = ${action === 'on' ? 1 : 0} WHERE code = ${quoted(code)} RETURNING code, active` };
  if (action === 'until') {
    if (!dateOk(flags['--to'])) return { error: '--to takes the last day, YYYY-MM-DD' };
    return { ...shared, code, sql: `UPDATE promo_codes SET ends = ${quoted(flags['--to'])} WHERE code = ${quoted(code)} RETURNING code, reward, event, starts, ends, active` };
  }
  const rewards = (flags['--reward'] || '').split(',').map((part) => part.trim()).filter(Boolean);
  if (!rewardsOk(rewards)) return { error: `--reward takes ${REWARD_HELP}, each once, with one resident, one skin and one badge at most` };
  if (action === 'reward') return { ...shared, code, sql: `UPDATE promo_codes SET reward = ${quoted(JSON.stringify(rewards))} WHERE code = ${quoted(code)} RETURNING code, reward, event, starts, ends, active` };
  const event = flags['--event'] ?? null;
  if (event !== null && !EVENTS.includes(event)) return { error: `--event takes ${EVENTS.join(', ')}` };
  const [from, to] = [flags['--from'] ?? null, flags['--to'] ?? null];
  if ([from, to].some((date) => date !== null && !dateOk(date))) return { error: 'Dates are YYYY-MM-DD' };
  if (from && to && from > to) return { error: 'The end date is before the start date' };
  return { ...shared, code, sql: `INSERT INTO promo_codes (code, reward, event, starts, ends, created) VALUES (${[code, JSON.stringify(rewards), event, from, to].map(quoted).join(', ')}, ${now}) RETURNING code, reward, event, starts, ends, active` };
}

// Wrangler arguments for one statement
export const commandArgs = (sql, local = false) => ['wrangler', 'd1', 'execute', DATABASE, local ? '--local' : '--remote', ...(local ? ['--env', 'dev'] : []), '--json', '--command', sql];

// One line per code for the terminal
export const lineOf = (row) => [row.code, row.active ? 'on' : 'off', row.event ? `while ${row.event} runs` : '', row.starts ? `from ${row.starts}` : '', row.ends ? `to ${row.ends}` : '', row.reward ? JSON.parse(row.reward).join(', ') : '', Number.isInteger(row.claims) ? `${row.claims} redeemed` : ''].filter(Boolean).join('  ');

// Wrangler's own script, so no shell reads the SQL
function query(sql, local) {
  const wrangler = resolve(SERVER, 'node_modules/wrangler/bin/wrangler.js');
  const text = execFileSync(process.execPath, [wrangler, ...commandArgs(sql, local).slice(1)], { cwd: SERVER, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  return JSON.parse(text.slice(text.indexOf('['))).flatMap((part) => part.results || []);
}

function run() {
  const plan = planOf(process.argv.slice(2));
  if (plan.error) {
    console.error(`${plan.error}\n\n${USAGE}`);
    process.exitCode = 1;
    return;
  }
  if (plan.action === 'skins') {
    const rows = query(plan.sql, plan.local);
    const owed = skinsOwed(rows);
    const players = new Set(owed.map((entry) => entry.userId)).size;
    console.log(rows.length === 0 ? `No code named ${plan.code}.` : `${rows.filter((row) => row.user_id !== null).length} players used ${plan.code}; ${players} are missing a skin it gives.`);
    if (owed.length === 0 || plan.dry) return;
    console.log(`${query(giveSkinsSql(plan.code, owed), plan.local).length} skins given to ${players} players.`);
    return;
  }
  if (plan.dry) {
    console.log(`Would run on the ${plan.local ? 'local' : 'live'} database:\n${plan.sql}`);
    return;
  }
  const rows = query(plan.sql, plan.local);
  if (rows.length === 0) console.log(plan.action === 'list' ? 'No codes yet.' : `No code named ${plan.code}.`);
  for (const row of rows) console.log(lineOf(row));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) run();
