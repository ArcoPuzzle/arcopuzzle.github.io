import { SANDBOX_SAVE_BYTES } from '../../js/config.js';
import { slotOk, listSaves, readSlot, writeSlot, clearSlot } from './sandbox.js';
import {
  SITE_ORIGINS, LOCAL_ORIGIN, MAX_BODY_BYTES, MAX_LAYOUT_BYTES, PASSWORD_MIN, PASSWORD_MAX,
  SESSION_DAYS, DAY_MS, LEADERBOARD_TOP, VERIFIED, RESCORE_SETTING, RESCORE_MODES, PUZZLE_CACHE_S, RENAME_WAIT_MS,
  SYNC_KINDS, SYNC_BODY_BYTES, SYNC_TOMBSTONE_DAYS, SHOWCASE_MAX, ALL_TIME_BOARDS, PASSWORD_TICKET_MS, AVATAR_NAME_MAX, AVATAR_LOOKS_MAX, FRAMED_RARITIES,
  FRIENDS_MAX, BOARD_OFFSET_MAX, RELEASE_BADGE, RELEASE_BADGE_UNTIL, MAKEOVER_BADGE, FROST_BADGE, MAKEOVER_CLOSED, RECOVER_TICKET_MS,
  FEEDBACK_MAX, FEEDBACK_KINDS, FEEDBACK_TAB, FEEDBACK_VERSION, ERROR_KIND, OWNED_CAPS, ARCOLOGY_PLAN_BYTES, ARCOLOGY_OWNED_PRICE,
} from './config.js';
import { rollRewards, rewardView, cleanHappiness, DELIVERY_CHOICE } from '../../js/core/rewards.js';
import { SHORT_RESIDENTS_SQL, SHORT_UNHOUSED_SQL, HOUSED_RESIDENTS_SQL, FORMER_COUNT_SQL, FORMER_PAGE_SQL, WRAPPERS_SQL, residentsByIdSql, byAge, shortResidentView, NEIGHBOUR_POOL_SQL, OWNED_RESIDENTS_SQL, OWNED_PIECES_SQL, OPEN_DELIVERIES_SQL, OWNED_COUNTS_SQL, INSERT_RESIDENT_SQL, GRANT_DELIVERY_SQL, DELIVERY_OF_SQL, DELIVERY_ROW_SQL, MOVE_IN_SQL, HELD, INSERT_PIECE_SQL, ownedResidentView, pieceView, deliveryView, offerRecords, offerRow, rewardOrigin, frostOrigin, frostResidentRow, UNIQUE_OWNED_SQL, uniqueOwned, FROST_RESIDENT_OF_SQL, SEED_PACKET_SQL, SEED_KNOWN_SQL } from './owned.js';
import { withFestivePiece, festivePlaced, frostRolls, rollingTreat, treatNeedsSupply } from '../../js/core/festivedaily.js';
import { festiveFits, festiveModule, eventKindOf } from '../../js/core/festive.js';
import { WINTER_SEED_IDS } from '../../js/core/crops.js';
import { layoutHomeFamily } from '../../js/core/puzzlehome.js';
import { neighbourPool } from '../../js/core/nextto.js';
import { newSalt, newToken, hashPassword, checkPassword, tokenKey, passwordTicket, ticketOk, newRecoveryCode, recoverTicket, recoverTicketOk } from './auth.js';
import { normalizeRecovery, groupRecovery } from '../../js/core/recovery.js';
import { residentKey, cleanPlan, cleanFacts, planProblems, filingOutcome, capacityOf, basicPieces, skinsOk, pieceSkinsOk, planSkinIds, ownedGroups, keptSkins, wearsKeptSkin, makeoverPlaced, withoutLegacy, newLooksKept } from '../../js/core/arcology.js';
import { oldPorts } from '../../js/core/portmigrate.js';
import { ARCOLOGY_SQL, NEW_ARCOLOGY_SQL, LEAVING_SQL, LIVE_RESIDENTS_SQL, DESIGNS_SQL, parsed, newArcology, arcologyView, designsOf, filingContext, tidiedOf, idsOf, arcologyLuck, planBonuses, onSantasList, visitNow, skinIdsOf, coreKept } from './arcology.js';
import { DISCOVERIES_SQL, FOUND_SQL, MISSED_SQL, cropsView, gardenCheck, storedPlan, claimOutcome, lockSeedlings } from './farming.js';
import { stampGardens } from '../../js/core/garden.js';
import { allowAttempt, pruneLimits } from './ratelimit.js';
import { lightProblems, rescoreDaily } from './checks.js';
import { planSync, itemView, SYNCED_ROW_SQL } from './sync.js';
import { ADD_RESULT_SQL, rebuildStatsSql, STATS_SQL, RECENT_SQL, BADGES_SQL, badgesJsonSql, boardStatements, BOARD_TOP, statsView, orderBadges, firstBadge, showcaseBadges, avatarOf, badgeStyle, boardView, releaseOpen, GRANT_BADGE_SQL, badgeAllowed } from './stats.js';
import { formatPlayerId, parsePlayerId } from '../../js/core/playerid.js';
import { isAdmin, seenDue, SEEN_SQL, ACTIVE_DAY_SQL, overview, players, player } from './admin.js';
import { PUZZLE_BASE_HEADER, OLD_FLOOR_SETTING, FROST_LINE_SETTING, FROST_PREVIEW_SETTING, FROST_LINE_ON, FROST_LINE_AUTO, FROST_LINE, LADDER, SNOW_MACHINE, DESK_ITEMS, HOLIDAY_SPIRIT, OWNED_PAGE, deskSetting } from '../../js/config.js';
import { ladderRolls, ladderKey, isLadderKey, LADDER_KEY, isSpecialChoice, specialPickKey } from '../../js/core/ladderrewards.js';
import { VISIT_ORIGIN } from '../../js/core/santavisit.js';
import { withoutWeather, rungFlakes, coverLocked } from '../../js/core/ladder.js';
import { LADDER_DONE_SQL, LADDER_ROW_SQL, LADDER_FIRST_SQL, LADDER_BEST_SQL, SNOWFLAKES_ADD_SQL, SNOWFLAKES_SQL, poolIds, parseRung, accountLadder, rungOpen, rescoreRung, indexPath, rungPath, RUNG_ID_TEXT, rungSpecials } from './ladder.js';
import { frostSwitch, frostMode, frostStarted, eventView, frostPhase, PHASES } from '../../js/core/frostline.js';
import { lineOf, orderProblem, orderContents, balanceOf } from '../../js/core/exchange.js';
import { giftTagCount, wrapperTags, postOfficePlaced, sendProblem, giftRoll, giftOrigin } from '../../js/core/gifts.js';
import { perksOfRow } from '../../js/core/perks.js';
import { ORDER_SQL, SPEND_SQL, ORDER_PIECE_SQL, ORDER_SEED_SQL, ORDER_OF_SQL, TAGS_BOUGHT_SQL, SNOW_MACHINE_OWNED_SQL, SEEDS_KNOWN_SQL, GIFT_SEND_SQL, GIFTS_SENT_SQL, GIFTS_RECEIVED_SQL, GIFT_ROW_SQL, GIFT_OPENED_SQL, GIFTS_NOTED_SQL, USER_BY_ID_SQL, USER_BY_NAME_SQL, receivedView, sentView } from './exchange.js';
import { normalizeCode, codeProblem, rewardsOf, rollPromo, promoOrigin, isCoreSkin, CODE_TEXT, SOURCE_PROMO } from '../../js/core/promo.js';
import { CODE_ROW_SQL, CLAIMED_SQL, CLAIM_SQL, CLAIM_RESULT_SQL, PROMO_PIECE_SQL, CORE_SKIN_SQL, CORE_SKINS_SQL, coreSkinView } from './promo.js';
import { floorRuleOn } from '../../js/core/residents.js';
import { usernameProblem, newNameProblem, usernameKey } from '../../js/core/username.js';
import { cleanChoice, needsSignature } from '../../js/core/playersign.js';
import { easternDate, dailyId, parsePuzzle, rankedDailyDate, easternMidnightAfter } from '../../js/core/daily.js';

const DUMMY_SALT = '00000000000000000000000000000000'; // hashed for unknown names, keeps timing even
const DUMMY_HASH = 'pbkdf2-sha256$10000$00'; // never matches

class Refusal extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

// CORS headers for an allowed origin, else none
function corsFor(request) {
  const origin = request.headers.get('Origin');
  if (!origin || (!SITE_ORIGINS.includes(origin) && !LOCAL_ORIGIN.test(origin))) return {};
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': `Content-Type, Authorization, ${PUZZLE_BASE_HEADER}`, 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}

const reply = (body, status, cors) => Response.json(body, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });

async function readBody(request, limit = MAX_BODY_BYTES) {
  const text = await request.text();
  if (text.length > limit) throw new Refusal(413, 'too-large');
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object') return body;
  } catch {
    // falls through to the refusal
  }
  throw new Refusal(400, 'bad-json');
}

const addressOf = (request) => request.headers.get('CF-Connecting-IP') || 'local';
const TEST_NOON_UTC = 'T17:00:00Z'; // pinned test date reads as midday Eastern
const nowOf = (env) => new Date(env.TEST_NOW ? Number(env.TEST_NOW) : env.TEST_DATE ? Date.parse(env.TEST_DATE + TEST_NOON_UTC) : Date.now());
const today = (env) => easternDate(nowOf(env));
const dayBefore = (date) => new Date(Date.parse(date + 'T00:00:00Z') - DAY_MS).toISOString().slice(0, 10);

function pepperOf(env) {
  if (!env.PASSWORD_PEPPER) throw new Refusal(500, 'not-set-up');
  return env.PASSWORD_PEPPER;
}

// Public view of a user row
// Frost Line switch: the Worker setting, read on every request; auto turns on with the start day
export const frostOn = (env) => frostSwitch(env[FROST_LINE_SETTING], today(env));
// The event's day: today, or the start day for a preview account before it
const eventDay = (env) => env.PREVIEW_DAY || today(env);
const phaseNow = (env) => frostPhase(eventDay(env), frostOn(env));
// The event runs today: switch on and inside its dates
export const frostLiveToday = (env) => phaseNow(env) === PHASES.live;

// Player ids in a Worker setting, split by commas or spaces
const listedIds = (value) => new Set(String(value ?? '').split(/[\s,]+/).map(parsePlayerId).filter(Number.isInteger));
// Preview accounts (Run L1B): the event is open for them now, real and saved, whatever FROST_LINE says
export const previewListed = (env, userId) => listedIds(env[FROST_PREVIEW_SETTING]).has(userId);
const previewing = (env, user) => !!user && phaseNow(env) === PHASES.off && previewListed(env, user.id);
export function eventEnv(env, user) {
  if (!previewing(env, user)) return env;
  const day = today(env);
  return { ...env, [FROST_LINE_SETTING]: FROST_LINE_ON, PREVIEW_DAY: day < FROST_LINE.start ? FROST_LINE.start : day };
}

// Accounts on the old floor rule: Worker setting of player ids; floorRuleOn ends it at OLD_FLOOR_UNTIL
export const oldFloorIds = (env) => listedIds(env[OLD_FLOOR_SETTING]);
export const oldFloorListed = (env, userId) => oldFloorIds(env).has(userId);
// Floor rule for an account's Arcology today
export const arcologyFloorRule = (env, userId) => floorRuleOn(oldFloorListed(env, userId), today(env));

const userView = (row, env = {}) => ({ id: row.id, playerId: formatPlayerId(row.id), username: row.username, avatar: row.avatar ? JSON.parse(row.avatar) : null, created: row.created, renameAfter: row.username_changed ? row.username_changed + RENAME_WAIT_MS : 0, hasRecovery: !!row.recovery_hash, tutorialSeen: !!row.tutorial_seen, settings: settingsOf(row.settings), signature: row.signature ? JSON.parse(row.signature) : null, signPrompt: needsSignature(row), oldFloor: oldFloorListed(env, row.id) });

// Ticket to make a first recovery code
const recoveryOffer = async (row, pepper) => (row.recovery_hash ? {} : { recoveryTicket: await passwordTicket(row, Date.now() + PASSWORD_TICKET_MS, pepper) });

function bearer(request) {
  const header = request.headers.get('Authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7) : '';
}

// Signed in user from the bearer token, or null
async function sessionUser(request, env) {
  const token = bearer(request);
  if (!token) return null;
  const row = await env.DB.prepare('SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ?1 AND sessions.expires > ?2')
    .bind(await tokenKey(token), Date.now()).first();
  if (row) await markSeen(env, row);
  return row || null;
}

// Last seen and today's activity, at most once per step; never blocks a request
async function markSeen(env, row) {
  const now = nowOf(env).getTime();
  if (!seenDue(row, now)) return;
  try {
    await env.DB.batch([env.DB.prepare(SEEN_SQL).bind(row.id, now), env.DB.prepare(ACTIVE_DAY_SQL).bind(row.id, today(env))]);
    row.last_seen = now;
  } catch (error) {
    console.error(error);
  }
}

async function needUser(request, env) {
  const user = await sessionUser(request, env);
  if (!user) throw new Refusal(401, 'signed-out');
  return user;
}

// New session row; the token goes back once
async function startSession(env, userId) {
  const token = newToken();
  const expires = Date.now() + SESSION_DAYS * DAY_MS;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?1 AND expires <= ?2').bind(userId, Date.now()),
    env.DB.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?1, ?2, ?3)').bind(await tokenKey(token), userId, expires),
  ]);
  await markSeen(env, { id: userId, last_seen: null });
  return { token, expires };
}

// A new username at sign up or rename: the shared word filter, then the shape
function checkUsername(username) {
  const problem = newNameProblem(username);
  if (problem) throw new Refusal(400, problem);
}

function checkNewPassword(password) {
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) throw new Refusal(400, 'bad-password');
}

function credentials(body) {
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  return { username, password };
}

async function signUp(request, env) {
  const body = await readBody(request);
  const pepper = pepperOf(env);
  if (!(await allowAttempt(env.DB, 'signup', addressOf(request)))) throw new Refusal(429, 'too-many');
  const { username, password } = credentials(body);
  checkUsername(username);
  checkNewPassword(password);
  const taken = await env.DB.prepare('SELECT id FROM users WHERE username_key = ?1').bind(usernameKey(username)).first();
  if (taken) throw new Refusal(409, 'username-taken');
  const salt = newSalt();
  const hash = await hashPassword(password, salt, pepper);
  let row;
  try {
    row = await env.DB.prepare('INSERT INTO users (username, username_key, salt, password_hash, avatar, created) VALUES (?1, ?2, ?3, ?4, NULL, ?5) RETURNING *')
      .bind(username, usernameKey(username), salt, hash, nowOf(env).getTime()).first();
  } catch {
    throw new Refusal(409, 'username-taken');
  }
  // Players who join in the release window get the Groundbreaker badge
  if (releaseOpen(env.TEST_RELEASE_UNTIL ?? RELEASE_BADGE_UNTIL, today(env)) && badgeAllowed(RELEASE_BADGE, row.id)) await env.DB.prepare(GRANT_BADGE_SQL).bind(row.id, nowOf(env).getTime(), RELEASE_BADGE).run();
  await pruneLimits(env.DB);
  return { status: 201, body: { ...(await startSession(env, row.id)), user: userView(row, env), ...(await recoveryOffer(row, pepper)) } };
}

async function signIn(request, env) {
  const body = await readBody(request);
  const pepper = pepperOf(env);
  if (!(await allowAttempt(env.DB, 'signin', addressOf(request)))) throw new Refusal(429, 'too-many');
  const { username, password } = credentials(body);
  const row = usernameProblem(username) ? null : await env.DB.prepare('SELECT * FROM users WHERE username_key = ?1').bind(usernameKey(username)).first();
  const ok = await checkPassword(password.slice(0, PASSWORD_MAX), row ? row.salt : DUMMY_SALT, row ? row.password_hash : DUMMY_HASH, pepper);
  if (!row || !ok) throw new Refusal(401, 'wrong-login');
  return { status: 200, body: { ...(await startSession(env, row.id)), user: userView(row, env), ...(await recoveryOffer(row, pepper)) } };
}

// New recovery code for a password ticket, stored hashed
async function newRecovery(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  const pepper = pepperOf(env);
  if (!(await ticketOk(user, body.ticket, pepper))) throw new Refusal(401, 'bad-ticket');
  const code = newRecoveryCode();
  const salt = newSalt();
  const hash = await hashPassword(code, salt, pepper);
  await env.DB.prepare('UPDATE users SET recovery_salt = ?1, recovery_hash = ?2 WHERE id = ?3').bind(salt, hash, user.id).run();
  return { status: 200, body: { code: groupRecovery(code) } };
}

// Forgot password, step one: the code buys a ticket
async function checkRecovery(request, env) {
  const body = await readBody(request);
  const pepper = pepperOf(env);
  if (!(await allowAttempt(env.DB, 'recover', addressOf(request)))) throw new Refusal(429, 'too-many');
  const { username } = credentials(body);
  const code = normalizeRecovery(body.code);
  const row = usernameProblem(username) ? null : await env.DB.prepare('SELECT * FROM users WHERE username_key = ?1').bind(usernameKey(username)).first();
  const known = row && row.recovery_hash;
  const ok = await checkPassword(code, known ? row.recovery_salt : DUMMY_SALT, known ? row.recovery_hash : DUMMY_HASH, pepper);
  if (!known || !code || !ok) throw new Refusal(401, 'wrong-recovery');
  return { status: 200, body: { ticket: await recoverTicket(row, Date.now() + RECOVER_TICKET_MS, pepper) } };
}

// Step two: new password, code burned, sessions ended
async function recoverAccount(request, env) {
  const body = await readBody(request);
  const pepper = pepperOf(env);
  const { username } = credentials(body);
  const next = typeof body.password === 'string' ? body.password : '';
  const row = usernameProblem(username) ? null : await env.DB.prepare('SELECT * FROM users WHERE username_key = ?1').bind(usernameKey(username)).first();
  if (!row || !(await recoverTicketOk(row, body.ticket, pepper))) throw new Refusal(401, 'bad-ticket');
  checkNewPassword(next);
  const salt = newSalt();
  const hash = await hashPassword(next, salt, pepper);
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET salt = ?1, password_hash = ?2, recovery_salt = NULL, recovery_hash = NULL WHERE id = ?3').bind(salt, hash, row.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(row.id),
  ]);
  const fresh = { ...row, salt, password_hash: hash, recovery_salt: null, recovery_hash: null };
  return { status: 200, body: { ...(await startSession(env, row.id)), user: userView(fresh, env), ...(await recoveryOffer(fresh, pepper)) } };
}

async function signOut(request, env) {
  const token = bearer(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?1').bind(await tokenKey(token)).run();
  return { status: 200, body: { ok: true } };
}

// New username at most once a day; the old one is free at once
async function changeUsername(request, env) {
  const user = await needUser(request, env);
  const { username } = credentials(await readBody(request));
  const now = Date.now();
  if (user.username_changed && now < user.username_changed + RENAME_WAIT_MS) throw new Refusal(429, 'rename-too-soon');
  checkUsername(username);
  const taken = await env.DB.prepare('SELECT id FROM users WHERE username_key = ?1 AND id <> ?2').bind(usernameKey(username), user.id).first();
  if (taken) throw new Refusal(409, 'username-taken');
  let row;
  try {
    row = await env.DB.prepare('UPDATE users SET username = ?1, username_key = ?2, username_changed = ?3 WHERE id = ?4 RETURNING *').bind(username, usernameKey(username), now, user.id).first();
  } catch {
    throw new Refusal(409, 'username-taken');
  }
  return { status: 200, body: { user: userView(row, env) } };
}

// Password change step one: buys a ticket
async function checkCurrentPassword(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  const pepper = pepperOf(env);
  if (!(await allowAttempt(env.DB, 'signin', addressOf(request)))) throw new Refusal(429, 'too-many');
  const current = typeof body.password === 'string' ? body.password.slice(0, PASSWORD_MAX) : '';
  if (!(await checkPassword(current, user.salt, user.password_hash, pepper))) throw new Refusal(401, 'wrong-password');
  return { status: 200, body: { ticket: await passwordTicket(user, Date.now() + PASSWORD_TICKET_MS, pepper) } };
}

// Step two: a live ticket and the new password; every other session ends
async function changePassword(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  const pepper = pepperOf(env);
  const next = typeof body.next === 'string' ? body.next : '';
  if (!(await ticketOk(user, body.ticket, pepper))) throw new Refusal(401, 'bad-ticket');
  checkNewPassword(next);
  const salt = newSalt();
  const hash = await hashPassword(next, salt, pepper);
  const keep = await tokenKey(bearer(request));
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET salt = ?1, password_hash = ?2 WHERE id = ?3').bind(salt, hash, user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?1 AND token <> ?2').bind(user.id, keep),
  ]);
  return { status: 200, body: { ok: true } };
}

async function deleteAccount(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  if (!(await allowAttempt(env.DB, 'signin', addressOf(request)))) throw new Refusal(429, 'too-many');
  const password = typeof body.password === 'string' ? body.password.slice(0, PASSWORD_MAX) : '';
  if (!(await checkPassword(password, user.salt, user.password_hash, pepperOf(env)))) throw new Refusal(401, 'wrong-password');
  // One batch, so a failure leaves nothing half deleted
  await env.DB.batch([
    env.DB.prepare('DELETE FROM stats_overrides WHERE result_id IN (SELECT id FROM results WHERE user_id = ?1)').bind(user.id),
    ...['sessions', 'results', 'user_stats', 'sync_items', 'user_badges', 'owned_residents', 'owned_pieces', 'deliveries', 'daily_rewards', 'reward_picks', 'arcologies', 'crop_discoveries', 'ladder_results', 'snowflakes', 'exchange_orders', 'activity_days', 'promo_claims', 'sandbox_saves', 'owned_core_skins', 'users'].map((table) =>
      env.DB.prepare(`DELETE FROM ${table} WHERE ${table === 'users' ? 'id' : 'user_id'} = ?1`).bind(user.id)),
    env.DB.prepare('DELETE FROM friends WHERE user_id = ?1 OR friend_id = ?1').bind(user.id),
    env.DB.prepare('DELETE FROM gifts WHERE sender_id = ?1 OR receiver_id = ?1').bind(user.id),
    env.DB.prepare('UPDATE feedback SET user_id = NULL WHERE user_id = ?1').bind(user.id),
  ]);
  return { status: 200, body: { ok: true } };
}

// How to play seen on the account
// Game settings on the account: known names only, each true or false
const ACCOUNT_SETTINGS = ['onscreenControls', 'firstDailySeen', 'snowflakesSeen', ...DESK_ITEMS.map(deskSetting)]; // settings the account keeps
function settingsOf(text) {
  try {
    const stored = text ? JSON.parse(text) : {};
    return Object.fromEntries(ACCOUNT_SETTINGS.filter((name) => typeof stored[name] === 'boolean').map((name) => [name, stored[name]]));
  } catch {
    return {};
  }
}
async function saveSettings(request, env) {
  const user = await needUser(request, env);
  const { settings } = await readBody(request);
  if (!settings || typeof settings !== 'object' || Object.entries(settings).some(([name, value]) => !ACCOUNT_SETTINGS.includes(name) || typeof value !== 'boolean')) return { status: 400, body: { error: 'bad-settings' } };
  const current = await env.DB.prepare('SELECT settings FROM users WHERE id = ?1').bind(user.id).first();
  const next = { ...settingsOf(current && current.settings), ...settings };
  const row = await env.DB.prepare('UPDATE users SET settings = ?1 WHERE id = ?2 RETURNING *').bind(JSON.stringify(next), user.id).first();
  return { status: 200, body: { user: userView(row, env) } };
}

// The player's signature, picked once and kept for good
async function saveSignature(request, env) {
  const user = await needUser(request, env);
  const { signature } = await readBody(request);
  const choice = cleanChoice(signature, user.username);
  if (!choice) return { status: 400, body: { error: 'bad-signature' } };
  if (!needsSignature(user)) return { status: 409, body: { error: 'signature-kept' } };
  const row = await env.DB.prepare('UPDATE users SET signature = ?1 WHERE id = ?2 AND signature IS NULL RETURNING *').bind(JSON.stringify(choice), user.id).first();
  if (!row) return { status: 409, body: { error: 'signature-kept' } };
  return { status: 200, body: { user: userView(row, env) } };
}

async function tutorialSeen(request, env) {
  const user = await needUser(request, env);
  const row = await env.DB.prepare('UPDATE users SET tutorial_seen = 1 WHERE id = ?1 RETURNING *').bind(user.id).first();
  return { status: 200, body: { user: userView(row, env) } };
}

// A bug report, idea or error report; signed in or not, rate limited per address
async function sendFeedback(request, env) {
  const body = await readBody(request);
  const automatic = body.kind === ERROR_KIND;
  // Error reports count apart, so they never use up a player's reports
  if (!(await allowAttempt(env.DB, automatic ? ERROR_KIND : 'feedback', addressOf(request)))) throw new Refusal(429, 'too-many');
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > FEEDBACK_MAX) throw new Refusal(400, 'bad-feedback');
  if (!FEEDBACK_KINDS.includes(body.kind)) throw new Refusal(400, 'bad-feedback');
  const tab = typeof body.tab === 'string' && FEEDBACK_TAB.test(body.tab) ? body.tab : 'unknown';
  const version = typeof body.version === 'string' && FEEDBACK_VERSION.test(body.version) ? body.version : 'unknown';
  const user = automatic ? null : await sessionUser(request, env);
  await env.DB.prepare('INSERT INTO feedback (user_id, kind, body, tab, version, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
    .bind(user ? user.id : null, body.kind, text, tab, version, Date.now()).run();
  return { status: 201, body: { ok: true } };
}

// Dev only: a local page's own daily folder, so any local server and port works
export function localPuzzleBase(request, env) {
  if (env.LOCAL_PUZZLES !== '1') return null;
  try {
    const url = new URL(request.headers.get(PUZZLE_BASE_HEADER) || '');
    return LOCAL_ORIGIN.test(url.origin) && url.pathname.endsWith('/puzzles/') && !url.search && !url.hash ? url.href : null;
  } catch {
    return null;
  }
}

// A file under puzzles/ from the site, cached at the edge, or null
// The old address answers until the move; a last uncached try passes a kept 404
export async function loadSiteFile(env, path, request) {
  const local = localPuzzleBase(request, env);
  const cached = { cf: { cacheTtl: PUZZLE_CACHE_S, cacheEverything: true } };
  const tries = [[`${local || env.PUZZLE_BASE}${path}`, cached]];
  if (!local && env.PUZZLE_BASE_OLD) tries.push([`${env.PUZZLE_BASE_OLD}${path}`, cached], [`${env.PUZZLE_BASE}${path}?fresh`, {}]);
  for (const [url, options] of tries) {
    const response = await fetch(url, options);
    if (response.ok) return response.text();
  }
  return null;
}

// Today's daily file
async function loadPuzzle(env, date, request) {
  const text = await loadSiteFile(env, `${date}.json`, request);
  if (text === null) return null;
  // While the switch is on, a Frost Line Daily carries its milk or cookies, as the browser's does
  return withFestivePiece(parsePuzzle(text), frostOn(env));
}

const rescoreMode = (env) => (Object.values(RESCORE_MODES).includes(env[RESCORE_SETTING]) ? env[RESCORE_SETTING] : RESCORE_MODES.store);

// The score a Daily submit stores: the Worker's own unless RESCORE_SUBMITS says log or off; a difference is logged
function rescoredSubmit(env, user, puzzle, layout, date, claimed) {
  const mode = rescoreMode(env);
  const sent = { ...claimed, verified: VERIFIED.unchecked, claimed: false };
  if (mode === RESCORE_MODES.off) return sent;
  const own = rescoreDaily(puzzle, layout, date, oldFloorListed(env, user.id), claimed);
  if (!own.scored) return sent;
  if (!own.valid || own.differs) console.log(JSON.stringify({ event: 'daily-rescore', user: user.id, puzzle: puzzle.id, claimed, own: own.valid ? { points: own.points, percent: own.percent } : null, reason: own.valid ? 'score-differs' : own.reason, floorRule: own.floorRule, mode }));
  if (mode === RESCORE_MODES.log) return sent;
  if (!own.valid) throw new Refusal(400, own.reason);
  return { points: own.points, percent: own.percent, verified: VERIFIED.match, claimed: true, treat: own.treat || null };
}

async function submit(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  const body = await readBody(request);
  const { puzzleId, layout, points, percent, happiness } = body;
  const layoutText = JSON.stringify(layout ?? null);
  if (layoutText.length > MAX_LAYOUT_BYTES) throw new Refusal(413, 'too-large');
  if (!Number.isInteger(points) || !Number.isInteger(percent)) throw new Refusal(400, 'bad-score');
  // Today's Daily, or yesterday's just after midnight
  const date = rankedDailyDate(puzzleId, nowOf(env));
  if (!date) throw new Refusal(400, 'not-today');
  const puzzle = await loadPuzzle(env, date, request);
  if (!puzzle || puzzle.id !== puzzleId) throw new Refusal(404, 'no-puzzle');
  const problems = lightProblems(puzzle, layout, { points, percent });
  if (problems.length > 0) throw new Refusal(400, problems[0]);
  const kept = rescoredSubmit(env, user, puzzle, layout, date, { points, percent });
  // Rewards roll here, once, from a stored seed; the browser only reports happiness
  const now = nowOf(env);
  const seed = env.TEST_REWARD_SEED ? Number(env.TEST_REWARD_SEED) : crypto.getRandomValues(new Uint32Array(1))[0];
  const cleanHappy = cleanHappiness(happiness, puzzle, layout);
  // Arcology luck perks join the offer maths; the Daily's score is untouched
  const [arcologyRow, arcologyResidents, arcologyPieces, santa] = await env.DB.batch([
    env.DB.prepare(ARCOLOGY_SQL).bind(user.id),
    env.DB.prepare(HOUSED_RESIDENTS_SQL).bind(user.id),
    env.DB.prepare(OWNED_PIECES_SQL).bind(user.id),
    env.DB.prepare(UNIQUE_OWNED_SQL).bind(user.id),
  ]);
  const skinIds = skinIdsOf(arcologyRow.results[0]);
  const designRows = skinIds.length > 0 ? (await env.DB.prepare(DESIGNS_SQL).bind(user.id, JSON.stringify(skinIds)).all()).results : [];
  const filed = [arcologyRow.results[0], arcologyResidents.results, arcologyPieces.results, designsOf(designRows), now.getTime(), arcologyFloorRule(env, user.id)];
  // Holiday spirit: everyone's until the Frost Line closes, then only Santa's list keeps it
  const listed = frostStarted(today(env)) && !ladderOpenNow(env) && onSantasList(...filed);
  const luck = arcologyLuck(...filed, ladderOpenNow(env));
  const rolls = rollRewards({ residents: puzzle.residents, happiness: cleanHappy, percent: kept.percent, seed, luck, santasList: listed, ...(listed || ladderOpenNow(env) ? { spirit: HOLIDAY_SPIRIT, deliverySpirit: HOLIDAY_SPIRIT } : {}) });
  // Milk or cookies placed: one extra festive roll on top, from the same stored seed
  const festive = frostOn(env) ? festivePlaced(puzzle, layout) : null;
  // From Run P1's date only a fully supplied piece rolls: the Worker's own look, or the browser's word while re-scoring is off, like the score
  const told = rescoreMode(env) === RESCORE_MODES.off && typeof body.supplied === 'boolean' ? { supplied: body.supplied } : null;
  const treat = festive && treatNeedsSupply(date) ? kept.treat || told || rescoreDaily(puzzle, layout, date, oldFloorListed(env, user.id), { points, percent }).treat : null;
  const rolling = rollingTreat(festive, date, !!treat && treat.supplied);
  if (rolling) rolls.frost = frostRolls(rolling, seed, { owned: uniqueOwned(santa) });
  else if (festive) rolls.dry = festive;
  const expires = easternMidnightAfter(now);
  // Result, stats row and reward in one batch, so all land or none
  try {
    const [stored] = await env.DB.batch([
      env.DB.prepare('INSERT INTO results (user_id, puzzle_id, puzzle_date, points, percent, layout, submitted, verified, ranked, claimed_points, claimed_percent) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 1, ?9, ?10) RETURNING id')
        .bind(user.id, puzzleId, date, kept.points, kept.percent, layoutText, Date.now(), kept.verified, kept.claimed ? points : null, kept.claimed ? percent : null),
      // A late result for yesterday rebuilds the row, so the streak stays in date order
      ...(date === today(env) ? [env.DB.prepare(ADD_RESULT_SQL).bind(user.id, date, kept.percent, dayBefore(date))] : rebuildStatsSql([user.id]).split(';\n').map((sql) => env.DB.prepare(sql))),
      env.DB.prepare('INSERT INTO daily_rewards (user_id, puzzle_date, puzzle_id, seed, percent, happiness, rolls, offers, granted, expires) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)')
        .bind(user.id, date, puzzleId, seed, kept.percent, JSON.stringify(cleanHappy), JSON.stringify(rolls), JSON.stringify(offerRecords(puzzle, rolls, layout)), now.getTime(), expires),
    ]);
    const granted = await grantDelivery(env, user.id, date, rolls, now.getTime());
    const frost = await grantFrost(env, user.id, date, rolls, now.getTime());
    return { status: 201, body: { id: stored.results[0].id, ranked: true, verified: kept.verified === VERIFIED.match, points: kept.points, percent: kept.percent, reward: rewardView(rolls, { date, expires, now: now.getTime(), granted, frost }) } };
  } catch {
    throw new Refusal(409, 'already-submitted');
  }
}

// The Ladder is open while the Frost Line is live and through its grace week
// A badge, a rung, or a ranked Daily dated inside the event
const TOOK_PART_SQL = `SELECT EXISTS (SELECT 1 FROM user_badges WHERE user_id = ?1 AND badge_id = ?2) AS claimed,
  (EXISTS (SELECT 1 FROM ladder_results WHERE user_id = ?1 AND event = ?3) OR EXISTS (SELECT 1 FROM results WHERE user_id = ?1 AND ranked = 1 AND puzzle_date BETWEEN ?4 AND ?5)) AS played`;
const tookPart = (env, userId) => env.DB.prepare(TOOK_PART_SQL).bind(userId, FROST_BADGE, LADDER.event, FROST_LINE.start, FROST_LINE.end).first();
const ladderOpenNow = (env) => [PHASES.live, PHASES.grace].includes(phaseNow(env));
// Wrapped gifts are kept and opened after the event too, whatever the switch says
const giftsReadable = (env) => ladderOpenNow(env) || frostStarted(today(env));

// The pool from its index and this account's rungs
async function ladderOf(env, request, userId) {
  const text = await loadSiteFile(env, indexPath(), request);
  const pool = text ? poolIds(text) : null;
  if (!pool) throw new Refusal(404, 'no-ladder');
  const rows = (await env.DB.prepare(LADDER_DONE_SQL).bind(userId, LADDER.event).all()).results;
  return accountLadder(userId, pool, rows, eventDay(env), FROST_LINE);
}

// The event state; after the event, whether the signed-in player took part (a badge or a rung)
async function readEvent(request, env) {
  const view = eventView(frostOn(env), today(env));
  const closed = view.phase === PHASES.off && env[FROST_PREVIEW_SETTING];
  if (view.phase !== PHASES.ended && !closed) return { status: 200, body: view };
  const user = await sessionUser(request, env);
  if (closed) {
    const own = eventEnv(env, user);
    return { status: 200, body: own === env ? view : { ...view, on: true, phase: phaseNow(own), preview: true } };
  }
  const row = user ? await tookPart(env, user.id) : null;
  return { status: 200, body: { ...view, ...(row && (row.claimed || row.played) ? { tookPart: true } : {}) } };
}

// The desk's badge: claimed, or ready for anyone who played a Daily or a rung during the event (Run FL2)
async function readFrostBadge(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (!frostOn(env)) throw new Refusal(403, 'event-closed');
  const row = await tookPart(env, user.id);
  return { status: 200, body: { claimed: !!row.claimed, ready: !!row.played } };
}

async function claimFrostBadge(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (!frostOn(env)) throw new Refusal(403, 'event-closed');
  const row = await tookPart(env, user.id);
  if (!row.claimed && !row.played) throw new Refusal(409, 'not-earned');
  if (!row.claimed) await env.DB.prepare(GRANT_BADGE_SQL).bind(user.id, nowOf(env).getTime(), FROST_BADGE).run();
  return { status: row.claimed ? 200 : 201, body: { claimed: true, ready: true } };
}

// Beta file counts: accounts, ranked Dailies, best percent of par
async function betaStats(request, env) {
  const row = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM users) AS players, (SELECT COUNT(*) FROM results WHERE ranked = 1 AND verified >= 0) AS dailies, (SELECT MAX(percent) FROM results WHERE ranked = 1 AND verified >= 0) AS best').first();
  return { status: 200, body: { players: row.players, dailies: row.dailies, best: row.best } };
}

// After the event the clipboard keeps the finished rungs, read only
async function endedLadder(request, env, user) {
  const ladder = await ladderOf(env, request, user.id);
  return { status: 200, body: { states: ladder.states.filter((entry) => entry.state === 'done'), closed: true, snowflakes: 0 } };
}

// The clipboard: the account's order, each rung's state and the snowflakes earned so far
async function readLadder(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (phaseNow(env) === PHASES.ended) return endedLadder(request, env, user);
  if (!ladderOpenNow(env)) throw new Refusal(403, 'event-closed');
  const ladder = await ladderOf(env, request, user.id);
  const flakes = await env.DB.prepare(SNOWFLAKES_SQL).bind(user.id, LADDER.event).first();
  // Santa's tag: the chance the next rung would roll
  const { filed, owned } = await filedNow(env, user.id, nowOf(env));
  const visit = visitNow(...filed, owned);
  return { status: 200, body: { states: coverLocked(ladder.states), today: eventDay(env), snowflakes: flakes ? flakes.earned - flakes.spent : 0, ...(visit ? { visit } : {}) } };
}

// The score a rung submit stores, under the same RESCORE_SUBMITS modes as the Daily
function rescoredRung(env, user, puzzle, layout, claimed) {
  const mode = rescoreMode(env);
  if (mode === RESCORE_MODES.off) return claimed;
  const own = rescoreRung(puzzle, layout, claimed);
  if (!own.valid || own.differs) console.log(JSON.stringify({ event: 'rung-rescore', user: user.id, puzzle: puzzle.id, claimed, own: own.valid ? { points: own.points, percent: own.percent } : null, reason: own.valid ? 'score-differs' : own.reason, mode }));
  if (mode === RESCORE_MODES.log) return claimed;
  if (!own.valid) throw new Refusal(400, own.reason);
  return { points: own.points, percent: own.percent };
}

// The filed Arcology as the chances read it, and the kinds of one the account has
// Only residents living in the filed plan count, so only they are read
async function filedNow(env, userId, now) {
  const [row, residents, pieces, unique] = await env.DB.batch([
    env.DB.prepare(ARCOLOGY_SQL).bind(userId),
    env.DB.prepare(HOUSED_RESIDENTS_SQL).bind(userId),
    env.DB.prepare(OWNED_PIECES_SQL).bind(userId),
    env.DB.prepare(UNIQUE_OWNED_SQL).bind(userId),
  ]);
  const skinIds = skinIdsOf(row.results[0]);
  const designRows = skinIds.length > 0 ? (await env.DB.prepare(DESIGNS_SQL).bind(userId, JSON.stringify(skinIds)).all()).results : [];
  return { filed: [row.results[0], residents.results, pieces.results, designsOf(designRows), now.getTime(), arcologyFloorRule(env, userId)], owned: uniqueOwned(unique) };
}

// A finished rung: the first finish rolls the rewards and snowflakes once; a replay keeps the best score only
async function submitRung(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (!ladderOpenNow(env)) throw new Refusal(403, 'event-closed');
  const body = await readBody(request);
  const { rung, layout, points, percent, happiness } = body;
  if (typeof rung !== 'string' || !RUNG_ID_TEXT.test(rung)) throw new Refusal(400, 'bad-rung');
  const layoutText = JSON.stringify(layout ?? null);
  if (layoutText.length > MAX_LAYOUT_BYTES) throw new Refusal(413, 'too-large');
  if (!Number.isInteger(points) || !Number.isInteger(percent)) throw new Refusal(400, 'bad-score');
  const climb = await ladderOf(env, request, user.id);
  if (!rungOpen(climb, rung)) throw new Refusal(403, 'rung-locked');
  const text = await loadSiteFile(env, rungPath(rung), request);
  const puzzle = text ? parseRung(text, rung) : null;
  if (!puzzle) throw new Refusal(404, 'no-puzzle');
  const problems = lightProblems(puzzle, layout, { points, percent });
  if (problems.length > 0) throw new Refusal(400, problems[0]);
  const kept = rescoredRung(env, user, puzzle, layout, { points, percent });
  const now = nowOf(env);
  const stored = await env.DB.prepare(LADDER_ROW_SQL).bind(user.id, LADDER.event, rung).first();
  if (stored) {
    await env.DB.prepare(LADDER_BEST_SQL).bind(user.id, LADDER.event, rung, kept.points, kept.percent, layoutText, now.getTime()).run();
    const better = kept.points > stored.points;
    return { status: 200, body: { rung, first: false, points: kept.points, percent: kept.percent, best: better ? { points: kept.points, percent: kept.percent } : { points: stored.points, percent: stored.percent }, flakes: stored.flakes } };
  }
  // Rewards roll here, once, from a stored seed, exactly as for a Daily
  const seed = env.TEST_REWARD_SEED ? Number(env.TEST_REWARD_SEED) : crypto.getRandomValues(new Uint32Array(1))[0];
  const cleanHappy = cleanHappiness(happiness, puzzle, layout);
  const { filed, owned } = await filedNow(env, user.id, now);
  const luck = arcologyLuck(...filed, true);
  // Special modules placed roll by their level, from the rung's own scoring (Run E3)
  const rolls = ladderRolls({ residents: puzzle.residents, happiness: cleanHappy, percent: kept.percent, seed, luck, specials: rungSpecials(puzzle, layout), flakes: rungFlakes(puzzle, kept.points), rung: climb.states.findIndex((entry) => entry.id === rung) + 1, visit: visitNow(...filed, owned) });
  // A signed resident leaves the weather's traits on the rung
  const offers = offerRecords({ ...puzzle, residents: puzzle.residents.map(withoutWeather) }, rolls, layout);
  const key = ladderKey(LADDER.event, rung);
  const expires = easternMidnightAfter(now);
  // Read before the packet is added, so the results can say it was already owned
  const seedKnown = rolls.seedPacket.won && Boolean(await env.DB.prepare(SEED_KNOWN_SQL).bind(user.id, rolls.seedPacket.crop).first());
  try {
    await env.DB.batch([
      env.DB.prepare(LADDER_FIRST_SQL).bind(user.id, LADDER.event, rung, puzzle.id, kept.points, kept.percent, rolls.flakes, layoutText, now.getTime()),
      ...(rolls.flakes > 0 ? [env.DB.prepare(SNOWFLAKES_ADD_SQL).bind(user.id, LADDER.event, rolls.flakes)] : []),
      env.DB.prepare('INSERT INTO daily_rewards (user_id, puzzle_date, puzzle_id, seed, percent, happiness, rolls, offers, granted, expires) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)')
        .bind(user.id, key, puzzle.id, seed, kept.percent, JSON.stringify(cleanHappy), JSON.stringify(rolls), JSON.stringify(offers), now.getTime(), expires),
      ...(rolls.seedPacket.won ? [env.DB.prepare(SEED_PACKET_SQL).bind(user.id, rolls.seedPacket.crop, now.getTime())] : []),
    ]);
  } catch {
    throw new Refusal(409, 'already-finished');
  }
  const granted = await grantDelivery(env, user.id, key, rolls, now.getTime());
  const visit = await grantVisit(env, user.id, key, rolls, now.getTime());
  return { status: 201, body: { rung, first: true, points: kept.points, percent: kept.percent, flakes: rolls.flakes, seed: rolls.seedPacket.won ? rolls.seedPacket.crop : null, seedKnown, reward: rewardView(rolls, { date: key, expires, now: now.getTime(), at: now.getTime(), granted, visit: visit ? { ...visit, fresh: true } : null }) } };
}

// The Exchange (Run E4): the balance, a Snow machine owned, seeds known; open while the Ladder is
async function readExchange(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (!ladderOpenNow(env)) throw new Refusal(403, 'event-closed');
  const [flakes, machine, seeds] = await env.DB.batch([
    env.DB.prepare(SNOWFLAKES_SQL).bind(user.id, LADDER.event),
    env.DB.prepare(SNOW_MACHINE_OWNED_SQL).bind(user.id, SNOW_MACHINE.fv),
    env.DB.prepare(SEEDS_KNOWN_SQL).bind(user.id),
  ]);
  return { status: 200, body: { snowflakes: balanceOf(flakes.results[0]), snowMachine: machine.results[0].owned > 0, seeds: seeds.results.map((row) => row.crop) } };
}

// One order: only snowflakes are spent, and only when the balance covers the price; refused after the grace end
async function orderItem(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  const body = await readBody(request);
  const line = lineOf(typeof body.item === 'string' ? body.item : '');
  const [flakes, machine, seeds, counts] = await env.DB.batch([
    env.DB.prepare(SNOWFLAKES_SQL).bind(user.id, LADDER.event),
    env.DB.prepare(SNOW_MACHINE_OWNED_SQL).bind(user.id, SNOW_MACHINE.fv),
    env.DB.prepare(SEEDS_KNOWN_SQL).bind(user.id),
    env.DB.prepare(OWNED_COUNTS_SQL).bind(user.id),
  ]);
  const problem = orderProblem(line, { open: ladderOpenNow(env), balance: balanceOf(flakes.results[0]), snowMachine: machine.results[0].owned > 0, seeds: seeds.results.map((row) => row.crop), pieces: counts.results[0].pieces, piecesCap: OWNED_CAPS.pieces });
  if (problem) throw new Refusal(problem === 'closed' ? 403 : problem === 'bad-item' ? 400 : 409, problem === 'closed' ? 'event-closed' : problem);
  const now = nowOf(env).getTime();
  const token = newToken();
  const contents = orderContents(line, crypto.getRandomValues(new Uint32Array(1))[0]);
  const grant = contents.piece
    ? [env.DB.prepare(ORDER_PIECE_SQL).bind(user.id, contents.piece.family, contents.piece.fp, contents.piece.rarity, contents.piece.seed, now, contents.piece.fv, token)]
    : contents.seed ? [env.DB.prepare(ORDER_SEED_SQL).bind(user.id, contents.seed, now, token)] : [];
  const results = await env.DB.batch([
    env.DB.prepare(ORDER_SQL).bind(token, user.id, LADDER.event, line.id, line.price, now),
    env.DB.prepare(SPEND_SQL).bind(user.id, LADDER.event, line.price, token),
    ...grant,
    env.DB.prepare(ORDER_OF_SQL).bind(token),
    env.DB.prepare(SNOWFLAKES_SQL).bind(user.id, LADDER.event),
  ]);
  if (!results[results.length - 2].results[0]) throw new Refusal(409, 'short');
  const made = contents.piece ? results[2].results[0] : null;
  return { status: 201, body: { item: line.id, price: line.price, snowflakes: balanceOf(results[results.length - 1].results[0]), ...(made ? { piece: pieceView(made) } : {}), ...(contents.seed ? { seed: contents.seed } : {}), ...(contents.tag ? { tag: 1 } : {}) } };
}

// Every gift tag of a player and how many are used
async function tagsOf(env, userId) {
  const [santa, wrappers, arcology, bought, used] = await env.DB.batch([
    env.DB.prepare(UNIQUE_OWNED_SQL).bind(userId),
    env.DB.prepare(WRAPPERS_SQL).bind(userId),
    env.DB.prepare(ARCOLOGY_SQL).bind(userId),
    env.DB.prepare(TAGS_BOUGHT_SQL).bind(userId, LADDER.event),
    env.DB.prepare('SELECT COUNT(*) AS used FROM gifts WHERE event = ?1 AND sender_id = ?2').bind(LADDER.event, userId),
  ]);
  const filed = arcology.results[0] ? cleanPlan(parsed(arcology.results[0].filed)) : null;
  const parts = { santa: uniqueOwned(santa).includes('santa'), wrappers: wrappers.results.reduce((sum, row) => sum + wrapperTags(perksOfRow(row)), 0), postOffice: postOfficePlaced(filed), bought: bought.results[0].bought };
  return { total: giftTagCount(parts), used: used.results[0].used, parts };
}

// Gift tags, gifts sent and gifts received, after the event too; the roll of an unopened gift stays hidden
async function readGifts(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (!giftsReadable(env)) throw new Refusal(403, 'event-closed');
  const [tags, sent, received] = await Promise.all([
    tagsOf(env, user.id),
    env.DB.prepare(GIFTS_SENT_SQL).bind(LADDER.event, user.id).all(),
    env.DB.prepare(GIFTS_RECEIVED_SQL).bind(LADDER.event, user.id).all(),
  ]);
  return { status: 200, body: { tags, sent: sent.results.map((row) => sentView(row, formatPlayerId)), received: received.results.map((row) => receivedView(row, formatPlayerId)) } };
}

// A gift to another account by player id or username: never yourself, once per receiver, while a tag is left
async function sendGift(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  const body = await readBody(request);
  const to = typeof body.to === 'string' ? body.to.trim() : '';
  const id = parsePlayerId(to);
  const receiver = id ? await env.DB.prepare(USER_BY_ID_SQL).bind(id).first() : to && !usernameProblem(to) ? await env.DB.prepare(USER_BY_NAME_SQL).bind(usernameKey(to)).first() : null;
  const tags = await tagsOf(env, user.id);
  const sentTo = (await env.DB.prepare(GIFTS_SENT_SQL).bind(LADDER.event, user.id).all()).results.map((row) => row.receiver_id);
  const problem = sendProblem({ open: ladderOpenNow(env), kind: body.kind, sender: user.id, receiver: receiver ? receiver.id : null, sentTo, used: tags.used, total: tags.total });
  if (problem) throw new Refusal(problem === 'closed' ? 403 : problem === 'no-player' ? 404 : problem === 'bad-kind' || problem === 'gift-self' ? 400 : 409, problem === 'closed' ? 'event-closed' : problem);
  let made;
  try {
    made = await env.DB.prepare(GIFT_SEND_SQL).bind(LADDER.event, user.id, receiver.id, body.kind, crypto.getRandomValues(new Uint32Array(1))[0], nowOf(env).getTime(), tags.total).first();
  } catch {
    throw new Refusal(409, 'already-sent');
  }
  if (!made) throw new Refusal(409, 'no-tags');
  return { status: 201, body: { id: made.id, to: receiver.username, toId: formatPlayerId(receiver.id), kind: body.kind, tags: { ...tags, used: tags.used + 1 } } };
}

// The note shown once: every received gift counts as noted
async function giftsNoted(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (!giftsReadable(env)) throw new Refusal(403, 'event-closed');
  await env.DB.prepare(GIFTS_NOTED_SQL).bind(LADDER.event, user.id, nowOf(env).getTime()).run();
  return { status: 200, body: { ok: true } };
}

// Opened at any time, after the event too
// Opening a gift rolls it from its stored seed and grants it once: a festive resident, or a festive Delivery
async function openGift(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  if (!giftsReadable(env)) throw new Refusal(403, 'event-closed');
  const body = await readBody(request);
  if (!Number.isInteger(body.id)) throw new Refusal(400, 'bad-gift');
  const [, found, counts, santa, mine] = await env.DB.batch([
    env.DB.prepare(MOVE_IN_SQL).bind(user.id),
    env.DB.prepare(GIFT_ROW_SQL).bind(body.id, user.id),
    env.DB.prepare(OWNED_COUNTS_SQL).bind(user.id),
    env.DB.prepare(UNIQUE_OWNED_SQL).bind(user.id),
    env.DB.prepare(NEIGHBOUR_POOL_SQL).bind(user.id),
  ]);
  const row = found.results[0];
  if (!row) throw new Refusal(404, 'no-gift');
  if (row.opened) throw new Refusal(409, 'already-opened');
  const origin = giftOrigin(row.id);
  const now = nowOf(env).getTime();
  const roll = giftRoll(row.kind, row.seed, { owned: uniqueOwned(santa) });
  let result;
  if (roll.resident) {
    if (counts.results[0].residents >= OWNED_CAPS.residents) throw new Refusal(409, 'collection-full');
    const had = await env.DB.prepare(FROST_RESIDENT_OF_SQL).bind(user.id, origin).first();
    const made = had || (await env.DB.prepare(INSERT_RESIDENT_SQL).bind(...frostResidentRow(user.id, roll.resident, now, origin, neighbourPool(mine.results))).first());
    const record = JSON.parse((made.data ? made : await env.DB.prepare('SELECT data FROM owned_residents WHERE id = ?1').bind(made.id).first()).data);
    result = { resident: { id: made.id, name: record.name, festive: record.festive || null } };
  } else {
    if (counts.results[0].deliveries >= OWNED_CAPS.deliveries) throw new Refusal(409, 'collection-full');
    const [, delivered] = await env.DB.batch([
      env.DB.prepare(GRANT_DELIVERY_SQL).bind(user.id, JSON.stringify(roll.delivery), now, origin),
      env.DB.prepare(DELIVERY_OF_SQL).bind(user.id, origin),
    ]);
    if (!delivered.results[0]) throw new Refusal(409, 'collection-full');
    result = { delivery: delivered.results[0].id };
  }
  await env.DB.prepare(GIFT_OPENED_SQL).bind(row.id, user.id, now, JSON.stringify(result)).run();
  return { status: 200, body: { id: row.id, from: row.sender || null, kind: row.kind, result } };
}

// A promotional code: the Worker checks it, its dates and the account, then rolls and grants once
const eventPhaseNow = (env) => (id) => (id === FROST_LINE.id ? phaseNow(env) : PHASES.off);
const rewardSeed = (env) => (env.TEST_REWARD_SEED ? Number(env.TEST_REWARD_SEED) : crypto.getRandomValues(new Uint32Array(1))[0]);
async function redeemCode(request, env) {
  const user = await needUser(request, env);
  env = eventEnv(env, user);
  const body = await readBody(request);
  if (!(await allowAttempt(env.DB, 'code', user.id))) throw new Refusal(429, 'code-slow');
  const code = normalizeCode(typeof body.code === 'string' ? body.code : '');
  if (!CODE_TEXT.test(code)) throw new Refusal(404, 'code-wrong');
  const [, found, claimed, counts, mine] = await env.DB.batch([
    env.DB.prepare(MOVE_IN_SQL).bind(user.id),
    env.DB.prepare(CODE_ROW_SQL).bind(code),
    env.DB.prepare(CLAIMED_SQL).bind(user.id, code),
    env.DB.prepare(OWNED_COUNTS_SQL).bind(user.id),
    env.DB.prepare(NEIGHBOUR_POOL_SQL).bind(user.id),
  ]);
  const row = found.results[0];
  const problem = codeProblem(row, { claimed: claimed.results.length > 0, today: today(env), eventPhase: eventPhaseNow(env) });
  if (problem) throw new Refusal(problem === 'code-wrong' ? 404 : 409, problem);
  const rewards = rewardsOf(row.reward);
  if (!rewards) throw new Refusal(500, 'server');
  const given = rollPromo(rewards, rewardSeed(env));
  const have = counts.results[0];
  if ((given.piece && have.pieces >= OWNED_CAPS.pieces) || (given.resident && have.residents >= OWNED_CAPS.residents)) throw new Refusal(409, 'code-full');
  // A badge missing from the table stops here, before anything is claimed
  const badge = given.badge ? await env.DB.prepare(BADGE_ROW_SQL).bind(given.badge).first() : null;
  if (given.badge && !badge) throw new Refusal(500, 'server');
  const now = nowOf(env).getTime();
  const origin = promoOrigin(code);
  // The claim comes first, so a repeat grants nothing
  const statements = [env.DB.prepare(CLAIM_SQL).bind(user.id, code, now)];
  const at = {};
  const grant = (name, statement) => { at[name] = statements.push(statement) - 1; };
  if (given.piece) grant('piece', env.DB.prepare(PROMO_PIECE_SQL).bind(user.id, given.piece.family, given.piece.fp, given.piece.rarity, given.piece.seed, now, given.piece.fv || null, origin, given.piece.es || null));
  if (given.resident) grant('resident', env.DB.prepare(INSERT_RESIDENT_SQL).bind(...frostResidentRow(user.id, given.resident, now, origin, neighbourPool(mine.results), SOURCE_PROMO)));
  for (const skin of given.skins || []) grant(`skin:${skin}`, env.DB.prepare(CORE_SKIN_SQL).bind(user.id, skin, origin, now));
  if (given.badge) grant('badge', env.DB.prepare(GRANT_BADGE_SQL).bind(user.id, now, given.badge));
  let made;
  try {
    made = await env.DB.batch(statements);
  } catch (error) {
    if (await env.DB.prepare(CLAIMED_SQL).bind(user.id, code).first()) throw new Refusal(409, 'code-used');
    throw error;
  }
  const result = {
    ...(given.piece ? { piece: pieceView(made[at.piece].results[0]) } : {}),
    ...(given.resident ? { resident: ownedResidentView(made[at.resident].results[0]) } : {}),
    // skin: the Core skin alone, for pages from before a code could give several
    ...(given.skins ? { skins: given.skins, ...(given.skins.some(isCoreSkin) ? { skin: given.skins.find(isCoreSkin) } : {}) } : {}),
    ...(given.badge ? { badge: { ...badge, granted: now } } : {}),
  };
  // A note for support only; the rewards are already granted
  await env.DB.prepare(CLAIM_RESULT_SQL).bind(user.id, code, JSON.stringify({ piece: result.piece ? result.piece.id : null, resident: result.resident ? result.resident.id : null, skins: given.skins || [], badge: given.badge || null })).run().catch((error) => console.error(error));
  return { status: 200, body: { code, ...result } };
}

// Board page start from ?offset, a whole number from 0
function offsetOf(url) {
  const value = Number(url.searchParams.get('offset') || 0);
  return Number.isInteger(value) && value >= 0 ? Math.min(value, BOARD_OFFSET_MAX) : 0;
}

// One page of today's board plus your row
async function leaderboard(request, env) {
  const url = new URL(request.url);
  const puzzleId = url.searchParams.get('puzzle') || dailyId(today(env));
  const friendsOnly = url.searchParams.get('scope') === 'friends';
  const offset = offsetOf(url);
  const user = await sessionUser(request, env);
  if (friendsOnly && !user) throw new Refusal(401, 'signed-out');
  const circle = friendsOnly ? 'AND (user_id = ?3 OR user_id IN (SELECT friend_id FROM friends WHERE user_id = ?3))' : '';
  const { results } = await env.DB.prepare(
    `WITH best AS (
       SELECT user_id, points, percent, submitted, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY percent DESC, submitted ASC) AS pick
       FROM results WHERE puzzle_id = ?1 AND ranked = 1 AND verified >= 0 ${circle}
     ), board AS (
       SELECT user_id, points, percent, submitted, ROW_NUMBER() OVER (ORDER BY percent DESC, submitted ASC, user_id ASC) AS place, COUNT(*) OVER () AS total
       FROM best WHERE pick = 1
     )
     SELECT board.place, board.total, board.points, board.percent, board.user_id, users.username, users.avatar, users.showcase, ${badgesJsonSql('board.user_id')}
     FROM board JOIN users ON users.id = board.user_id
     WHERE (board.place > ?2 AND board.place <= ?2 + ?4) OR board.user_id = ?3 ORDER BY board.place`,
  ).bind(puzzleId, offset, user ? user.id : 0, LEADERBOARD_TOP).all();
  const row = (entry) => ({
    rank: entry.place, username: entry.username, playerId: formatPlayerId(entry.user_id), avatar: avatarOf(entry.avatar),
    badge: firstBadge(entry.badges_json, entry.showcase), badges: showcaseBadges(entry.badges_json, entry.showcase),
    points: entry.points, percent: entry.percent, you: !!user && entry.user_id === user.id,
  });
  const total = results.length > 0 ? results[0].total : 0;
  const own = user ? results.find((entry) => entry.user_id === user.id) : null;
  const page = results.filter((entry) => entry.place > offset && entry.place <= offset + LEADERBOARD_TOP);
  return { status: 200, body: { puzzleId, scope: friendsOnly ? 'friends' : 'all', total, offset, top: page.map(row), you: own ? { rank: own.place, total } : null, mine: own ? row(own) : null } };
}

// Player id from a request body, or a refusal
function friendIdOf(body, user) {
  const id = parsePlayerId(String(body && body.id !== undefined ? body.id : ''));
  if (!id) throw new Refusal(400, 'bad-player-id');
  if (id === user.id) throw new Refusal(400, 'friend-self');
  return id;
}

// Adds a player to your list at once, no request to accept; at most FRIENDS_MAX
async function addFriend(request, env) {
  const user = await needUser(request, env);
  const id = friendIdOf(await readBody(request), user);
  const [found, count, already] = await env.DB.batch([
    env.DB.prepare('SELECT id FROM users WHERE id = ?1').bind(id),
    env.DB.prepare('SELECT COUNT(*) AS count FROM friends WHERE user_id = ?1').bind(user.id),
    env.DB.prepare('SELECT 1 AS yes FROM friends WHERE user_id = ?1 AND friend_id = ?2').bind(user.id, id),
  ]);
  if (!found.results[0]) throw new Refusal(404, 'no-player');
  const listed = count.results[0].count;
  if (already.results[0]) return { status: 200, body: { ok: true, count: listed } };
  if (listed >= FRIENDS_MAX) throw new Refusal(409, 'friends-full');
  await env.DB.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, added) VALUES (?1, ?2, ?3)').bind(user.id, id, Date.now()).run();
  return { status: 200, body: { ok: true, count: listed + 1 } };
}

async function removeFriend(request, env) {
  const user = await needUser(request, env);
  const id = friendIdOf(await readBody(request), user);
  await env.DB.prepare('DELETE FROM friends WHERE user_id = ?1 AND friend_id = ?2').bind(user.id, id).run();
  return { status: 200, body: { ok: true } };
}

// Your friends with today's best Daily percent, by name
async function friendsList(request, env) {
  const user = await needUser(request, env);
  const puzzleId = dailyId(today(env));
  const { results } = await env.DB.prepare(
    `SELECT users.id, users.username, users.avatar, users.showcase, friends.added, ${badgesJsonSql('users.id')},
       (SELECT MAX(percent) FROM results WHERE results.user_id = users.id AND puzzle_id = ?2 AND ranked = 1 AND verified >= 0) AS today
     FROM friends JOIN users ON users.id = friends.friend_id WHERE friends.user_id = ?1 ORDER BY users.username COLLATE NOCASE, users.id`,
  ).bind(user.id, puzzleId).all();
  return {
    status: 200,
    body: {
      puzzleId, max: FRIENDS_MAX,
      friends: results.map((row) => ({ playerId: formatPlayerId(row.id), username: row.username, avatar: avatarOf(row.avatar), badges: showcaseBadges(row.badges_json, row.showcase), added: row.added, today: row.today })),
    },
  };
}

// Account copy of both synced lists, deletions included
async function syncRead(request, env) {
  const user = await needUser(request, env);
  const { results } = await env.DB.prepare(`SELECT kind, item_id, updated, deleted, data FROM sync_items WHERE user_id = ?1 AND ${SYNCED_ROW_SQL}`).bind(user.id).all();
  const body = Object.fromEntries(Object.keys(SYNC_KINDS).map((kind) => [kind, []]));
  for (const row of results) if (body[row.kind]) body[row.kind].push(itemView(row));
  return { status: 200, body };
}

// Items newer than the account copy are stored; caps and sizes are checked first
async function syncWrite(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request, SYNC_BODY_BYTES);
  const now = Date.now();
  const kinds = Object.keys(SYNC_KINDS).filter((kind) => body[kind] !== undefined);
  const { results } = await env.DB.prepare(`SELECT kind, item_id, updated, deleted, NOT ${SYNCED_ROW_SQL} AS owned FROM sync_items WHERE user_id = ?1`).bind(user.id).all();
  const plans = kinds.map((kind) => [kind, planSync(kind, results.filter((row) => row.kind === kind), body[kind], now)]);
  const refused = plans.find(([, plan]) => plan.problem);
  if (refused) throw new Refusal(400, refused[1].problem);
  const statements = plans.flatMap(([kind, plan]) => plan.writes.map((item) => env.DB.prepare(
    `INSERT INTO sync_items (user_id, kind, item_id, updated, deleted, data) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT (user_id, kind, item_id) DO UPDATE SET updated = excluded.updated, deleted = excluded.deleted, data = excluded.data WHERE excluded.updated > sync_items.updated`,
  ).bind(user.id, kind, item.id, item.updated, item.deleted, item.text)));
  statements.push(env.DB.prepare('DELETE FROM sync_items WHERE user_id = ?1 AND deleted = 1 AND updated < ?2').bind(user.id, now - SYNC_TOMBSTONE_DAYS * DAY_MS));
  await env.DB.batch(statements);
  return { status: 200, body: { ok: true, ...Object.fromEntries(plans.map(([kind, plan]) => [kind, { written: plan.writes.length, live: plan.live, refused: plan.refused }])) } };
}

// Pins up to three owned badges; an empty list goes back to the newest three
async function setShowcase(request, env) {
  const user = await needUser(request, env);
  const { badges } = await readBody(request);
  if (!Array.isArray(badges) || badges.length > SHOWCASE_MAX || !badges.every((id) => typeof id === 'string') || new Set(badges).size !== badges.length) throw new Refusal(400, 'bad-showcase');
  const { results } = await env.DB.prepare('SELECT badge_id FROM user_badges WHERE user_id = ?1').bind(user.id).all();
  const owned = new Set(results.map((row) => row.badge_id).filter((id) => badgeAllowed(id, user.id)));
  if (!badges.every((id) => owned.has(id))) throw new Refusal(400, 'not-owned');
  await env.DB.prepare('UPDATE users SET showcase = ?1 WHERE id = ?2').bind(badges.length > 0 ? JSON.stringify(badges) : null, user.id).run();
  return { status: 200, body: { ok: true } };
}

// Avatar: a saved resident's looks and name
async function setAvatar(request, env) {
  const user = await needUser(request, env);
  const { avatar } = await readBody(request);
  if (avatar === null) {
    await env.DB.prepare('UPDATE users SET avatar = NULL WHERE id = ?1').bind(user.id).run();
    return { status: 200, body: { avatar: null } };
  }
  const name = avatar && typeof avatar.name === 'string' ? avatar.name.trim() : '';
  if (!avatar || !Number.isInteger(avatar.looks) || avatar.looks < 0 || avatar.looks > AVATAR_LOOKS_MAX || !name || name.length > AVATAR_NAME_MAX) throw new Refusal(400, 'bad-avatar');
  // Rarity, Exotic and event for the frame and the full look come from the player's own owned resident row, never from the request
  let rarity = null;
  const look = {};
  if (Number.isInteger(avatar.owned)) {
    const row = await env.DB.prepare("SELECT rarity, data FROM owned_residents WHERE id = ?1 AND user_id = ?2 AND status NOT IN ('former', 'held')").bind(avatar.owned, user.id).first();
    const data = row ? JSON.parse(row.data) : null;
    if (data && data.looks === avatar.looks) {
      if (FRAMED_RARITIES.includes(row.rarity)) rarity = row.rarity;
      if (rarity === 'exotic' && typeof data.exotic === 'string') look.exotic = data.exotic;
      if (typeof data.event === 'string' && data.event) look.event = data.event;
      if (eventKindOf(data)) look.festive = data.festive;
    }
  }
  const stored = { looks: avatar.looks, name, ...(rarity ? { rarity } : {}), ...look };
  await env.DB.prepare('UPDATE users SET avatar = ?1 WHERE id = ?2').bind(JSON.stringify(stored), user.id).run();
  return { status: 200, body: { avatar: stored } };
}

// Public profile by player id, with or without the dash
async function profile(request, env) {
  const id = parsePlayerId(new URL(request.url).searchParams.get('id') || '');
  if (!id) throw new Refusal(400, 'bad-player-id');
  const viewer = await sessionUser(request, env);
  const [users, stats, badges, recent, following] = await env.DB.batch([
    env.DB.prepare('SELECT id, username, avatar, created, showcase FROM users WHERE id = ?1').bind(id),
    env.DB.prepare(STATS_SQL).bind(id),
    env.DB.prepare(BADGES_SQL).bind(id),
    env.DB.prepare(RECENT_SQL).bind(id),
    env.DB.prepare('SELECT 1 AS yes FROM friends WHERE user_id = ?1 AND friend_id = ?2').bind(viewer ? viewer.id : 0, id),
  ]);
  const row = users.results[0];
  if (!row) throw new Refusal(404, 'no-player');
  return {
    status: 200,
    body: {
      username: row.username, playerId: formatPlayerId(row.id), joined: easternDate(new Date(row.created)),
      avatar: row.avatar ? JSON.parse(row.avatar) : null,
      badges: orderBadges(badges.results.map((badge) => ({ ...badge, style: badgeStyle(badge.style) })), row.showcase ? JSON.parse(row.showcase) : null),
      following: !!following.results[0],
      stats: statsView(stats.results[0], dayBefore(today(env))),
      lastDaily: stats.results[0] ? stats.results[0].last_date : null,
      recent: recent.results.map((entry) => ({ puzzleId: entry.puzzle_id, date: entry.puzzle_date, points: entry.points, percent: entry.percent })),
    },
  };
}

// All-time boards: best streak, wins, average share of par
async function allTimeBoard(request, env) {
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind');
  if (!ALL_TIME_BOARDS.includes(kind)) throw new Refusal(400, 'bad-board');
  const offset = offsetOf(url);
  const user = await sessionUser(request, env);
  const sql = boardStatements(kind);
  const [top, mine, count] = await env.DB.batch([
    env.DB.prepare(sql.top).bind(BOARD_TOP, offset),
    env.DB.prepare(sql.you).bind(user ? user.id : 0),
    env.DB.prepare(sql.total),
  ]);
  return { status: 200, body: boardView(kind, top.results, mine.results[0] || null, count.results[0].total, user ? user.id : 0, offset) };
}

// A won Permit Delivery goes to the Collection unopened and never expires; the row, or null
async function grantDelivery(env, userId, date, rolls, now) {
  if (!rolls.delivery.won) return null;
  const origin = rewardOrigin(date);
  const [, found] = await env.DB.batch([
    env.DB.prepare(GRANT_DELIVERY_SQL).bind(userId, JSON.stringify(rolls.delivery.contents), now, origin),
    env.DB.prepare(DELIVERY_OF_SQL).bind(userId, origin),
  ]);
  return found.results[0] || null;
}

// Milk's festive Delivery or the cookies' festive resident, once per Daily; held: it waits for room
async function grantFrost(env, userId, date, rolls, now) {
  if (!rolls.frost) return null;
  const origin = frostOrigin(date);
  if (rolls.frost.delivery) {
    const [, found] = await env.DB.batch([
      env.DB.prepare(GRANT_DELIVERY_SQL).bind(userId, JSON.stringify(rolls.frost.delivery), now, origin),
      env.DB.prepare(DELIVERY_OF_SQL).bind(userId, origin),
    ]);
    return festiveRow(found.results[0]);
  }
  return residentGranted(env, userId, rolls.frost.resident, now, origin, (owned) => frostRolls('cookies', rolls.seed, { owned }).resident);
}

// A rolled resident granted once by its origin; held: it waits for room
// again(owned): another roll for a kind of one that has joined since
async function residentGranted(env, userId, rolled, now, origin, again) {
  const [, mine, had, unique] = await env.DB.batch([
    env.DB.prepare(MOVE_IN_SQL).bind(userId),
    env.DB.prepare(NEIGHBOUR_POOL_SQL).bind(userId),
    env.DB.prepare(FROST_RESIDENT_OF_SQL).bind(userId, origin),
    env.DB.prepare(UNIQUE_OWNED_SQL).bind(userId),
  ]);
  if (had.results[0]) return residentRow(had.results[0]);
  const resident = uniqueOwned(unique).includes(rolled.festive) ? again(uniqueOwned(unique)) : rolled;
  if (!resident) return null;
  return residentRow(await env.DB.prepare(INSERT_RESIDENT_SQL).bind(...frostResidentRow(userId, resident, now, origin, neighbourPool(mine.results))).first());
}
// Santa or the Humbug, granted at the finish so they are never lost; one of each for an account
const grantVisit = (env, userId, key, rolls, now) => (rolls.visit && rolls.visit.won ? residentGranted(env, userId, rolls.visit.resident, now, `${VISIT_ORIGIN}${key}`, () => null) : null);
const residentRow = (row) => ({ resident: row.id, ...(row.status === HELD ? { held: true } : {}) });

// A festive Delivery's id and whether it was opened
const festiveRow = (row) => (row ? { delivery: row.id, opened: !!row.opened, ...(row.held ? { held: true } : {}) } : null);

// Newest reward with its pick, or null; a date asks for that day
async function readReward(request, env) {
  const user = await needUser(request, env);
  const date = new URL(request.url).searchParams.get('date');
  const row = await env.DB.prepare(`SELECT daily_rewards.*, reward_picks.choice FROM daily_rewards LEFT JOIN reward_picks USING (user_id, puzzle_date)
    WHERE daily_rewards.user_id = ?1 ${date ? 'AND daily_rewards.puzzle_date = ?2' : `AND daily_rewards.puzzle_date NOT LIKE '${LADDER_KEY}%'`} ORDER BY daily_rewards.puzzle_date DESC LIMIT 1`).bind(...(date ? [user.id, date] : [user.id])).first();
  if (!row) return { status: 200, body: { reward: null } };
  const rolls = JSON.parse(row.rolls);
  // Rewards that found no room before, or rolled before the bonus rule, arrive here
  const granted = await grantDelivery(env, user.id, row.puzzle_date, rolls, nowOf(env).getTime());
  const frost = await grantFrost(env, user.id, row.puzzle_date, rolls, nowOf(env).getTime());
  const visit = await grantVisit(env, user.id, row.puzzle_date, rolls, nowOf(env).getTime());
  // A rung finished before its place was kept finds it on the account's Ladder
  if (isLadderKey(row.puzzle_date) && !rolls.rung) {
    const climb = await ladderOf(env, request, user.id).catch(() => null);
    if (climb) rolls.rung = climb.states.findIndex((entry) => ladderKey(LADDER.event, entry.id) === row.puzzle_date) + 1;
  }
  const specialsPicked = await specialsSigned(env, user.id, row.puzzle_date, rolls, row.choice);
  const picked = row.choice && !isSpecialChoice(row.choice) ? row.choice : null;
  const signed = picked ? await env.DB.prepare(FROST_RESIDENT_OF_SQL).bind(user.id, rewardOrigin(row.puzzle_date)).first() : null;
  return { status: 200, body: { reward: rewardView(rolls, { date: row.puzzle_date, expires: row.expires, picked, specialsPicked, pickedHeld: !!signed && signed.status === HELD, visit, ...(isLadderKey(row.puzzle_date) ? { at: row.granted } : {}), now: nowOf(env).getTime(), granted, frost }) } };
}

// Special modules signed on a rung; before they had their own signing they took the rung's one pick
async function specialsSigned(env, userId, date, rolls, choice) {
  const ids = (rolls.specials || []).map((entry) => entry.id);
  if (ids.length === 0) return [];
  const { results } = await env.DB.prepare(`SELECT choice FROM reward_picks WHERE user_id = ?1 AND puzzle_date IN (${ids.map((unused, index) => `?${index + 2}`).join(', ')})`).bind(userId, ...ids.map((id) => specialPickKey(date, id))).all();
  return ids.filter((id) => id === choice || results.some((entry) => entry.choice === id));
}

// Puzzle home for an offer stored before it was kept: the filed layout and the Daily file
async function livedIn(env, request, userId, date, residentId) {
  try {
    const result = await env.DB.prepare('SELECT layout FROM results WHERE user_id = ?1 AND puzzle_date = ?2 ORDER BY id LIMIT 1').bind(userId, date).first();
    const puzzle = result ? await loadPuzzle(env, date, request) : null;
    return puzzle ? layoutHomeFamily(puzzle, JSON.parse(result.layout), residentId) : null;
  } catch {
    return null;
  }
}

// The one resident a Daily or rung may give, or a rung's special module beside it; the Permit Delivery is granted on its own
async function pickReward(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  const date = typeof body.date === 'string' ? body.date : '';
  const choice = typeof body.choice === 'string' ? body.choice : '';
  const now = nowOf(env).getTime();
  const [, rewards, picks, counts, mine] = await env.DB.batch([
    env.DB.prepare(MOVE_IN_SQL).bind(user.id),
    env.DB.prepare('SELECT * FROM daily_rewards WHERE user_id = ?1 AND puzzle_date = ?2').bind(user.id, date),
    env.DB.prepare('SELECT choice FROM reward_picks WHERE user_id = ?1 AND puzzle_date = ?2').bind(user.id, date),
    env.DB.prepare(OWNED_COUNTS_SQL).bind(user.id),
    env.DB.prepare(NEIGHBOUR_POOL_SQL).bind(user.id),
  ]);
  const row = rewards.results[0];
  if (!row) throw new Refusal(404, 'no-reward');
  const before = picks.results[0] ? picks.results[0].choice : null;
  // An older special signing sits on the resident's key: it closes only itself
  if (before && (before === choice || (!isSpecialChoice(choice) && !isSpecialChoice(before)))) throw new Refusal(409, 'already-picked');
  if (now >= row.expires) throw new Refusal(410, 'reward-expired');
  const rolls = JSON.parse(row.rolls);
  if (choice === DELIVERY_CHOICE || !rolls.choices.includes(choice)) throw new Refusal(400, 'bad-choice');
  if (isSpecialChoice(choice)) return pickSpecial(env, user, date, rolls, choice, counts.results[0], now);
  // A full Collection never refuses a signing: the resident waits for room
  const offers = JSON.parse(row.offers);
  const lived = 'homeFamily' in (offers[choice] || {}) ? null : await livedIn(env, request, user.id, date, choice);
  const grant = env.DB.prepare(INSERT_RESIDENT_SQL).bind(...offerRow(user.id, rolls, offers, choice, now, rewardOrigin(date), lived, neighbourPool(mine.results)));
  try {
    const results = await env.DB.batch([
      ...(before ? [env.DB.prepare('UPDATE reward_picks SET puzzle_date = ?3 WHERE user_id = ?1 AND puzzle_date = ?2 AND choice = ?4').bind(user.id, date, specialPickKey(date, before), before)] : []),
      env.DB.prepare('INSERT INTO reward_picks (user_id, puzzle_date, choice, picked) VALUES (?1, ?2, ?3, ?4)').bind(user.id, date, choice, now),
      grant,
    ]);
    return { status: 201, body: { resident: ownedResidentView(results.at(-1).results[0]) } };
  } catch {
    throw new Refusal(409, 'already-picked');
  }
}

// A special module signed on a rung (Run E3): the piece and its starter kit, a companion piece or a seed packet, once, beside the one resident
async function pickSpecial(env, user, date, rolls, choice, counts, now) {
  const row = (rolls.specials || []).find((entry) => entry.id === choice && entry.offered);
  if (!row) throw new Refusal(400, 'bad-choice');
  const own = festiveModule(row.fv);
  const kitOwn = row.kit.fv ? festiveModule(row.kit.fv) : null;
  const sign = env.DB.prepare('INSERT INTO reward_picks (user_id, puzzle_date, choice, picked) VALUES (?1, ?2, ?3, ?4)').bind(user.id, specialPickKey(date, choice), choice, now);
  const packed = (fv, piece, seed, part) => env.DB.prepare(GRANT_DELIVERY_SQL).bind(user.id, JSON.stringify({ family: piece.family, fp: piece.fp, rarity: piece.rarity, seed, fv }), now, `${part}:${date}`);
  try {
    // No room for the pieces: they wait as Deliveries, which never lapse
    if (counts.pieces + (kitOwn ? 2 : 1) > OWNED_CAPS.pieces) {
      await env.DB.batch([
        sign,
        packed(row.fv, own, row.seed, 'special'),
        kitOwn ? packed(row.kit.fv, kitOwn, row.kit.seed, 'kit') : env.DB.prepare(SEED_PACKET_SQL).bind(user.id, row.kit.crop, now),
      ]);
      return { status: 201, body: { packed: true } };
    }
    const [, piece, kit] = await env.DB.batch([
      sign,
      env.DB.prepare(INSERT_PIECE_SQL).bind(user.id, own.family, own.fp, own.rarity, row.seed, null, now, null, row.fv),
      kitOwn ? env.DB.prepare(INSERT_PIECE_SQL).bind(user.id, kitOwn.family, kitOwn.fp, kitOwn.rarity, row.kit.seed, null, now, null, row.kit.fv) : env.DB.prepare(SEED_PACKET_SQL).bind(user.id, row.kit.crop, now),
    ]);
    return { status: 201, body: { piece: pieceView(piece.results[0]), kit: kitOwn ? { piece: pieceView(kit.results[0]) } : { seed: row.kit.crop } } };
  } catch {
    throw new Refusal(409, 'already-picked');
  }
}

// Everything the player owns, with the caps; never temperaments or Delivery contents
async function ownedList(request, env) {
  const user = await needUser(request, env);
  const skins = coreSkinsOf(env, user.id);
  const [, , residents, pieces, deliveries] = await env.DB.batch([
    env.DB.prepare(LEAVING_SQL).bind(user.id, nowOf(env).getTime()),
    env.DB.prepare(MOVE_IN_SQL).bind(user.id),
    env.DB.prepare(OWNED_RESIDENTS_SQL).bind(user.id),
    env.DB.prepare(OWNED_PIECES_SQL).bind(user.id),
    env.DB.prepare(OPEN_DELIVERIES_SQL).bind(user.id),
  ]);
  const all = residents.results.map(ownedResidentView);
  return {
    status: 200,
    body: { residents: all.filter((entry) => !['former', HELD].includes(entry.status)), held: all.filter((entry) => entry.status === HELD), former: all.filter((entry) => entry.status === 'former'), pieces: pieces.results.map(pieceView), deliveries: deliveries.results.map(deliveryView), coreSkins: await skins, caps: OWNED_CAPS },
  };
}

// The Collection's first request: everything owned in short, former residents as a count only
async function ownedSummary(request, env) {
  const user = await needUser(request, env);
  const skins = coreSkinsOf(env, user.id);
  const [, , residents, pieces, deliveries, former] = await env.DB.batch([
    env.DB.prepare(LEAVING_SQL).bind(user.id, nowOf(env).getTime()),
    env.DB.prepare(MOVE_IN_SQL).bind(user.id),
    env.DB.prepare(SHORT_RESIDENTS_SQL).bind(user.id),
    env.DB.prepare(OWNED_PIECES_SQL).bind(user.id),
    env.DB.prepare(OPEN_DELIVERIES_SQL).bind(user.id),
    env.DB.prepare(FORMER_COUNT_SQL).bind(user.id),
  ]);
  const all = residents.results.sort(byAge).map(shortResidentView);
  return {
    status: 200,
    body: { residents: all.filter((entry) => entry.status !== HELD), held: all.filter((entry) => entry.status === HELD), formerCount: former.results[0].former, pieces: pieces.results.map(pieceView), deliveries: deliveries.results.map(deliveryView), coreSkins: await skins, caps: OWNED_CAPS },
  };
}

// Full records for the cards on screen, asked by id; someone else's id simply does not come back
async function ownedPage(request, env) {
  const user = await needUser(request, env);
  const ids = [...new Set((new URL(request.url).searchParams.get('ids') || '').split(',').map(Number))];
  if (ids.length > OWNED_PAGE || !ids.every((id) => Number.isInteger(id) && id > 0)) throw new Refusal(400, 'bad-page');
  const { results } = await env.DB.prepare(residentsByIdSql(ids.length)).bind(user.id, ...ids).all();
  return { status: 200, body: { residents: results.map(ownedResidentView) } };
}

// Former residents a page at a time, after the last one shown
async function ownedFormer(request, env) {
  const user = await needUser(request, env);
  const after = Number(new URL(request.url).searchParams.get('after') || 0);
  if (!Number.isInteger(after) || after < 0) throw new Refusal(400, 'bad-page');
  const { results } = await env.DB.prepare(FORMER_PAGE_SQL).bind(user.id, after).all();
  return { status: 200, body: { former: results.slice(0, OWNED_PAGE).map(ownedResidentView), more: results.length > OWNED_PAGE } };
}

// Opens a Delivery: the contents rolled at grant become an owned piece
async function openDelivery(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  if (!Number.isInteger(body.id)) throw new Refusal(400, 'bad-delivery');
  const [found, counts] = await env.DB.batch([
    env.DB.prepare(DELIVERY_ROW_SQL).bind(body.id, user.id),
    env.DB.prepare(OWNED_COUNTS_SQL).bind(user.id),
  ]);
  const row = found.results[0];
  if (!row) throw new Refusal(404, 'no-delivery');
  if (row.opened) throw new Refusal(409, 'already-opened');
  if (row.held) throw new Refusal(409, 'delivery-held');
  if (counts.results[0].pieces >= OWNED_CAPS.pieces) throw new Refusal(409, 'collection-full');
  const contents = JSON.parse(row.contents);
  const now = nowOf(env).getTime();
  try {
    const [made] = await env.DB.batch([
      env.DB.prepare(INSERT_PIECE_SQL).bind(user.id, contents.family, contents.fp, contents.rarity, contents.seed, contents.quirk || null, now, row.id, festiveFits(contents.fv, contents.family) ? contents.fv : null),
      env.DB.prepare('UPDATE deliveries SET opened = ?1 WHERE id = ?2 AND opened IS NULL').bind(now, row.id),
      // A winter seed packet (Frost Line): the crop is known from now on
      ...(WINTER_SEED_IDS.includes(contents.winterSeed) ? [env.DB.prepare(SEED_PACKET_SQL).bind(user.id, contents.winterSeed, now)] : []),
    ]);
    return { status: 200, body: { piece: pieceView(made.results[0]), ...(WINTER_SEED_IDS.includes(contents.winterSeed) ? { seed: contents.winterSeed } : {}) } };
  } catch {
    throw new Refusal(409, 'already-opened');
  }
}

// Rules the Arcology screen shows: base allowance, rent by rarity, Bricks per basic piece, owned piece prices
const arcologyRules = () => ({ base: capacityOf([]).base, rent: Object.fromEntries(['common', 'rare', 'landmark', 'exotic'].map((rarity) => [rarity, capacityOf([rarity]).rent])), bricks: Object.fromEntries(basicPieces().map((entry) => [entry.id, entry.bricks])), owned: ARCOLOGY_OWNED_PRICE });

// Unhoused residents the draft houses, or on notice: their full rows, a batch of ids at a time
async function fullAmong(env, userId, found, shorts) {
  const drafted = new Set(['draft', 'filed'].flatMap((name) => Object.keys((cleanPlan(parsed(found[name])) || {}).residents || {})));
  const ids = shorts.filter((row) => row.notice_at || drafted.has(residentKey(row.id))).map((row) => row.id);
  if (ids.length === 0) return [];
  const pages = Array.from({ length: Math.ceil(ids.length / OWNED_PAGE) }, (_, index) => ids.slice(index * OWNED_PAGE, (index + 1) * OWNED_PAGE));
  const results = await env.DB.batch(pages.map((page) => env.DB.prepare(residentsByIdSql(page.length)).bind(userId, ...page)));
  return results.flatMap((result) => result.results);
}

// The player's Arcology, made on the first visit; residents whose notice ran out leave first
// ?list=short sends unhoused residents in short; pages from before it get everyone in full
async function readArcology(request, env) {
  const user = await needUser(request, env);
  const inShort = new URL(request.url).searchParams.get('list') === 'short';
  const now = nowOf(env);
  const skins = coreSkinsOf(env, user.id);
  const [, , , found, residents, pieces, crops, held, unhoused] = await env.DB.batch([
    env.DB.prepare(LEAVING_SQL).bind(user.id, now.getTime()),
    env.DB.prepare(MOVE_IN_SQL).bind(user.id),
    env.DB.prepare(NEW_ARCOLOGY_SQL).bind(...newArcology(user.id, today(env), now.getTime())),
    env.DB.prepare(ARCOLOGY_SQL).bind(user.id),
    env.DB.prepare(inShort ? HOUSED_RESIDENTS_SQL : LIVE_RESIDENTS_SQL).bind(user.id),
    env.DB.prepare(OWNED_PIECES_SQL).bind(user.id),
    env.DB.prepare(DISCOVERIES_SQL).bind(user.id),
    env.DB.prepare(MAKEOVER_HELD_SQL).bind(user.id, MAKEOVER_BADGE),
    ...(inShort ? [env.DB.prepare(SHORT_UNHOUSED_SQL).bind(user.id)] : []),
  ]);
  const shorts = inShort ? unhoused.results : [];
  const drafted = await fullAmong(env, user.id, found.results[0], shorts);
  const inFull = new Set(drafted.map((row) => row.id));
  // One list, oldest first, as the full request sends it
  const people = [...[...residents.results, ...drafted].map((row) => [row, ownedResidentView]), ...shorts.filter((row) => !inFull.has(row.id)).map((row) => [row, shortResidentView])]
    .sort(([first], [second]) => byAge(first, second));
  // Santa's list from the filed plan; designs are read only for a player who owns the Workshop
  const skinIds = pieces.results.some((piece) => piece.festive === 'workshop') ? skinIdsOf(found.results[0]) : [];
  const designRows = skinIds.length > 0 ? (await env.DB.prepare(DESIGNS_SQL).bind(user.id, JSON.stringify(skinIds)).all()).results : [];
  const listed = onSantasList(found.results[0], residents.results, pieces.results, designsOf(designRows), now.getTime(), arcologyFloorRule(env, user.id));
  return { status: 200, body: { arcology: arcologyView(found.results[0], people.map(([row]) => row), listed), residents: people.map(([row, view]) => view(row)), pieces: pieces.results.map(pieceView), rules: arcologyRules(), crops: cropsView(crops.results), now: now.getTime(), legacy: held.results.length > 0, coreSkins: await skins } };
}

// Home Makeover (Run M7): held, or earned now by a placed made-over Studio or Home while grants are open
const MAKEOVER_HELD_SQL = 'SELECT 1 AS held FROM user_badges WHERE user_id = ?1 AND badge_id = ?2';
const BADGE_ROW_SQL = 'SELECT id, name, description, art, colour, style FROM badges WHERE id = ?1';
// Closed ends it, auto ends it on the Frost Line's start day, anything else leaves it open
export function makeoverOpen(env) {
  const value = String(env.MAKEOVER_BADGE ?? '').trim().toLowerCase();
  return value === FROST_LINE_AUTO ? !frostStarted(today(env)) : value !== MAKEOVER_CLOSED;
}
async function makeoverFor(env, userId, plan, now) {
  const held = await env.DB.prepare(MAKEOVER_HELD_SQL).bind(userId, MAKEOVER_BADGE).first();
  if (held) return { legacy: true, earned: null };
  if (!makeoverOpen(env) || !makeoverPlaced(plan)) return { legacy: false, earned: null };
  const [, row] = await env.DB.batch([env.DB.prepare(GRANT_BADGE_SQL).bind(userId, now, MAKEOVER_BADGE), env.DB.prepare(BADGE_ROW_SQL).bind(MAKEOVER_BADGE)]);
  return { legacy: true, earned: row.results[0] || null };
}
// Legacy looks only for badge holders; everyone else's Studios and Homes wear the new look
const legacyKept = (plan, makeover) => (makeover.earned ? newLooksKept(plan) : makeover.legacy ? plan : withoutLegacy(plan));

// Core skins an account keeps; a failed read hides them and nothing else
const coreSkinsOf = (env, userId) => env.DB.prepare(CORE_SKINS_SQL).bind(userId).all().then((rows) => rows.results.map(coreSkinView), () => []);
// A Core or stall skin stays in a plan only while the account owns it
async function coreSkinKept(env, userId, plan) {
  if (!wearsKeptSkin(plan)) return plan;
  // A failed read fails the save, so a skin never comes off by accident
  const owned = await env.DB.prepare(CORE_SKINS_SQL).bind(userId).all();
  return keptSkins(plan, owned.results.map((row) => row.skin));
}

// A plan from a body, or a refusal
function planOf(body) {
  if (JSON.stringify(body.plan ?? null).length > ARCOLOGY_PLAN_BYTES) throw new Refusal(413, 'too-large');
  const plan = cleanPlan(body.plan);
  if (!plan) throw new Refusal(400, 'bad-plan');
  return plan;
}

// Plants stamped with server time, then new seedlings checked once and locked to their crop
function seedlingsLocked(plan, stored, cropRows, pieceRows, designRows, now) {
  const before = storedPlan(stored.draft);
  const { plan: stamped, times } = stampGardens(plan, before, now);
  const groups = ownedGroups(pieceRows.results, stamped.skins, designsOf(designRows.results));
  return lockSeedlings({ plan: stamped, stored: before, times, groups, rows: cropRows.results, now });
}

// Draft plans, kept so a reload finds them; nothing is checked against capacity until filing
// Plants are stamped with server time here; only known crops may be planted
async function saveDraft(request, env) {
  const user = await needUser(request, env);
  const plan = await coreSkinKept(env, user.id, planOf(await readBody(request)));
  const now = nowOf(env).getTime();
  const [storedRows, cropRows, pieceRows, designRows] = await env.DB.batch([
    env.DB.prepare('SELECT draft, filed FROM arcologies WHERE user_id = ?1').bind(user.id),
    env.DB.prepare(DISCOVERIES_SQL).bind(user.id),
    env.DB.prepare(OWNED_PIECES_SQL).bind(user.id),
    env.DB.prepare(DESIGNS_SQL).bind(user.id, JSON.stringify(planSkinIds(plan))),
  ]);
  const stored = storedRows.results[0];
  if (!stored) throw new Refusal(404, 'no-arcology');
  if (!coreKept(plan, stored)) throw new Refusal(400, 'core-moved');
  if (oldPorts(plan)) throw new Refusal(400, 'old-ports');
  const garden = gardenCheck(plan, cropRows.results, stored);
  if (garden.length > 0) throw new Refusal(400, garden[0]);
  const { plan: stamped, times } = seedlingsLocked(plan, stored, cropRows, pieceRows, designRows, now);
  const makeover = await makeoverFor(env, user.id, stamped, now);
  const row = await env.DB.prepare('UPDATE arcologies SET draft = ?1, draft_saved = ?2 WHERE user_id = ?3 RETURNING user_id').bind(JSON.stringify(legacyKept(stamped, makeover)), now, user.id).first();
  if (!row) throw new Refusal(404, 'no-arcology');
  return { status: 200, body: { ok: true, now, times, legacy: makeover.legacy, ...(makeover.earned ? { badge: makeover.earned } : {}) } };
}

// A grown "?" seedling recorded: the draft is saved and stamped first, then the claim is checked against it
async function claimCrop(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  const plan = await coreSkinKept(env, user.id, planOf(body));
  const [pid, index] = [Number(body.pid), Number(body.index)];
  if (!Number.isInteger(pid) || !Number.isInteger(index)) throw new Refusal(400, 'bad-claim');
  const now = nowOf(env).getTime();
  const [storedRows, cropRows, pieceRows, designRows] = await env.DB.batch([
    env.DB.prepare('SELECT draft, filed FROM arcologies WHERE user_id = ?1').bind(user.id),
    env.DB.prepare(DISCOVERIES_SQL).bind(user.id),
    env.DB.prepare(OWNED_PIECES_SQL).bind(user.id),
    env.DB.prepare(DESIGNS_SQL).bind(user.id, JSON.stringify(planSkinIds(plan))),
  ]);
  const stored = storedRows.results[0];
  if (!stored) throw new Refusal(404, 'no-arcology');
  if (!coreKept(plan, stored)) throw new Refusal(400, 'core-moved');
  if (oldPorts(plan)) throw new Refusal(400, 'old-ports');
  const garden = gardenCheck(plan, cropRows.results, stored);
  if (garden.length > 0) throw new Refusal(400, garden[0]);
  const { plan: stamped, times } = seedlingsLocked(plan, stored, cropRows, pieceRows, designRows, now);
  const outcome = claimOutcome({ plan: stamped, rows: cropRows.results, pid, index, playerId: user.id, now });
  if (outcome.refused) throw new Refusal(400, outcome.refused);
  const makeover = await makeoverFor(env, user.id, outcome.plan, now);
  const statements = [env.DB.prepare('UPDATE arcologies SET draft = ?1, draft_saved = ?2 WHERE user_id = ?3').bind(JSON.stringify(legacyKept(outcome.plan, makeover)), now, user.id)];
  if (!outcome.already) statements.push(outcome.found ? env.DB.prepare(FOUND_SQL).bind(user.id, outcome.crop, now, outcome.key) : env.DB.prepare(MISSED_SQL).bind(user.id, outcome.crop, outcome.key));
  statements.push(env.DB.prepare(DISCOVERIES_SQL).bind(user.id));
  const results = await env.DB.batch(statements);
  return { status: 200, body: { ok: true, now, times, crop: outcome.crop, found: outcome.found, slot: outcome.slot, crops: cropsView(results.at(-1).results), legacy: makeover.legacy, ...(makeover.earned ? { badge: makeover.earned } : {}) } };
}

// Filing: copies, Bricks and residents checked here; happiness is the browser's claim, stored unverified
// Plants keep their server times through a filing
async function filePlans(request, env) {
  const user = await needUser(request, env);
  const body = await readBody(request);
  const sent = await coreSkinKept(env, user.id, planOf(body));
  const now = nowOf(env).getTime();
  const [, found, residentRows, pieceRows, designRows, cropRows] = await env.DB.batch([
    env.DB.prepare(LEAVING_SQL).bind(user.id, now),
    env.DB.prepare(ARCOLOGY_SQL).bind(user.id),
    env.DB.prepare(LIVE_RESIDENTS_SQL).bind(user.id),
    env.DB.prepare(OWNED_PIECES_SQL).bind(user.id),
    env.DB.prepare(DESIGNS_SQL).bind(user.id, JSON.stringify(planSkinIds(sent))),
    env.DB.prepare(DISCOVERIES_SQL).bind(user.id),
  ]);
  if (!found.results[0]) throw new Refusal(404, 'no-arcology');
  if (!coreKept(sent, found.results[0])) throw new Refusal(400, 'core-moved');
  if (oldPorts(sent)) throw new Refusal(400, 'old-ports');
  const garden = gardenCheck(sent, cropRows.results, found.results[0]);
  if (garden.length > 0) throw new Refusal(400, garden[0]);
  const makeover = await makeoverFor(env, user.id, sent, now);
  const plan = legacyKept(seedlingsLocked(sent, found.results[0], cropRows, pieceRows, designRows, now).plan, makeover);
  const designs = designsOf(designRows.results);
  const context = filingContext(plan, pieceRows.results, residentRows.results, designs, found.results[0].facts);
  if (!skinsOk(plan.skins, context.groups, designs) || !pieceSkinsOk(plan.pieces, context.groups, designs)) throw new Refusal(400, 'bad-skin');
  const claims = body.facts && typeof body.facts === 'object' ? body.facts : {};
  // Rent only from residents whose water and power are met; older clients leave the fact out
  const served = new Set(Object.entries(claims).filter(([, fact]) => fact && fact.needs !== false).map(([key]) => key));
  // Dream rent only for residents whose dream the browser found met
  const dreamed = new Set(Object.entries(claims).filter(([, fact]) => fact && fact.dream === true).map(([key]) => key));
  const tidied = tidiedOf(claims, residentRows.results);
  // Service rent only from amenities the browser found supplied through their ports; the rest is checked here
  const working = new Set((Array.isArray(body.working) ? body.working : []).filter(Number.isInteger));
  // Special modules pay and serve by the Worker's own score, never by a claim
  const floorRule = arcologyFloorRule(env, user.id);
  const bonuses = planBonuses(plan, context, residentRows.results, found.results[0].seed, floorRule);
  const checked = planProblems(plan, { ...context, served, dreamed, tidied, working, bonuses, floorRule });
  if (checked.problems.length > 0) throw new Refusal(400, checked.problems[0]);
  const facts = Object.fromEntries(checked.deployed.map((key) => [key, cleanFacts(claims[key])]));
  if (Object.values(facts).some((entry) => !entry)) throw new Refusal(400, 'bad-facts');
  const deployed = checked.deployed.map((key) => ({ key, ...context.residents[key] }));
  // A clinic's grace or a Superintendent's warning may stand in for a notice
  const outcome = filingOutcome(deployed, facts, checked.effects);
  const noticed = outcome.notices;
  const leaves = easternMidnightAfter(new Date(now));
  const deployedIds = idsOf(checked.deployed);
  const inList = (keys) => idsOf(keys).join(',') || 'NULL';
  const statements = [
    env.DB.prepare('UPDATE arcologies SET filed = ?1, facts = ?2, filed_at = ?3, verified = 0, draft = ?1, draft_saved = ?3 WHERE user_id = ?4').bind(JSON.stringify(plan), JSON.stringify(facts), now, user.id),
    env.DB.prepare(`UPDATE owned_residents SET status = CASE WHEN id IN (${deployedIds.join(',') || 'NULL'}) THEN 'arcology' ELSE 'collection' END WHERE user_id = ?1 AND status NOT IN ('former', '${HELD}')`).bind(user.id),
  ];
  if (deployedIds.length > 0) {
    statements.push(env.DB.prepare(`UPDATE owned_residents SET
      grace_used = CASE WHEN id IN (${inList(outcome.graced)}) THEN 1 WHEN id IN (${inList(outcome.recovered)}) THEN 0 ELSE grace_used END,
      warned = CASE WHEN id IN (${inList(outcome.warned)}) THEN 1 ELSE 0 END,
      revealed = CASE WHEN id IN (${inList(outcome.revealed)}) THEN 1 ELSE revealed END
      WHERE user_id = ?1 AND id IN (${deployedIds.join(',')})`).bind(user.id));
  }
  if (noticed.length > 0) statements.push(env.DB.prepare(`UPDATE owned_residents SET notice_at = ?2, leaves_at = ?3 WHERE user_id = ?1 AND notice_at IS NULL AND id IN (${idsOf(noticed).join(',')})`).bind(user.id, now, leaves));
  await env.DB.batch(statements);
  return { status: 200, body: { filedAt: now, used: checked.used, capacity: checked.capacity, bricks: checked.bricks, notices: noticed.map((key) => ({ key, leaves })), graced: outcome.graced, warned: outcome.warned, legacy: makeover.legacy, ...(bonuses && bonuses.santasList ? { santasList: true } : {}), ...(makeover.earned ? { badge: makeover.earned } : {}) } };
}

// How the Arcology works was shown on this account
async function arcologySeen(request, env) {
  const user = await needUser(request, env);
  await env.DB.prepare('UPDATE arcologies SET help_seen = 1 WHERE user_id = ?1').bind(user.id).run();
  return { status: 200, body: { ok: true } };
}

// Admin routes (Run M14): read only, and only for #000-002
async function needAdmin(request, env) {
  const user = await needUser(request, env);
  if (!isAdmin(user)) throw new Refusal(403, 'not-admin');
  return user;
}
// The event for the admin page: its phase, and the time left before a set start
function frostStatus(env) {
  const mode = frostMode(env[FROST_LINE_SETTING]);
  const waiting = mode !== PHASES.off && !frostStarted(today(env));
  const opensAt = easternMidnightAfter(new Date(dayBefore(FROST_LINE.start) + TEST_NOON_UTC));
  const preview = [...listedIds(env[FROST_PREVIEW_SETTING])].map(formatPlayerId);
  return { mode, phase: phaseNow(env), ...(preview.length > 0 ? { preview } : {}), opensIn: waiting ? opensAt - nowOf(env).getTime() : null };
}
async function adminOverview(request, env) {
  const user = await needAdmin(request, env);
  return { status: 200, body: { ...(await overview(env.DB, today(env), ladderOpenNow(eventEnv(env, user)) ? LADDER.event : null)), event: frostStatus(env) } };
}
async function adminPlayers(request, env) {
  await needAdmin(request, env);
  const url = new URL(request.url);
  return { status: 200, body: await players(env.DB, url.searchParams.get('q'), url.searchParams.get('offset')) };
}
async function adminPlayer(request, env) {
  await needAdmin(request, env);
  const text = new URL(request.url).searchParams.get('id') || '';
  const id = parsePlayerId(text) ?? (/^\d{1,6}$/.test(text) ? Number(text) : null);
  if (!id) throw new Refusal(400, 'bad-id');
  const found = await player(env.DB, id, LADDER.event);
  if (!found) throw new Refusal(404, 'no-player');
  return { status: 200, body: { player: found } };
}

// Kept Sandbox builds: the slots, one build, save and clear
const slotOf = (value) => {
  const slot = Number(value);
  if (!slotOk(slot)) throw new Refusal(400, 'bad-slot');
  return slot;
};
async function sandboxList(request, env) {
  const user = await needUser(request, env);
  return { status: 200, body: { slots: await listSaves(env.DB, user.id) } };
}
async function sandboxRead(request, env) {
  const user = await needUser(request, env);
  const build = await readSlot(env.DB, user.id, slotOf(new URL(request.url).searchParams.get('slot')));
  if (!build) throw new Refusal(404, 'no-build');
  return { status: 200, body: { build } };
}
async function sandboxSave(request, env) {
  const user = await needUser(request, env);
  const { slot, build } = await readBody(request, SANDBOX_SAVE_BYTES + MAX_BODY_BYTES);
  const saved = nowOf(env).getTime();
  const problem = await writeSlot(env.DB, user.id, slotOf(slot), build, saved);
  if (problem) throw new Refusal(400, problem);
  return { status: 200, body: { saved } };
}
async function sandboxClear(request, env) {
  const user = await needUser(request, env);
  await clearSlot(env.DB, user.id, slotOf((await readBody(request)).slot));
  return { status: 200, body: { ok: true } };
}

const ROUTES = {
  'GET /sandbox': sandboxList,
  'GET /sandbox/build': sandboxRead,
  'POST /sandbox/save': sandboxSave,
  'POST /sandbox/clear': sandboxClear,
  'POST /signup': signUp,
  'POST /signin': signIn,
  'POST /signout': signOut,
  'POST /account/delete': deleteAccount,
  'POST /account/username': changeUsername,
  'POST /account/password/check': checkCurrentPassword,
  'POST /account/password': changePassword,
  'POST /account/recovery': newRecovery,
  'POST /recover/check': checkRecovery,
  'POST /recover': recoverAccount,
  'POST /feedback': sendFeedback,
  'POST /account/tutorial': tutorialSeen,
  'POST /account/settings': saveSettings,
  'POST /account/signature': saveSignature,
  'POST /account/showcase': setShowcase,
  'POST /account/avatar': setAvatar,
  'GET /sync': syncRead,
  'GET /owned': ownedList,
  'GET /owned/list': ownedSummary,
  'GET /owned/page': ownedPage,
  'GET /owned/former': ownedFormer,
  'GET /rewards': readReward,
  'POST /rewards/pick': pickReward,
  'POST /deliveries/open': openDelivery,
  'GET /arcology': readArcology,
  'POST /arcology/draft': saveDraft,
  'POST /arcology/claim': claimCrop,
  'POST /arcology/file': filePlans,
  'POST /arcology/seen': arcologySeen,
  'POST /sync': syncWrite,
  'GET /profile': profile,
  'GET /boards': allTimeBoard,
  'GET /friends': friendsList,
  'POST /friends/add': addFriend,
  'POST /friends/remove': removeFriend,
  'GET /me': async (request, env) => ({ status: 200, body: { user: userView(await needUser(request, env), env) } }),
  'POST /submit': submit,
  'GET /leaderboard': leaderboard,
  'GET /admin/overview': adminOverview,
  'GET /admin/players': adminPlayers,
  'GET /admin/player': adminPlayer,
  'GET /health': async () => ({ status: 200, body: { ok: true } }),
  'GET /event': readEvent,
  'GET /beta': betaStats,
  'GET /frost/badge': readFrostBadge,
  'POST /frost/badge': claimFrostBadge,
  'GET /ladder': readLadder,
  'POST /ladder/submit': submitRung,
  'GET /exchange': readExchange,
  'POST /exchange/order': orderItem,
  'GET /gifts': readGifts,
  'POST /gifts/send': sendGift,
  'POST /gifts/seen': giftsNoted,
  'POST /gifts/open': openGift,
  'POST /codes/redeem': redeemCode,
};

export default {
  async fetch(request, env) {
    const cors = corsFor(request);
    if (request.method === 'OPTIONS') return new Response(null, { status: cors['Access-Control-Allow-Origin'] ? 204 : 403, headers: cors });
    const handler = ROUTES[`${request.method} ${new URL(request.url).pathname}`];
    if (!handler) return reply({ error: 'not-found' }, 404, cors);
    try {
      const { status, body } = await handler(request, env);
      return reply(body, status, cors);
    } catch (error) {
      if (error instanceof Refusal) return reply({ error: error.code }, error.status, cors);
      console.error(error);
      return reply({ error: 'server' }, 500, cors);
    }
  },
};
