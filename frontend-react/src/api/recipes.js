import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

export const useRecipes = () => useQuery({ queryKey: ["recipes", "list"], queryFn: () => unwrap(api.recipes.getAll()) });

export const useRecipe = slug =>
  useQuery({ queryKey: ["recipes", "detail", slug], queryFn: () => unwrap(api.recipes.getOne(slug)) });
