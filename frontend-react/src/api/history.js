import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, findOne, unwrap } from "./client.js";
import { useSource } from "./source.js";
import { useUser } from "./user.js";

/** What happened to recipes, the newest first. Without `recipeId` for the whole group. */
export function useTimeline({ recipeId, onlyCooked }) {
  const groupId = useUser().groupId;
  const filter = [recipeId ? `recipe_id = "${recipeId}"` : `recipe.group_id = "${groupId}"`, onlyCooked && "event_type = \"comment\""].filter(Boolean).join(" AND ");
  return useInfiniteQuery({
    queryKey: ["recipes", "timeline", filter],
    queryFn: ({ pageParam }) => unwrap(api.recipes.getAllTimelineEvents(pageParam, 30, { orderBy: "timestamp", orderDirection: "desc", queryFilter: filter })),
    initialPageParam: 1,
    getNextPageParam: ({ page, total_pages: pages }) => (page < pages ? page + 1 : undefined),
  });
}

/** The names of some recipes by their ids */
export const useRecipeNames = ids =>
  useQuery({
    queryKey: ["recipes", "names", ids],
    queryFn: () => unwrap(api.recipes.getAll(1, -1, { queryFilter: `id IN [${ids.map(id => `"${id}"`).join(", ")}]` })),
    select: data => new Map(data.items.map(recipe => [recipe.id, recipe])),
    enabled: ids.length > 0,
  });

export const useLastMade = slug =>
  useQuery({ queryKey: ["recipes", "last-made", slug], queryFn: () => findOne(api.households.getCurrentUserHouseholdRecipe(slug)), select: data => data?.lastMade ?? null });

function useRecipeChange(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: ["recipes"] }) });
}

/** Writes in the history that someone cooked a recipe: { subject, message, date, image }. */
export const useSaveCooked = recipe => useRecipeChange(async ({ subject, message, date, image }) => {
  // The end of the day, so it comes after the "new recipe" event of this day
  const timestamp = new Date(`${date}T23:59:59`).toISOString();
  const event = await unwrap(api.recipes.createTimelineEvent({ recipeId: recipe.id, subject, eventType: "comment", eventMessage: message, timestamp }));
  if (image) await unwrap(api.recipes.updateTimelineEventImage(event.id, image, image.name));
  const before = await findOne(api.households.getCurrentUserHouseholdRecipe(recipe.slug));
  if (!before?.lastMade || timestamp > before.lastMade) await unwrap(api.recipes.updateLastMade(recipe.slug, timestamp));
});
export const useDeleteEvent = () => useRecipeChange(id => unwrap(api.recipes.deleteTimelineEvent(id)));

export const useComments = slug => useQuery({ queryKey: ["comments", slug], queryFn: () => unwrap(api.recipes.comments.byRecipe(slug)) });
export function useChangeComments(slug) {
  const client = useQueryClient();
  const options = { onSuccess: () => client.invalidateQueries({ queryKey: ["comments", slug] }) };
  return {
    save: useMutation({ mutationFn: comment => unwrap(api.recipes.comments.createOne(comment)), ...options }),
    remove: useMutation({ mutationFn: id => unwrap(api.recipes.comments.deleteOne(id)), ...options }),
  };
}

/** Recipes that fit the food and the tools at home. */
export function useSuggestions({ foods, tools, ...query }, enabled) {
  const source = useSource();
  return useQuery({
    queryKey: ["recipes", source.key, "suggestions", foods, tools, query],
    queryFn: () => unwrap(source.api.recipes.getSuggestions({ limit: 30, ...query }, foods, tools)),
    select: data => data.items,
    enabled,
  });
}

/** The cookbooks of the group, also for guests. There are few of them, so one cookbook comes from here too. */
export function useCookbooks() {
  const source = useSource();
  return useQuery({
    queryKey: ["cookbooks", source.key],
    queryFn: () => unwrap(source.api.cookbooks.getAll(1, -1, { orderBy: "position", orderDirection: "asc" })),
    select: data => data.items,
  });
}
