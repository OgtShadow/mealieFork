import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { t } from "../i18n/i18n.js";
import { applyChanges } from "../lib/shoppingChanges.js";
import { chooseList } from "../lib/shoppingItems.js";
import { uuid } from "../lib/uuid.js";
import { api, unwrap } from "./client.js";
import { listOptions, shopping } from "./shoppingClient.js";
import { dropList, dropRejected, enqueue, useQueue } from "./shoppingQueue.js";
import { useConnected } from "./shoppingSync.js";
import { useUser } from "./user.js";

const LISTS = ["shopping", "lists"];
const LAST_LIST = "mealie.shopping.list";
const POLL_MS = 10_000;

/** All lists of the household. */
export const useShoppingLists = () =>
  useQuery({
    queryKey: LISTS,
    queryFn: () => unwrap(shopping.lists.getAll(1, -1, { orderBy: "name", orderDirection: "asc" })),
    networkMode: "always",
    select: data => data.items,
  });

export const rememberList = listId => localStorage.setItem(LAST_LIST, listId);

/** The list that new things go to, or undefined when there is none. */
export function useCurrentList(lists) {
  const userId = useUser().id;
  const [lastId] = useState(() => localStorage.getItem(LAST_LIST));
  return chooseList(lists, lastId, userId);
}

/** One list with the waiting changes already on it. Others may shop at the same time, so it refreshes itself. */
export function useShoppingList(listId) {
  const queue = useQueue(useUser().id);
  return useQuery({
    ...listOptions(listId),
    staleTime: 0,
    refetchInterval: POLL_MS,
    select: list => ({ ...list, listItems: applyChanges(list.listItems, queue.filter(waiting => waiting.listId === listId)) }),
  });
}

/** What the user should know about unsaved changes. */
export function useSyncState() {
  const queue = useQueue(useUser().id);
  const rejected = queue.filter(waiting => waiting.rejected).length;
  return { connected: useConnected(), waiting: queue.length - rejected, rejected };
}

/** Changes of items show at once and reach the server when it answers (see shoppingSync.js). */
export function useItemActions(list) {
  const userId = useUser().id;
  const send = (type, itemId, changes) => enqueue(userId, { listId: list.id, itemId, type, changes });
  const now = () => new Date().toISOString();
  return {
    add: note => send("create", uuid(), {
      note, quantity: 0, checked: false, createdAt: now(),
      position: Math.max(-1, ...list.listItems.map(item => item.position ?? 0)) + 1,
    }),
    update: (item, changes) => send("update", item.id, { ...changes, updatedAt: now() }),
    remove: items => items.forEach(item => send("delete", item.id)),
    dropRejected: () => dropRejected(userId),
  };
}

/** Changes of the lists themselves need a connection. */
function useListMutation(mutationFn, onSuccess) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      onSuccess?.(data, variables);
      return client.invalidateQueries({ queryKey: LISTS });
    },
  });
}

export const useCreateList = () =>
  useListMutation(name => unwrap(api.shopping.lists.createOne({ name })), list => rememberList(list.id));

export function useRenameList() {
  const client = useQueryClient();
  return useListMutation(async ({ id, name }) => {
    // The server replaces the whole list, so send the newest one
    const list = await unwrap(api.shopping.lists.getOne(id));
    return unwrap(api.shopping.lists.updateOne(id, { ...list, name }));
  }, (_, { id }) => client.invalidateQueries({ queryKey: listOptions(id).queryKey }));
}

export function useDeleteList() {
  const userId = useUser().id;
  return useListMutation(id => unwrap(api.shopping.lists.deleteOne(id)), (_, id) => dropList(userId, id));
}

/**
 * Adds recipes to a list: { listId, recipes: [{ recipeId, recipeIncrementQuantity, recipeIngredients }] }.
 * Without a list it creates the first one. Without `recipeIngredients` the server adds everything except
 * the food that is always at home.
 */
export function useAddRecipes() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ listId, recipes }) => {
      const id = listId ?? (await unwrap(api.shopping.lists.createOne({ name: t("shopping-list.shopping-list") }))).id;
      return unwrap(api.shopping.lists.addRecipes(id, recipes));
    },
    onSuccess: (list) => {
      rememberList(list.id);
      return client.invalidateQueries({ queryKey: ["shopping"] });
    },
  });
}
