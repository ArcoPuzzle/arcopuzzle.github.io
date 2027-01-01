import { cleanPlan, ownedGroups, residentKey, ownedIdOf, starterSeed, filedScores, planEffects, planModules, planLayout, arcologyPuzzle, effectsSpec, onArcologyPlinth, coreCellOf, planSkinIds } from '../../js/core/arcology.js';
import { scoreArcologyLoose } from '../../js/core/puzzle.js';
import { extraBunks } from '../../js/core/specialeffects.js';
import { visitCounts, visitChance, visitorOf } from '../../js/core/santavisit.js';
import { festiveOf, isSpecial } from '../../js/core/festive.js';
import { perksOfRow } from '../../js/core/perks.js';
import { luckShares } from '../../js/core/rewards.js';
import { designOf } from '../../js/core/owned.js';
import { variantOf } from '../../js/core/collection.js';

export const ARCOLOGY_SQL = 'SELECT * FROM arcologies WHERE user_id = ?1';
export const NEW_ARCOLOGY_SQL = 'INSERT OR IGNORE INTO arcologies (user_id, seed, started, created) VALUES (?1, ?2, ?3, ?4)';
// Residents whose notice ran out leave at that midnight; run before any read, so status is never stale
export const LEAVING_SQL = "UPDATE owned_residents SET status = 'former', left_at = leaves_at WHERE user_id = ?1 AND leaves_at IS NOT NULL AND leaves_at <= ?2 AND status <> 'former'";
export const LIVE_RESIDENTS_SQL = "SELECT * FROM owned_residents WHERE user_id = ?1 AND status IN ('collection', 'arcology') ORDER BY acquired, id";
export const DESIGNS_SQL = "SELECT item_id, data FROM sync_items WHERE user_id = ?1 AND kind = 'collection' AND deleted = 0 AND item_id IN (SELECT value FROM json_each(?2))";

// New row values: seed from the player id and today's Eastern date
export const newArcology = (userId, date, now) => [userId, starterSeed(userId, date), date, now];

export const parsed = (text) => {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
};

// A stored plan without residents who have since left
export function livePlan(text, liveKeys) {
  const plan = cleanPlan(parsed(text));
  if (!plan) return null;
  plan.residents = Object.fromEntries(Object.entries(plan.residents).filter(([key]) => liveKeys.has(key)));
  return plan;
}

// The Arcology as the browser sees it; facts and verification stay on the server
// santasList: the filed plan has a Full Santa's Workshop
export function arcologyView(row, residentRows, santasList = false) {
  const live = new Set(residentRows.map((entry) => residentKey(entry.id)));
  const facts = parsed(row.facts) || {};
  // Each live resident's happiness score at the last filing, which sets their rent
  const scores = Object.fromEntries(Object.entries(filedScores(facts)).filter(([key]) => live.has(key)));
  // Residents whose last filing met every want, for the Landlord's condition
  const wantsMet = Object.entries(facts).filter(([key, entry]) => live.has(key) && entry && entry.wants === true).map(([key]) => key);
  // Dreams the last filing counted, so the browser can mark a newer one pending
  const dreamsMet = Object.entries(facts).filter(([key, entry]) => live.has(key) && entry && entry.dream === true).map(([key]) => key);
  return { seed: row.seed, started: row.started, draft: livePlan(row.draft, live), filed: livePlan(row.filed, live), draftSaved: row.draft_saved ?? null, filedAt: row.filed_at ?? null, scores, wantsMet, dreamsMet, helpSeen: !!row.help_seen, ...(santasList ? { santasList: true } : {}) };
}

// Saved designs a plan's skins name, as {id: design}
export function designsOf(rows) {
  const designs = {};
  for (const row of rows) {
    const variant = variantOf(parsed(row.data));
    if (variant) designs[row.item_id] = designOf(variant);
  }
  return designs;
}

// Owned groups with the plan's skins, and residents by plan key; rent's score from the last filing
export function filingContext(plan, pieceRows, residentRows, designs, factsText = null) {
  const groups = ownedGroups(pieceRows, plan.skins, designs);
  const previous = parsed(factsText) || {};
  const scores = filedScores(previous);
  const residents = Object.fromEntries(residentRows.map((row) => [residentKey(row.id), {
    rarity: row.rarity, status: row.status, temperament: row.temperament, notice: !!row.notice_at, score: scores[residentKey(row.id)] ?? null, perk: parsed(row.perk),
    perks: perksOfRow(row), graceUsed: !!row.grace_used, warned: !!row.warned, festive: (parsed(row.data) || {}).festive || null,
  }]));
  return { groups, residents, previous };
}

// What a plan's special modules give (Run B1), from the Worker's own score of its pieces, residents and lines; null without one
// A drawn line that breaks a rule carries nothing, so no claim from the browser is needed
export const planBonuses = (...given) => (planScore(...given) || {}).bonuses || null;
function planScore(plan, { groups, residents, previous }, residentRows, seed, floorRule) {
  if (!groups.some((group) => isSpecial(festiveOf(group.variant)) && plan.pieces.some((piece) => piece.key === group.key))) return null;
  const records = residentRows.filter((row) => plan.residents[residentKey(row.id)] !== undefined).map((row) => ({ ...parsed(row.data), rarity: row.rarity, id: residentKey(row.id) }));
  const wantsMet = Object.keys(previous).filter((key) => previous[key] && previous[key].wants === true);
  const puzzle = arcologyPuzzle({ seed, groups, residents: records, effects: effectsSpec(groups, residents, wantsMet), floorRule, ...(coreCellOf(plan) ? { core: plan.core } : {}) });
  try {
    return onArcologyPlinth(() => scoreArcologyLoose(puzzle, planLayout(plan)));
  } catch (error) {
    // A plan that cannot be scored pays no special rent and never stops a submit
    console.error(JSON.stringify({ event: 'special-score', error: String(error && error.message) }));
    return null;
  }
}

// The filed plan with the residents still living in it
const filedPlan = (row, residentRows, now) => (row ? livePlan(row.filed, new Set(residentRows.filter((entry) => entry.status === 'arcology' && (!entry.leaves_at || entry.leaves_at > now)).map((entry) => residentKey(entry.id)))) : null);

// Santa's list: the filed Arcology has a Full Santa's Workshop; its set is looked for first, so only a player who has it pays for a score
export function onSantasList(row, residentRows, pieceRows, designs, now, floorRule) {
  const plan = filedPlan(row, residentRows, now);
  if (!plan || !pieceRows.some((piece) => piece.festive === 'workshop')) return false;
  const context = filingContext(plan, pieceRows, residentRows, designs, row.facts);
  const modules = planModules(plan, context.groups);
  const byId = new Map(modules.map((instance) => [instance.id, instance]));
  const people = Object.entries(plan.residents).filter(([key, home]) => context.residents[key] && byId.has(home)).map(([key, home]) => ({ at: byId.get(home), festive: context.residents[key].festive }));
  if (Object.keys(extraBunks(modules, people)).length === 0) return false;
  const bonuses = planBonuses(plan, context, residentRows, row.seed, floorRule);
  return !!bonuses && bonuses.santasList;
}

// Who may visit on a rung and the chance, from the filed plan; null once both have joined
// The plan is scored only for a player whose Workshop stands in it
export function visitNow(row, residentRows, pieceRows, designs, now, floorRule, owned) {
  const kind = visitorOf(owned);
  if (!kind) return null;
  const plan = filedPlan(row, residentRows, now);
  if (!plan) return visitChance(kind, visitCounts({}));
  const context = filingContext(plan, pieceRows, residentRows, designs, row.facts);
  const variants = Object.fromEntries(context.groups.map((group) => [group.key, group.variant]));
  const shops = new Set(context.groups.filter((group) => festiveOf(group.variant) === 'workshop').map((group) => group.key));
  const score = plan.pieces.some((piece) => shops.has(piece.key)) ? planScore(plan, context, residentRows, row.seed, floorRule) : null;
  const levels = ((score && score.specials) || []).filter((special) => special.fv === 'workshop').map((special) => special.level);
  const level = ['full', 'running', 'placed'].find((step) => levels.includes(step)) || null;
  return visitChance(kind, visitCounts({ plan, variants, residents: context.residents, level }));
}

// Arcology luck for the Daily offers: deployed residents under the filed plans, not yet gone
export function arcologyLuck(row, residentRows, pieceRows, designs, now, floorRule, frost = false) {
  const plan = filedPlan(row, residentRows, now);
  if (!plan || Object.keys(plan.residents).length === 0) return null;
  const context = filingContext(plan, pieceRows, residentRows, designs, row.facts);
  const luck = planEffects(plan, context.groups, context.residents, context.previous, { floorRule, frost }).luck;
  return luck.offer + luck.school + luck.delivery + luck.odds > 0 ? luckShares(luck) : null;
}

// Residents whose filing claims a home clear of clutter, and who do hate Cable clutter
export function tidiedOf(claims, residentRows) {
  const haters = residentRows.filter((row) => ((parsed(row.data) || {}).hates || []).some((hate) => hate.id === 'cables')).map((row) => residentKey(row.id));
  return new Set(haters.filter((key) => claims[key] && claims[key].tidy === true));
}

// Ids of the residents in a key list, as whole numbers for SQL
export const idsOf = (keys) => keys.map(ownedIdOf).filter(Number.isInteger);

// The Core stays where it was first stored; only an Arcology from before the Core may gain one
export function coreKept(plan, row) {
  const stored = coreCellOf(cleanPlan(parsed(row && row.draft))) || coreCellOf(cleanPlan(parsed(row && row.filed)));
  return !stored || (Array.isArray(plan.core) && plan.core[0] === stored[0] && plan.core[1] === stored[1]);
}

// Saved design ids a stored plan's skins name
export function skinIdsOf(row) {
  const plan = row ? cleanPlan(parsed(row.filed)) : null;
  return plan ? planSkinIds(plan) : [];
}
