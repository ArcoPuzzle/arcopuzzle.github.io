import { fileURLToPath } from 'node:url';
import { d1 } from './verify-scores.js';
import { LADDER } from '../js/config.js';
import { snowflakesFor } from '../js/core/ladder.js';
import { formatPlayerId } from '../js/core/playerid.js';

// Gives finished rungs the snowflakes of the steps in use now: only ever more, safe to run again
const EVENT = `'${LADDER.event}'`; // the event's rows
export const FINISHES_SQL = `SELECT user_id, rung, first_percent, flakes FROM ladder_results WHERE event = ${EVENT} ORDER BY user_id, rung`;
export const BALANCES_SQL = `SELECT user_id, earned, spent FROM snowflakes WHERE event = ${EVENT}`;

// Each account with its old and new total, and the rungs that gain
export function topUps(finishes, balances) {
  const players = new Map();
  for (const row of finishes) {
    const flakes = Math.max(row.flakes, snowflakesFor(row.first_percent));
    const own = players.get(row.user_id) || { user: row.user_id, added: 0, rungs: [] };
    if (flakes > row.flakes) {
      own.added += flakes - row.flakes;
      own.rungs.push({ rung: row.rung, percent: row.first_percent, from: row.flakes, to: flakes });
    }
    players.set(row.user_id, own);
  }
  return [...players.values()].map((own) => {
    const earned = (balances.find((row) => row.user_id === own.user) || { earned: 0 }).earned;
    return { ...own, from: earned, to: earned + own.added };
  });
}

// The writes: each rung gains once, and its snowflakes with it
export function topUpSql(players) {
  return players.flatMap((own) => own.rungs.flatMap(({ rung, from, to }) => [
    `INSERT INTO snowflakes (user_id, event, earned) SELECT ${own.user}, ${EVENT}, ${to - from} WHERE EXISTS (SELECT 1 FROM ladder_results WHERE user_id = ${own.user} AND event = ${EVENT} AND rung = '${rung}' AND flakes = ${from}) ON CONFLICT (user_id, event) DO UPDATE SET earned = earned + excluded.earned`,
    `UPDATE ladder_results SET flakes = ${to} WHERE user_id = ${own.user} AND event = ${EVENT} AND rung = '${rung}' AND flakes = ${from}`,
  ])).map((sql) => `${sql};`).join('\n');
}

// node tools/snowflake-topup.js [--dry] [--local] [--persist-to=folder]
function run() {
  const args = process.argv.slice(2);
  const where = args.includes('--local') ? '--local' : '--remote';
  const persistTo = args.find((item) => item.startsWith('--persist-to='))?.slice(13);
  const read = (name, sql) => d1(`topup-${name}.sql`, sql, where, persistTo, true)[0].results;
  const players = topUps(read('finishes', FINISHES_SQL), read('balances', BALANCES_SQL));
  for (const own of players) console.log(`${formatPlayerId(own.user)}: ${own.from} to ${own.to}${own.rungs.map((row) => `, ${row.rung} at ${row.percent}% ${row.from} to ${row.to}`).join('')}`);
  const gaining = players.filter((own) => own.added > 0);
  if (gaining.length === 0) return console.log('Nothing to add.');
  if (args.includes('--dry')) return console.log('Dry run: nothing changed.');
  d1('topup-write.sql', topUpSql(gaining), where, persistTo);
  return console.log(`Added snowflakes for ${gaining.length} ${gaining.length === 1 ? 'player' : 'players'}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) run();
