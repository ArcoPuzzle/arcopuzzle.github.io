import { SANDBOX_SLOTS } from '../../js/config.js';
import { saveProblem } from '../../js/core/sandboxsaves.js';

// A player's kept Sandbox builds, one row per slot
export const slotOk = (slot) => Number.isInteger(slot) && slot >= 1 && slot <= SANDBOX_SLOTS;

export async function listSaves(db, userId) {
  const { results } = await db.prepare('SELECT slot, modules, saved FROM sandbox_saves WHERE user_id = ?1 ORDER BY slot').bind(userId).all();
  return results;
}

export async function readSlot(db, userId, slot) {
  const row = await db.prepare('SELECT data FROM sandbox_saves WHERE user_id = ?1 AND slot = ?2').bind(userId, slot).first();
  return row ? JSON.parse(row.data) : null;
}

// Stores a build over whatever the slot held; gives the problem, or null
export async function writeSlot(db, userId, slot, build, now) {
  const problem = saveProblem(build);
  if (problem) return problem;
  await db.prepare('INSERT INTO sandbox_saves (user_id, slot, data, modules, saved) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (user_id, slot) DO UPDATE SET data = excluded.data, modules = excluded.modules, saved = excluded.saved')
    .bind(userId, slot, JSON.stringify(build), build.modules.length, now).run();
  return null;
}

export const clearSlot = (db, userId, slot) => db.prepare('DELETE FROM sandbox_saves WHERE user_id = ?1 AND slot = ?2').bind(userId, slot).run();
