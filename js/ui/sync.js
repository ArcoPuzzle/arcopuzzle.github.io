import { SYNC_CAPS, SYNC_DELAY_MS } from '../config.js';
import { collectionItems, residentItems, mergeItems, collectionFrom, residentsFrom, residentSyncId } from '../core/sync.js';

// Device order first, new arrivals after in merge order
function inOrder(list, current, idOf) {
  const at = new Map(current.map((item, index) => [idOf(item), index]));
  const rank = (item) => (at.has(idOf(item)) ? at.get(idOf(item)) : current.length);
  return [...list].sort((first, second) => rank(first) - rank(second));
}

// Collection and saved residents follow the account; each player has their own device copy
// hooks: collection and residentStore (with replaceAll), tombstones, onApplied(), onOver(kind) when a new item has no room on the account
export function setupSync(api, { collection, residentStore, tombstones, onApplied, onOver = () => {} }) {
  let running = null;
  let again = false;
  let timer = 0;
  const told = new Set(); // items already named as over the cap on this page

  // One message per kind, and only for items not named before
  function tell(kind, ids) {
    const fresh = ids.filter((id) => !told.has(`${kind}:${id}`));
    for (const id of fresh) told.add(`${kind}:${id}`);
    if (fresh.length > 0) onOver(kind);
  }

  // Pull, merge newest per item, write the merge here, push what the account lacks
  async function syncNow() {
    if (!api.user()) return;
    const read = await api.readSync();
    if (!read.ok) return;
    const thumbs = new Map(collection.list().map((entry) => [entry.key, entry.thumb]));
    const modules = mergeItems(collectionItems(collection.list(), tombstones.list('collection')), read.data.collection || [], SYNC_CAPS.collection);
    const people = mergeItems(residentItems(residentStore.list(), tombstones.list('residents')), read.data.residents || [], SYNC_CAPS.residents);
    const shownModules = collectionFrom(modules.merged, thumbs);
    const shownPeople = residentsFrom(people.merged);
    // Items past the cap stay here but are not pushed
    collection.replaceAll(inOrder(shownModules.entries, collection.list(), (entry) => entry.key));
    residentStore.replaceAll(inOrder(shownPeople.records, residentStore.list(), residentSyncId));
    tombstones.replace('collection', shownModules.deleted);
    tombstones.replace('residents', shownPeople.deleted);
    onApplied();
    const sent = modules.push.length > 0 || people.push.length > 0 ? await api.writeSync({ collection: modules.push, residents: people.push }) : null;
    // The server has the last word when another device filled the room meanwhile
    const refused = (kind) => (sent && sent.ok && sent.data[kind] && sent.data[kind].refused) || [];
    tell('collection', [...modules.over, ...refused('collection')]);
    tell('residents', [...people.over, ...refused('residents')]);
  }

  // One run at a time; a change during a run runs once more after it
  async function run() {
    if (running) {
      again = true;
      return running;
    }
    running = syncNow().catch(() => {}).finally(() => {
      running = null;
      if (again) {
        again = false;
        run();
      }
    });
    return running;
  }

  let signedIn = !!api.user();
  api.onChange((user) => {
    const now = !!user;
    if (now && !signedIn) run();
    signedIn = now;
  });
  if (signedIn) run();

  return {
    run,
    // A local save or removal goes up shortly after, while signed in
    changed() {
      if (!api.user()) return;
      clearTimeout(timer);
      timer = setTimeout(run, SYNC_DELAY_MS);
    },
  };
}
