import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { moveEntry } from "../lib/mealPlan.js";
import { api, unwrap } from "./client.js";

const planKey = (start, end) => ["mealplan", start, end];

/** Plan entries between two days (YYYY-MM-DD), both included, with the entries for whole weeks. */
export const useMealPlan = (start, end) =>
  useQuery({
    queryKey: planKey(start, end),
    queryFn: () => unwrap(api.mealplans.getAll(1, -1, { start_date: start, end_date: end, include_week_entries: true })),
    select: data => data.items,
  });

function usePlanMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    // Also after an error: another person may have changed the plan
    onSettled: () => client.invalidateQueries({ queryKey: ["mealplan"] }),
  });
}

/** Creates an entry, or changes the given one: { entry, changes }. */
export const useSaveEntry = () =>
  usePlanMutation(({ entry, changes }) => unwrap(entry
    ? api.mealplans.updateOne(entry.id, { ...entry, ...changes })
    : api.mealplans.createOne(changes)));

export const useDeleteEntry = () => usePlanMutation(id => unwrap(api.mealplans.deleteOne(id)));

/**
 * Plans a random recipe by the rules of the household: { date, endDate, entryType }. With `replaced`
 * it takes the place of that entry. The server answers 404 when no recipe matches the rules.
 */
export const useRandomEntry = () =>
  usePlanMutation(async ({ replaced, ...place }) => {
    const entry = await unwrap(api.mealplans.setRandom(place));
    // Only now, so a failure does not leave an empty place
    if (replaced) await unwrap(api.mealplans.deleteOne(replaced.id));
    return entry;
  });

const ORDER = ["mealplan-order"];

/** Moves an entry between the shown days: move(id, place, index), see moveEntry. It shows at once. */
export function useMoveEntry(start, end) {
  const client = useQueryClient();
  const queryKey = planKey(start, end);
  const { mutate, isError } = useMutation({
    mutationKey: ORDER,
    // One after another, or an older order could win
    scope: { id: "mealplan-order" },
    mutationFn: days => unwrap(api.mealplans.reorder(days)),
    // Not before the last move, or the entries would jump back for a moment
    onSettled: () => (client.isMutating({ mutationKey: ORDER }) > 1 ? null : client.invalidateQueries({ queryKey: ["mealplan"] })),
  });
  const move = async (id, place, index) => {
    // An answer that is on its way does not know about this move yet
    await client.cancelQueries({ queryKey });
    const data = client.getQueryData(queryKey);
    const moved = moveEntry(data?.items ?? [], id, place, index);
    if (!moved) return;
    client.setQueryData(queryKey, { ...data, items: moved.entries });
    mutate(moved.days);
  };
  return { move, isError };
}
