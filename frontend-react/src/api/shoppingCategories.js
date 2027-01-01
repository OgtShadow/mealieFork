import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { locale, t } from "../i18n/i18n.js";
import { loadCatalog } from "../lib/catalog.js";
import { applyRules, chooseCategory, findProposals, findUnknown, listProducts, phraseOf, productName } from "../lib/shoppingCategories.js";
import { arrangeItems, simplify } from "../lib/shoppingItems.js";
import { starterCategories } from "../lib/starterCategories.js";
import { findOne, unwrap } from "./client.js";
import { foods } from "./resource.js";
import { aiRequests, CATEGORIES_URL, categoriesOptions, shopping, shoppingRequests } from "./shoppingClient.js";
import { enqueue, useQueue } from "./shoppingQueue.js";
import { useUser } from "./user.js";

const NO_LABELS = [];
/** People often add a few products in a row, and then one question is enough. */
const ASK_MS = 2000;
const ASK_AGAIN_MS = 5 * 60_000;
const MOST_PHRASES = 20;

/** The query of the user's own set: { categories, rules, guesses, hasAiKey }, with the corrections that still wait for the server. */
export function useCategorySet() {
  const queue = useQueue(useUser().id);
  return useQuery({
    ...categoriesOptions,
    // The app starts with the copy on the device, which may miss a change made just before a reload
    staleTime: 0,
    select: set => ({ categories: set.categories ?? [], rules: applyRules(set.rules ?? [], queue), guesses: set.guesses ?? [], hasAiKey: !!set.hasAiKey }),
  });
}

/**
 * How this user sees a list. Without own categories it goes by the labels, which are the same for everyone.
 * `arrange(items)` gives { groups, inCart }, `categoryOf(item)` the own category or null, and `isEmpty` is true
 * only when the server said that there are no own categories.
 */
export function useCategories(list) {
  const { data: set } = useCategorySet();
  const categories = set?.categories ?? NO_LABELS;
  const isOwn = categories.length > 0;
  const categoryOf = item => chooseCategory(item, set, locale.slice(0, 2));
  return {
    categories,
    isOwn,
    isEmpty: !!set && !isOwn,
    categoryOf,
    arrange: items => (isOwn
      ? arrangeItems(items, categories.map(({ id, position }) => ({ labelId: id, position })), categoryOf)
      : arrangeItems(items, list.labelSettings)),
  };
}

/** Remembers the category of a product, for this item and the next ones. Works without a connection, too. */
export function useRememberCategory() {
  const userId = useUser().id;
  return (item, categoryId) => {
    const phrase = phraseOf(productName(item)).slice(0, 255);
    if (phrase) enqueue(userId, { listId: null, itemId: `rule:${simplify(phrase)}`, type: "rule", changes: { phrase, categoryId } });
  };
}

/**
 * Everything that this user can buy, as far as the app knows: the foods of the recipes, what is on the lists now, the
 * products with a correction, and the catalog of the app. Gives a query of { key, name, item, ruleId, category }, where `ruleId` is the saved correction.
 */
export function useProducts() {
  const known = foods.useAll();
  const { data: bought, isPending } = useQuery({
    // Not under "shopping", because the device keeps a copy of everything there
    queryKey: ["products", "bought"],
    staleTime: 0,
    queryFn: () => unwrap(shopping.items.getAll(1, -1)),
    select: data => data.items,
  });
  const language = locale.slice(0, 2);
  const { data: catalog, isPending: isLoading } = useQuery({ queryKey: ["products", "catalog", language], queryFn: () => loadCatalog(language), staleTime: Infinity });
  const { data: set } = useCategorySet();
  const data = useMemo(() => (known.data && set && !isPending && !isLoading
    ? listProducts({ foods: known.data, items: bought, rules: set.rules, catalog }, locale).map(product => ({ ...product, category: chooseCategory(product.item, set, language) }))
    : undefined), [known.data, bought, isPending, catalog, isLoading, set, language]);
  return { ...known, data };
}

/** Changes of the set itself need a connection. The server answers with the whole new set. */
function useSetMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (variables) => {
      const set = await mutationFn(variables);
      // An answer that is on its way does not know about this change yet
      await client.cancelQueries({ queryKey: categoriesOptions.queryKey });
      client.setQueryData(categoriesOptions.queryKey, set);
    },
    // A change of many categories may have stopped half way
    onError: () => client.invalidateQueries({ queryKey: categoriesOptions.queryKey }),
  });
}

/**
 * Asks the AI about the products of a list that nobody can place. Use it once, on the page of the list.
 * Gives { proposals, failure }: what waits for a decision, and "key" when the service refuses the key.
 */
export function useAskAi(items) {
  const { data: set } = useCategorySet();
  const language = locale.slice(0, 2);
  const askedRef = useRef(new Set());
  const { mutate, reset, isPending, isError, error } = useSetMutation(phrases => unwrap(aiRequests.post(`${CATEGORIES_URL}/guesses`, { phrases })));
  const proposals = useMemo(() => (set ? findProposals(items, set, language) : []), [items, set, language]);
  const isReady = set?.hasAiKey && set.categories.length > 0;
  // A text, because the list makes new arrays all the time and the wait must not start again each time
  const unknown = isReady ? findUnknown(items.filter(({ checked }) => !checked), set, language).map(phrase => phrase.slice(0, 255)).join("\n") : "";

  useEffect(() => {
    if (!isError) return;
    const timer = setTimeout(reset, ASK_AGAIN_MS);
    return () => clearTimeout(timer);
  }, [isError, reset]);

  useEffect(() => {
    const phrases = unknown.split("\n").filter(phrase => phrase && !askedRef.current.has(phrase)).slice(0, MOST_PHRASES);
    if (phrases.length === 0 || isPending || isError) return;
    const timer = setTimeout(() => mutate(phrases, {
      // The server answers each of them, so nothing here can ask without an end
      onSuccess: () => phrases.forEach(phrase => askedRef.current.add(phrase)),
    }), ASK_MS);
    return () => clearTimeout(timer);
  }, [unknown, isPending, isError, mutate]);

  return { proposals, failure: error?.response?.status === 400 ? "key" : null };
}

/** The product goes back to "other", and nobody asks about it again: takes the id of the guess. */
export const useRefuseGuess = () => useSetMutation(async id =>
  await findOne(shoppingRequests.delete(`${CATEGORIES_URL}/guesses/${id}`)) ?? categoriesOptions.queryFn());

/** Saves the key of the AI service, after the server has checked it. */
export const useSaveAiKey = () => useSetMutation(apiKey => unwrap(aiRequests.put(`${CATEGORIES_URL}/ai-key`, { apiKey })));
export const useRemoveAiKey = () => useSetMutation(async () =>
  await findOne(shoppingRequests.delete(`${CATEGORIES_URL}/ai-key`)) ?? categoriesOptions.queryFn());

/**
 * Gives the product of an item the name without typos. Everyone in the group sees it. When there is a food with that
 * name already, the item gets it instead, and `onReplace(item, food)` saves that. The old name becomes an alias, so
 * that it finds the same product next time.
 */
export function useCorrectName(onReplace) {
  const save = foods.useSave();
  const { data: known } = foods.useAll();
  return (item, name) => {
    const other = known?.find(food => food.id !== item.food.id && simplify(food.name) === simplify(name));
    const food = { ...(other ?? { ...item.food, name }) };
    food.aliases = [...(food.aliases ?? []), { name: item.food.name }];
    save.mutate(food);
    if (other) onReplace(item, food);
  };
}

/** Gives the user the departments of a shop as their own categories. */
export const useStartCategories = () =>
  useSetMutation(() => unwrap(shoppingRequests.post(CATEGORIES_URL, starterCategories(department => t(`home.shopping.departments.${department}`)))));

/** Saves the order of the own categories, for all lists: takes their ids. */
export const useOrderCategories = () => useSetMutation(ids => unwrap(shoppingRequests.put(`${CATEGORIES_URL}/order`, ids)));

/** Forgets corrections, so the app chooses the category again: takes their ids. */
export const useForgetCategories = () => useSetMutation(async (ruleIds) => {
  let set;
  // Another device may have forgotten some of them already
  for (const id of ruleIds) set = await findOne(shoppingRequests.delete(`${CATEGORIES_URL}/rules/${id}`)) ?? set;
  return set ?? categoriesOptions.queryFn();
});

/** Puts a copy of another person's set in the place of the own one. */
export const useCopyCategories = () => useSetMutation(userId => unwrap(shoppingRequests.post(`${CATEGORIES_URL}/copy-from/${userId}`, {})));

/** The own categories in the shape that ui/CrudList.jsx needs. */
export const ownCategories = {
  useAll() {
    const query = useCategorySet();
    return { ...query, data: query.data?.categories };
  },
  useSave: () => useSetMutation(({ id, name, color, department, labelId }) => {
    const category = { name, color, department: department || null, labelId: labelId ?? null };
    return unwrap(id ? shoppingRequests.put(`${CATEGORIES_URL}/${id}`, category) : shoppingRequests.post(CATEGORIES_URL, [category]));
  }),
  useRemove: () => useSetMutation(async (ids) => {
    let set;
    for (const id of ids) set = await unwrap(shoppingRequests.delete(`${CATEGORIES_URL}/${id}`));
    return set;
  }),
};
