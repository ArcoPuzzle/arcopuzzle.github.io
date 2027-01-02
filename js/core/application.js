import { dailyNumber } from './puzzleplay.js';
import { isLadderKey } from './ladderrewards.js';

export const TERM_GAP_MS = 420; // one term lands, then the next drops
export const TERM_LAND_MS = 280; // a term falls from the camera this long
export const RESULT_PAUSE_MS = 380; // held breath before the verdict
export const RESULT_MS = 600; // stamp slam or strike and VOID writing
export const ROW_GAP_MS = 240; // after a verdict, the next row starts
export const SLIP_SLIDE_MS = 720; // the Permit Delivery slip slides in and clips on
const RUNG_PAD = 2; // digits of a rung on the form number
export const FORM_PAD = 6; // digits of the player id on the form number

// Terms of one resident line: base, happiness, perks, multiplier, Holiday spirit, final chance
export function residentTerms(row) {
  return [
    { kind: 'base', value: row.base },
    { kind: 'happy', value: row.bonus },
    ...perkTerms(row),
    { kind: 'times', value: row.multiplier },
    ...(row.spirit > 0 ? [{ kind: 'spirit', value: row.spirit }] : []),
    { kind: 'equals', value: row.chance },
  ];
}

// Perk luck: one term per perk; older rewards stored one total
const perkTerms = (row) => (row.perks && row.perks.length > 0 ? row.perks.map((part) => ({ kind: 'perk', id: part.id, value: part.share })) : row.luck > 0 ? [{ kind: 'perk', value: row.luck }] : []);

// Permit Delivery: base, any perk luck (older rewards folded it into the base), multiplier, Holiday spirit
export const deliveryTerms = (delivery) => [
  { kind: 'base', value: delivery.base },
  ...perkTerms(delivery),
  { kind: 'times', value: delivery.multiplier },
  ...(delivery.spirit > 0 ? [{ kind: 'spirit', value: delivery.spirit }] : []),
  { kind: 'equals', value: delivery.chance },
];

// Terms of a special module line (Run E3): base, its level in place of happiness, perks, multiplier, Holiday spirit, final chance
export function specialTerms(row) {
  return [
    { kind: 'base', value: row.base },
    { kind: 'level', level: row.level, value: row.bonus },
    ...perkTerms(row),
    { kind: 'times', value: row.multiplier },
    ...(row.spirit > 0 ? [{ kind: 'spirit', value: row.spirit }] : []),
    { kind: 'equals', value: row.chance },
  ];
}

// Terms of Santa's visit, or the Humbug's: every row that counts, then the chance
export const visitTerms = (visit) => [...visit.rows.filter((row) => row.value !== 0).map((row) => ({ kind: 'visit', ...row })), { kind: 'equals', value: visit.chance }];

// Rows of the form in order; the rolled number never leaves here
export function applicationRows(reward) {
  const people = reward.residents.map((row) => ({ kind: 'resident', id: row.id, name: row.name, looks: row.looks, ...(row.festive ? { festive: row.festive } : {}), rarity: row.rarity, terms: residentTerms(row), approved: !!row.offered }));
  const specials = (reward.specials || []).map((row) => ({ kind: 'special', id: row.id, fv: row.fv, rarity: row.rarity, level: row.level, kit: row.kit, terms: specialTerms(row), approved: !!row.offered }));
  const residents = [...people, ...specials];
  const visit = reward.visit ? { kind: 'visit', id: 'visit', name: reward.visit.name, looks: reward.visit.looks, festive: reward.visit.festive, rarity: reward.visit.rarity, terms: visitTerms(reward.visit), approved: !!reward.visit.won, held: !!reward.visit.held, fresh: !!reward.visit.fresh } : null;
  return { residents, ...(visit ? { visit } : {}), delivery: { kind: 'delivery', terms: deliveryTerms(reward.delivery), approved: !!reward.delivery.won, id: reward.delivery.id ?? null, opened: !!reward.delivery.opened, held: !!reward.delivery.held } };
}

// When each term lands and each verdict shows, in ms from the start
export function applicationTimeline(rows) {
  let at = 0;
  const timeRow = (row) => {
    const terms = row.terms.map(() => {
      const start = at;
      at += TERM_GAP_MS;
      return start;
    });
    const result = at - TERM_GAP_MS + TERM_LAND_MS + RESULT_PAUSE_MS;
    const done = result + RESULT_MS;
    at = done + ROW_GAP_MS;
    return { terms, result, done };
  };
  const residents = rows.residents.map(timeRow);
  const visit = rows.visit ? timeRow(rows.visit) : null;
  const slip = at;
  at += SLIP_SLIDE_MS;
  const delivery = timeRow(rows.delivery);
  return { residents, ...(visit ? { visit } : {}), slip, delivery, end: delivery.done };
}

// One resident a form, and special modules beside that count, each until its signing or midnight
export function pickState(reward, now = Date.now()) {
  const expired = !reward.picked && now >= reward.expires;
  const specialsPicked = reward.specialsPicked || [];
  const rows = now >= reward.expires ? [] : [...(reward.picked ? [] : reward.residents), ...(reward.specials || []).filter((row) => !specialsPicked.includes(row.id))];
  return { picked: reward.picked || null, specialsPicked, expired, acceptable: reward.choices.filter((id) => rows.some((row) => row.id === id && row.offered)) };
}

// The application waits while anyone or a special module can still be signed or the slip can be opened
export function applicationWaiting(reward, now = Date.now()) {
  if (!reward) return false;
  return pickState(reward, now).acceptable.length > 0 || (!!reward.delivery.won && Number.isInteger(reward.delivery.id) && !reward.delivery.opened && !reward.delivery.held);
}

// Form number from the Daily or the rung, and the player
export const formNumber = (reward, playerId) => `TA-${isLadderKey(reward.date) ? `R${reward.rung ? String(reward.rung).padStart(RUNG_PAD, '0') : ''}` : dailyNumber(reward.date)}-${String(playerId || 0).padStart(FORM_PAD, '0')}`;
