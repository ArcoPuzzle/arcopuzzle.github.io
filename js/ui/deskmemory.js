import { DESK_ITEMS, deskSetting } from '../config.js';

// Which desk items are unwrapped: on the account, or for this visit only on the test page and signed out (Run FL2)
const SESSION_KEY = 'arco.desk'; // session storage key

export function createDeskMemory({ api, test = false, storage = globalThis.sessionStorage }) {
  const read = () => {
    try {
      const list = JSON.parse(storage.getItem(SESSION_KEY) || '[]');
      return Array.isArray(list) ? list.filter((id) => DESK_ITEMS.includes(id)) : [];
    } catch {
      return [];
    }
  };
  // One save at a time, so quick clicks never overwrite each other
  let saving = Promise.resolve();
  const opened = new Set(read());
  const account = () => (test ? null : api.user());
  return {
    has: (id) => opened.has(id) || ((account() || {}).settings || {})[deskSetting(id)] === true,
    open(id) {
      opened.add(id);
      try {
        storage.setItem(SESSION_KEY, JSON.stringify([...opened]));
      } catch {
        // no session storage: kept until the page closes
      }
      if (account()) saving = saving.then(() => api.saveSettings({ [deskSetting(id)]: true })).catch(() => null);
      return saving;
    },
  };
}
