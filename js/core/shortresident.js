// A short row from the server as an entry like a full one, so filters, counts and cards read both alike
// short marks that traits, rule and temperament are still to come; entries already full pass through
export function residentEntry(row) {
  if (row.record) return row;
  const { name, looks, exotic, event, festive, ...rest } = row;
  const record = { name, looks, rarity: row.rarity, source: row.source, collected: row.acquired, needs: [], wants: [], hates: [], dream: null, start: null, home: null };
  for (const [field, value] of Object.entries({ exotic, event, festive })) if (value !== undefined) record[field] = value;
  return { ...rest, record, short: true };
}

// A full entry kept from before under a fresh short row: what can change comes from the row, asked again when next shown
export const freshened = (full, row) => ({ ...full, rarity: row.rarity, source: row.source, status: row.status, acquired: row.acquired, perks: row.perks, likes: row.likes, notice: row.notice, stale: true });

// Entries still to be asked for in full
export const needsFull = (entry) => !!entry && (entry.short === true || entry.stale === true);
