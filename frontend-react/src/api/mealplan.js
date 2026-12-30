import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

export const useMealPlan = () => useQuery({ queryKey: ["mealplan", "week"], queryFn: () => unwrap(api.mealplans.getAll()) });
