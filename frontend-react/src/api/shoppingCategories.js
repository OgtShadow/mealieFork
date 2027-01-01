import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { locale, t } from "../i18n/i18n.js";
import { applyRules, chooseCategory, phraseOf, productName } from "../lib/shoppingCategories.js";
import { arrangeItems, simplify } from "../lib/shoppingItems.js";
import { starterCategories } from "../lib/starterCategories.js";
import { unwrap } from "./client.js";
import { CATEGORIES_URL, categoriesOptions, shoppingRequests } from "./shoppingClient.js";
import { enqueue, useQueue } from "./shoppingQueue.js";
import { useUser } from "./user.js";

const NO_LABELS = [];

/** The user's own set: { categories, rules }, with the corrections that still wait for the server. */
function useCategorySet() {
  const queue = useQueue(useUser().id);
  return useQuery({
    ...categoriesOptions,
    select: set => ({ categories: set.categories ?? [], rules: applyRules(set.rules ?? [], queue) }),
  }).data;
}

/**
 * How this user sees a list. Without own categories it goes by the labels, which are the same for everyone.
 * `arrange(items)` gives { groups, inCart }, `categoryOf(item)` the own category or null, and `isEmpty` is true
 * only when the server said that there are no own categories.
 */
export function useCategories(list) {
  const set = useCategorySet();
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

/** Gives the user the departments of a shop as their own categories. */
export function useStartCategories() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(shoppingRequests.post(CATEGORIES_URL, starterCategories(department => t(`home.shopping.departments.${department}`)))),
    onSuccess: set => client.setQueryData(categoriesOptions.queryKey, set),
  });
}
