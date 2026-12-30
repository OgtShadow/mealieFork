import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { t } from "../i18n/i18n.js";
import { api, unwrap } from "./client.js";

const LIST = ["shopping", "list"];
const CHECK = ["shopping", "check"];

/** For now the app uses the oldest list. The choice of a list comes with the full shopping screen. */
async function firstList() {
  const { items } = await unwrap(api.shopping.lists.getAll(1, 1, { orderBy: "created_at", orderDirection: "asc" }));
  return items[0] ?? null;
}

const firstListId = async () =>
  (await firstList() ?? await unwrap(api.shopping.lists.createOne({ name: t("shopping-list.shopping-list") }))).id;

/** The shopping list with its items, or null when there is no list yet. */
export const useShoppingList = () =>
  useQuery({
    queryKey: LIST,
    queryFn: async () => {
      const list = await firstList();
      return list && unwrap(api.shopping.lists.getOne(list.id));
    },
  });

/** Shows the change at once and takes it back when the server refuses it. */
export function useCheckItem() {
  const client = useQueryClient();
  const patch = (id, checked) => client.setQueryData(LIST, list => list && {
    ...list,
    listItems: list.listItems.map(item => (item.id === id ? { ...item, checked } : item)),
  });

  return useMutation({
    mutationKey: CHECK,
    mutationFn: ({ item, checked }) => unwrap(api.shopping.items.updateOne(item.id, { ...item, checked })),
    onMutate: async ({ item, checked }) => {
      await client.cancelQueries({ queryKey: LIST });
      patch(item.id, checked);
    },
    onError: (_, { item, checked }) => patch(item.id, !checked),
    // While other changes are on their way, a refetch would bring back their old state
    onSettled: () => {
      if (client.isMutating({ mutationKey: CHECK }) === 1) client.invalidateQueries({ queryKey: LIST });
    },
  });
}

/** Both mutations create the first list when there is none. */
function useAddToList(add) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async variables => unwrap(add(await firstListId(), variables)),
    onSuccess: () => client.invalidateQueries({ queryKey: LIST }),
  });
}

export const useAddItem = () =>
  useAddToList((shoppingListId, note) => api.shopping.items.createOne({ shoppingListId, note, quantity: 0 }));

export const useAddRecipe = () =>
  useAddToList((listId, { recipeId, scale }) =>
    api.shopping.lists.addRecipes(listId, [{ recipeId, recipeIncrementQuantity: scale }]));
