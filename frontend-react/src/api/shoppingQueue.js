import { useSyncExternalStore } from "react";
import { addChange, finishChange } from "../lib/shoppingChanges.js";
import { uuid } from "../lib/uuid.js";

// The queue lives in localStorage, so it survives a reload and is shared by all tabs.
const PREFIX = "mealie.shopping.queue.";
const EMPTY = [];
const listeners = new Set();
let cached = { raw: null, queue: EMPTY };

/** Gives the same array until the queue changes, as useSyncExternalStore needs. */
export function readQueue(userId) {
  const raw = localStorage.getItem(PREFIX + userId);
  if (raw !== cached.raw) cached = { raw, queue: parse(raw) };
  return cached.queue;
}

function parse(raw) {
  try {
    const queue = JSON.parse(raw);
    return Array.isArray(queue) ? queue : EMPTY;
  }
  catch {
    return EMPTY;
  }
}

function change(userId, update) {
  const queue = update(readQueue(userId));
  if (queue.length > 0) localStorage.setItem(PREFIX + userId, JSON.stringify(queue));
  else localStorage.removeItem(PREFIX + userId);
  listeners.forEach(notify => notify());
}

export const enqueue = (userId, item) => change(userId, queue => addChange(queue, { ...item, rev: uuid() }));
export const finish = (userId, sent) => change(userId, queue => finishChange(queue, sent));
export const reject = (userId, sent) =>
  change(userId, queue => queue.map(waiting => (waiting.rev === sent.rev ? { ...waiting, rejected: true } : waiting)));
/** Forgets the changes that the server refused. */
export const dropRejected = userId => change(userId, queue => queue.filter(waiting => !waiting.rejected));
export const dropList = (userId, listId) => change(userId, queue => queue.filter(waiting => waiting.listId !== listId));

/** After a sign-out the next person must not find anything here. */
export function clearQueues() {
  Object.keys(localStorage).filter(key => key.startsWith(PREFIX)).forEach(key => localStorage.removeItem(key));
  listeners.forEach(notify => notify());
}

function subscribe(notify) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export const useQueue = userId => useSyncExternalStore(subscribe, () => readQueue(userId));
