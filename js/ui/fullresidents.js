import { OWNED_PAGE } from '../config.js';
import { needsFull } from '../core/shortresident.js';

// Full resident records kept for the page's session, asked for a page at a time as cards come into view
// Shared by the Collection and the Arcology, so neither asks for what the other has
export function createFullResidents(api) {
  const full = new Map();
  const asking = new Map(); // id to the request that will bring it
  let owner = null;
  // Another account starts empty
  function own() {
    const user = api.user();
    const now = user ? user.playerId : null;
    if (now === owner) return;
    owner = now;
    full.clear();
    asking.clear();
  }
  const keep = (entries) => {
    own();
    for (const entry of entries) if (!needsFull(entry)) full.set(entry.id, entry);
  };

  // Settles to true once every id is here, false when the server did not answer
  async function ask(ids) {
    own();
    const wanted = [...new Set(ids)];
    const fresh = wanted.filter((id) => !asking.has(id));
    for (let at = 0; at < fresh.length; at += OWNED_PAGE) {
      const page = fresh.slice(at, at + OWNED_PAGE);
      const who = owner;
      const request = api.ownedPage(page).then((result) => {
        if (!result.ok || who !== owner) return false;
        keep(result.data.residents || []);
        return page.every((id) => full.has(id));
      }, () => false).finally(() => {
        for (const id of page) if (asking.get(id) === request) asking.delete(id);
      });
      for (const id of page) asking.set(id, request);
    }
    const answers = await Promise.all([...new Set(wanted.map((id) => asking.get(id)).filter(Boolean))]);
    return answers.every(Boolean);
  }
  return {
    keep,
    ask,
    known: (id) => {
      own();
      return full.get(id) || null;
    },
  };
}
