import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { d1 } from './verify-scores.js';
import { LADDER } from '../js/config.js';
import { ladderOrder, indexPath, RUNG_ID_TEXT } from '../js/core/ladder.js';
import { ladderKey, isSpecialChoice } from '../js/core/ladderrewards.js';
import { parsePlayerId, formatPlayerId } from '../js/core/playerid.js';

const PUZZLES = new URL('../puzzles/', import.meta.url); // rung files and their index
const oneLine = (sql) => sql.replace(/\s+/g, ' ').trim();
const text = (value) => `'${String(value).replaceAll("'", "''")}'`;

// The rung file behind a clipboard number (1 is the first rung), or a file id such as r31; null when not on this ladder
export function rungOf(userId, given, ids) {
  const order = ladderOrder(userId, ids);
  const id = RUNG_ID_TEXT.test(given) ? given : /^\d+$/.test(given) ? order[Number(given) - 1] : null;
  return id && order.includes(id) ? { id, number: order.indexOf(id) + 1 } : null;
}

// Reads only: everything one rung left on an account
export function readsFor(userId, rung) {
  const key = text(ladderKey(LADDER.event, rung));
  const event = text(LADDER.event);
  return {
    finish: `SELECT first_points, first_percent, points, percent, flakes, finished FROM ladder_results WHERE user_id = ${userId} AND event = ${event} AND rung = ${text(rung)}`,
    flakes: `SELECT earned, spent FROM snowflakes WHERE user_id = ${userId} AND event = ${event}`,
    reward: `SELECT rolls, granted FROM daily_rewards WHERE user_id = ${userId} AND puzzle_date = ${key}`,
    pick: `SELECT choice FROM reward_picks WHERE user_id = ${userId} AND puzzle_date = ${key}`,
    special: `SELECT choice FROM reward_picks WHERE user_id = ${userId} AND puzzle_date LIKE ${text(`${ladderKey(LADDER.event, rung)}:%`)}`,
    residents: `SELECT id, rarity, status, json_extract(data, '$.name') AS name FROM owned_residents WHERE user_id = ${userId} AND origin = ${key}`,
    seeds: `SELECT crop, found_at, tries FROM crop_discoveries WHERE user_id = ${userId}`,
    packets: `SELECT json_extract(rolls, '$.seedPacket.crop') AS crop FROM daily_rewards WHERE user_id = ${userId} AND puzzle_date LIKE 'ladder:%' AND puzzle_date <> ${key} AND json_extract(rolls, '$.seedPacket.won') = 1`,
    delivery: `SELECT id, opened FROM deliveries WHERE user_id = ${userId} AND origin = ${key}`,
  };
}

// What a reset removes, as lines and SQL, or why it cannot run
export function resetPlan(userId, rung, found) {
  const [finish] = found.finish;
  const [reward] = found.reward;
  if (!finish) return { blocked: 'This rung is not finished, so there is nothing to reset.' };
  const [balance] = found.flakes;
  if (finish.flakes > 0 && (!balance || balance.earned - finish.flakes < balance.spent)) return { blocked: `Its ${finish.flakes} snowflakes are already spent at the Exchange.` };
  const [pick] = found.pick;
  if (found.special.length > 0 || (pick && isSpecialChoice(pick.choice))) return { blocked: 'A special module was signed on this rung; this tool does not take modules back.' };
  const housed = found.residents.find((row) => row.status !== 'collection');
  if (housed) return { blocked: `${housed.name} from this rung is not in the Collection (${housed.status}). Move them out and file first.` };

  const key = text(ladderKey(LADDER.event, rung));
  const where = `user_id = ${userId} AND event = ${text(LADDER.event)}`;
  const rolls = reward ? JSON.parse(reward.rolls) : null;
  const removes = [`Finish: ${finish.first_points} points (${finish.first_percent}% of par), best ${finish.points} (${finish.percent}%)`];
  const keeps = [];
  const sql = [];
  if (finish.flakes > 0) {
    removes.push(`Snowflakes: ${finish.flakes} (earned ${balance.earned} to ${balance.earned - finish.flakes}, spent stays ${balance.spent})`);
    // Tied to the finish, so a second run takes nothing more
    sql.push(`UPDATE snowflakes SET earned = earned - ${finish.flakes} WHERE ${where} AND EXISTS (SELECT 1 FROM ladder_results WHERE ${where} AND rung = ${text(rung)})`);
  }
  const packet = rolls && rolls.seedPacket && rolls.seedPacket.won ? rolls.seedPacket.crop : null;
  if (packet) {
    const seed = found.seeds.find((row) => row.crop === packet);
    // Only a seed first found in this rung's packet goes
    if (!seed || seed.found_at !== reward.granted) keeps.push(`Seed ${packet}: not first found on this rung`);
    else if (found.packets.some((row) => row.crop === packet)) keeps.push(`Seed ${packet}: another rung gave it too`);
    else {
      removes.push(`Seed packet: ${packet}`);
      const row = `user_id = ${userId} AND crop = ${text(packet)} AND found_at = ${reward.granted}`;
      sql.push(seed.tries > 0 ? `UPDATE crop_discoveries SET found_at = NULL WHERE ${row}` : `DELETE FROM crop_discoveries WHERE ${row}`);
    }
  }
  if (rolls) {
    removes.push(`Resident rolls: ${rolls.residents.map((row) => `${row.name} (${row.offered ? 'approved' : 'not approved'})`).join(', ')}`);
    sql.push(`DELETE FROM daily_rewards WHERE user_id = ${userId} AND puzzle_date = ${key}`);
  }
  if (pick) {
    removes.push(`Pick: ${pick.choice}`);
    sql.push(`DELETE FROM reward_picks WHERE user_id = ${userId} AND puzzle_date = ${key}`);
  }
  for (const row of found.residents) {
    removes.push(`Signed resident: ${row.name}, ${row.rarity} (id ${row.id})`);
    sql.push(`DELETE FROM owned_residents WHERE id = ${row.id} AND user_id = ${userId} AND origin = ${key}`);
  }
  for (const row of found.delivery) keeps.push(`Permit Delivery ${row.id} (${row.opened ? 'opened' : 'unopened'}): stays, and the rung cannot give a second one`);
  sql.push(`DELETE FROM ladder_results WHERE ${where} AND rung = ${text(rung)}`);
  return { removes, keeps, sql: `${sql.join(';\n')};` };
}

async function run() {
  const args = process.argv.slice(2);
  const arg = (name) => args.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
  const where = args.includes('--local') ? '--local' : '--remote';
  const persistTo = arg('persist-to');
  const userId = parsePlayerId(arg('player') || '');
  const ids = JSON.parse(readFileSync(new URL(indexPath(), PUZZLES), 'utf8')).rungs.map((row) => row.id);
  const rung = Number.isInteger(userId) ? rungOf(userId, arg('rung') || '', ids) : null;
  if (!rung) {
    console.log('Usage: node tools/reset-rung.js --player=000-002 --rung=1 [--dry] [--local]');
    process.exitCode = 1;
    return;
  }
  console.log(`${formatPlayerId(userId)}, rung ${rung.number} on their Ladder (file ${rung.id})`);
  const found = {};
  for (const [name, sql] of Object.entries(readsFor(userId, rung.id))) found[name] = d1(`reset-${name}.sql`, oneLine(sql), where, persistTo, true)[0].results;
  const plan = resetPlan(userId, rung.id, found);
  if (plan.blocked) {
    console.log(`Nothing changed. ${plan.blocked}`);
    process.exitCode = 1;
    return;
  }
  console.log(['Removes:', ...plan.removes.map((line) => `  ${line}`), ...(plan.keeps.length > 0 ? ['Keeps:', ...plan.keeps.map((line) => `  ${line}`)] : [])].join('\n'));
  if (args.includes('--dry')) {
    console.log('Dry run: nothing changed.');
    return;
  }
  d1('reset-write.sql', plan.sql, where, persistTo);
  console.log('Done. The rung can be played and rolled again.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await run();
