import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

const BY_NAME = { orderBy: "name", orderDirection: "asc" };

/**
 * The hooks for a simple list on the server, such as tags or webhooks.
 * `changes` are the first parts of the query keys that a change makes old.
 */
export function createResource(queryKey, getClient, { changes = [], params = BY_NAME } = {}) {
  const refresh = client => Promise.all([queryKey, ...changes.map(key => [key])].map(key => client.invalidateQueries({ queryKey: key })));
  // `leave` runs before the refresh, for a page that shows the item: afterwards the page may not exist
  const useChange = (mutationFn, leave) => {
    const client = useQueryClient();
    return useMutation({
      mutationFn,
      onSuccess: (data) => {
        leave?.(data);
        return refresh(client);
      },
    });
  };
  return {
    queryKey,
    // The parameters never change for one list
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    useAll: () => useQuery({ queryKey, queryFn: () => unwrap(getClient().getAll(1, -1, params)), select: data => data.items }),
    /** Creates an item, or updates one that has an id. */
    useSave: leave => useChange(({ id, ...item }) => unwrap(id ? getClient().updateOne(id, { id, ...item }) : getClient().createOne(item)), leave),
    useRemove: leave => useChange(async (ids) => {
      for (const id of ids) await unwrap(getClient().deleteOne(id));
    }, leave),
    /** Puts one item in the place of another: { fromId, toId }. */
    useMerge: () => useChange(({ fromId, toId }) => unwrap(getClient().merge(fromId, toId))),
    useUnused: enabled => useQuery({ queryKey: [...queryKey, "unused"], queryFn: () => unwrap(getClient().getEmpty()), enabled, staleTime: 0 }),
    useChange,
  };
}

const RECIPE_DATA = ["recipes", "shopping", "mealplan"];
// The same keys as in useFilterOptions
export const categories = createResource(["options", "own", "categories"], () => api.categories, { changes: RECIPE_DATA });
export const tags = createResource(["options", "own", "tags"], () => api.tags, { changes: RECIPE_DATA });
export const tools = createResource(["options", "own", "tools"], () => api.tools, { changes: RECIPE_DATA });
export const foods = createResource(["options", "own", "foods"], () => api.foods, { changes: RECIPE_DATA });
export const units = createResource(["options", "own", "units"], () => api.units, { changes: RECIPE_DATA });
export const labels = createResource(["labels"], () => api.multiPurposeLabels, { changes: ["options", "shopping"] });
export const cookbooks = createResource(["cookbooks"], () => api.cookbooks, { changes: ["recipes"] });
cookbooks.useSaveOrder = () => cookbooks.useChange(books => unwrap(api.cookbooks.updateAll(books)));
export const recipeActions = createResource(["recipe-actions"], () => api.groupRecipeActions, { params: { orderBy: "title", orderDirection: "asc" } });
export const webhooks = createResource(["webhooks"], () => api.groupWebhooks, { params: {} });
export const notifiers = createResource(["notifiers"], () => api.groupEventNotifier, { params: {} });
export const planRules = createResource(["plan-rules"], () => api.mealplanRules, { params: {} });
