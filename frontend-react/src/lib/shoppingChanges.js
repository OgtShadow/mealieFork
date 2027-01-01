/**
 * Changes of shopping items that wait for the server. There is at most one for each item:
 * { listId, itemId, type: "create" | "update" | "delete", changes, rev, rejected }
 * A `food` without an id is what the user wrote. It becomes a real one when the change goes to the server.
 * The corrections of categories wait in the same queue: { listId: null, type: "rule", changes: { phrase, categoryId } }.
 *
 * `changes` has only the changed fields, so a change that waited for an hour does not undo what another
 * person did in the meantime. `rev` tells whether the user changed the item again while it was sent.
 */

/** Adds a change and joins it with the one that already waits for the same item. */
export function addChange(queue, change) {
  const index = queue.findIndex(waiting => waiting.itemId === change.itemId);
  if (index === -1) return [...queue, change];
  const waiting = queue[index];
  // The server ignores the removal of an item that it does not have, so a waiting "create" needs no special case
  if (waiting.type === "delete") return queue;
  const joined = change.type === "delete" ? change : { ...change, type: waiting.type, changes: { ...waiting.changes, ...change.changes } };
  return queue.with(index, joined);
}

/** Takes a saved change off the queue, but keeps what the user did while it was sent. */
export function finishChange(queue, sent) {
  return queue.flatMap((waiting) => {
    if (waiting.itemId !== sent.itemId) return [waiting];
    if (waiting.rev === sent.rev) return [];
    return [waiting.type === "create" ? { ...waiting, type: "update" } : waiting];
  });
}

/** Shows the waiting changes on top of the items from the server. */
export function applyChanges(items, queue) {
  const byId = new Map(items.map(item => [item.id, item]));
  for (const { itemId, type, changes } of queue) {
    if (type === "delete") byId.delete(itemId);
    // Another person may have removed the item that this one changed
    else if (type === "create" || byId.has(itemId)) byId.set(itemId, { ...byId.get(itemId), ...changes, id: itemId });
  }
  return [...byId.values()];
}

/** What to do after a failed request: "stop" (no connection), "later" (server trouble) or "rejected" (never). */
export function readFailure(error) {
  const status = error.response?.status;
  if (!status || status === 401) return "stop";
  return status >= 500 || status === 408 || status === 429 ? "later" : "rejected";
}
