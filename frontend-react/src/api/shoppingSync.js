import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { applyChanges, readFailure } from "../lib/shoppingChanges.js";
import { findOne, unwrap } from "./client.js";
import { CATEGORIES_URL, categoriesOptions, listOptions, shopping, shoppingRequests } from "./shoppingClient.js";
import { resolveProduct } from "./shoppingProducts.js";
import { finish, readQueue, reject, useQueue } from "./shoppingQueue.js";
import { useUser } from "./user.js";

const RETRY_MS = 10_000;

// A phone in a shop can be online and still not reach a server at home, so only a failed request counts.
let connected = true;
const listeners = new Set();
function setConnected(value) {
  connected = value;
  listeners.forEach(notify => notify());
}
const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
export const useConnected = () => useSyncExternalStore(subscribe, () => connected);

let running = null;
/** Sends the waiting changes one by one. Callers at the same time share one run. */
export function flush(client, userId) {
  running ??= send(client, userId).finally(() => {
    running = null;
  });
  return running;
}

async function send(client, userId) {
  const tried = new Set();
  const changedLists = new Set();
  const next = () => readQueue(userId).find(waiting => !waiting.rejected && !tried.has(waiting.rev));

  for (let waiting = next(); waiting; waiting = next()) {
    tried.add(waiting.rev);
    try {
      if (waiting.type === "rule") {
        await sendRule(client, waiting.changes);
        finish(userId, waiting);
        setConnected(true);
        continue;
      }
      const sent = { ...waiting, changes: await resolveProduct(client, waiting.changes) };
      await sendOne(sent);
      const { queryKey } = listOptions(waiting.listId);
      // An answer that is on its way does not know about this change yet
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, list => list && { ...list, listItems: applyChanges(list.listItems, [sent]) });
      finish(userId, waiting);
      changedLists.add(waiting.listId);
      setConnected(true);
    }
    catch (error) {
      const failure = readFailure(error);
      if (failure === "rejected") reject(userId, waiting);
      else setConnected(false);
      if (failure === "stop") break;
    }
  }
  // The server may have joined two items or found a label
  await Promise.all([...changedLists].map(listId => client.invalidateQueries({ queryKey: listOptions(listId).queryKey })));
}

async function sendOne({ listId, itemId, type, changes }) {
  if (type === "delete") return unwrap(shopping.items.deleteMany([{ id: itemId }]));
  // Always the newest state: the server replaces the whole item, with what another person has just changed
  const current = await findOne(shopping.items.getOne(itemId));
  // An earlier try may have reached the server, although its answer did not come back
  if (current) return unwrap(shopping.items.updateOne(itemId, { ...current, ...changes }));
  if (type === "create") return unwrap(shopping.items.createOne({ ...changes, id: itemId, shoppingListId: listId }));
  // Another person removed the item, so there is nothing to change
}

async function sendRule(client, rule) {
  const { queryKey } = categoriesOptions;
  const set = await findOne(shoppingRequests.put(`${CATEGORIES_URL}/rules`, rule));
  await client.cancelQueries({ queryKey });
  if (set) client.setQueryData(queryKey, set);
  // The user removed the category on another device, so there is nothing to remember
  else await client.invalidateQueries({ queryKey });
}

/** Keeps sending the waiting changes, on every page. Use it once, in the shell of the app. */
export function useShoppingSync() {
  const client = useQueryClient();
  const userId = useUser()?.id;
  const queue = useQueue(userId);

  useEffect(() => {
    if (!userId || !queue.some(waiting => !waiting.rejected)) return;
    const run = () => void flush(client, userId);
    run();
    const timer = setInterval(run, RETRY_MS);
    window.addEventListener("online", run);
    window.addEventListener("focus", run);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", run);
      window.removeEventListener("focus", run);
    };
  }, [client, userId, queue]);
}
