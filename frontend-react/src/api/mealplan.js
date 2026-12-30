import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

/** Plan entries between two days (YYYY-MM-DD), both included. */
export const useMealPlan = (start, end) =>
  useQuery({
    queryKey: ["mealplan", start, end],
    queryFn: () => unwrap(api.mealplans.getAll(1, -1, { start_date: start, end_date: end })),
    select: data => data.items,
  });
