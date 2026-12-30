// The Arcology draft on its way to the server: a copy in this browser at once, then one send at a time until it lands
export const DRAFT_STORE_KEY = 'arco.arcology.unsaved'; // unsent plan in this browser, one per account
const RETRY_MS = [3000, 8000, 20000, 60000]; // waits between failed sends
const keyOf = (user) => `${DRAFT_STORE_KEY}.${user}`;

export function readUnsent(storage, user) {
  try {
    const kept = JSON.parse(storage.getItem(keyOf(user)));
    return kept && Number.isFinite(kept.at) && kept.plan ? kept : null;
  } catch {
    return null;
  }
}

export function clearUnsent(storage, user) {
  try {
    storage.removeItem(keyOf(user));
  } catch {
    // storage blocked: nothing was kept
  }
}

// The unsent plan if it is newer than the server's draft; savedAt: when that draft was stored, if known
export function newerUnsent(storage, user, savedAt = null) {
  const kept = readUnsent(storage, user);
  return kept && !(savedAt > kept.at) ? kept.plan : null;
}

// send(plan) gives {ok, error, data}; allowed() says whether a send may go out now
// onState(state, error): 'saving', 'saved' or 'failed'
export function createDraftKeeper({ storage, send, allowed, onSaved = () => {}, onState = () => {}, quietMs, now = Date.now }) {
  let waiting = null; // {user, plan, text, at} not on the server yet
  let timer = 0;
  let sending = false;
  let failures = 0;
  let lastSaved = '';

  const later = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(flush, ms);
  };
  function keep({ user, plan, at }) {
    try {
      storage.setItem(keyOf(user), JSON.stringify({ at, plan }));
    } catch {
      // storage full or blocked: the server copy is still tried
    }
  }
  async function flush() {
    clearTimeout(timer);
    if (sending || !waiting) return;
    if (!allowed(waiting.user)) {
      later(RETRY_MS.at(-1));
      return;
    }
    const sent = waiting;
    sending = true;
    onState('saving', null);
    const result = await Promise.resolve(send(sent.plan)).catch(() => null) || { ok: false, error: 'offline' };
    sending = false;
    if (result.ok) {
      failures = 0;
      // Something settled the draft while this was on its way
      if (waiting === sent) {
        waiting = null;
        lastSaved = sent.text;
        clearUnsent(storage, sent.user);
        onState('saved', null);
      }
      onSaved(sent.plan, result.data);
    } else {
      onState('failed', result.error || 'server');
      if (waiting) later(RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)]);
      return;
    }
    if (waiting) later(0);
  }

  return {
    // A change: kept here at once, sent after a quiet moment
    queue(user, plan) {
      const text = JSON.stringify(plan);
      if (waiting ? text === waiting.text : text === lastSaved) return;
      waiting = { user, plan, text, at: now() };
      keep(waiting);
      if (!sending) later(quietMs);
    },
    flush,
    // The server has this plan already, by loading or filing it; '' means it has none
    settle(user, text = '') {
      clearTimeout(timer);
      waiting = null;
      failures = 0;
      lastSaved = text;
      if (user && text) clearUnsent(storage, user);
    },
    // Another account signed in: its plan stays kept for its owner
    drop() {
      clearTimeout(timer);
      waiting = null;
      lastSaved = '';
    },
    busy: () => sending || !!waiting,
  };
}
