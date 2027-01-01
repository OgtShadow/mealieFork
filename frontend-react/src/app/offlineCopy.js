// A copy of the data that shopping needs, so the app can also start where the server cannot be reached.
const KEY = "mealie.offline";
const KEPT = [["user", "self"], ["shopping"]];
const WAIT_MS = 500;

const isKept = queryKey => KEPT.some(prefix => prefix.every((part, index) => queryKey[index] === part));

/** Saves the data on the device whenever a new version comes. Call once. */
export function keepOfflineCopy(client, getUserId) {
  // Otherwise a list that was not on the screen for some time would also disappear from the copy
  KEPT.forEach(prefix => client.setQueryDefaults(prefix, { gcTime: Infinity }));
  let timer;
  client.getQueryCache().subscribe(({ type, action, query }) => {
    if (type !== "updated" || action.type !== "success" || !isKept(query.queryKey)) return;
    clearTimeout(timer);
    timer = setTimeout(() => save(client, getUserId()), WAIT_MS);
  });
}

function save(client, userId) {
  if (!userId) return;
  const entries = client.getQueryCache().getAll()
    .filter(({ queryKey, state }) => isKept(queryKey) && state.data !== undefined)
    .map(({ queryKey, state }) => ({ queryKey, data: state.data, updatedAt: state.dataUpdatedAt }));
  try {
    localStorage.setItem(KEY, JSON.stringify({ userId, entries }));
  }
  catch {
    // The storage is full. Everything still works with a connection.
  }
}

/** Brings the copy back for its owner. For anyone else, also for nobody, it removes the copy. */
export function restoreOfflineCopy(client, userId) {
  const copy = read();
  if (!copy || copy.userId !== userId) {
    localStorage.removeItem(KEY);
    return;
  }
  copy.entries.forEach(({ queryKey, data, updatedAt }) => client.setQueryData(queryKey, data, { updatedAt }));
}

function read() {
  try {
    const copy = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(copy?.entries) ? copy : null;
  }
  catch {
    return null;
  }
}
