import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";
import { requests } from "./http.js";
import { PublicApi } from "./mealie/index.ts";
import { useSource } from "./source.js";

const PAGE_SIZE = 24;
const shared = new PublicApi(requests).shared;

/** Gives null when the server does not have it. */
async function findOne(request) {
  const { data, error } = await request;
  if (error && error.response?.status !== 404) throw error;
  return data;
}

/** Recipes page by page. For `query` see lib/recipeFilters.js. */
export function useRecipes(query) {
  const source = useSource();
  return useInfiniteQuery({
    queryKey: ["recipes", source.key, "list", query],
    queryFn: ({ pageParam }) => unwrap(source.api.recipes.search({ page: pageParam, perPage: PAGE_SIZE, ...query })),
    initialPageParam: 1,
    getNextPageParam: ({ page, total_pages: pages }) => (page < pages ? page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

/** Recipes that were cooked, starting from the one cooked longest ago. */
export const useForgottenRecipes = () =>
  useQuery({
    queryKey: ["recipes", "forgotten"],
    queryFn: () => unwrap(api.recipes.search({ page: 1, perPage: 4, orderBy: "last_made", orderDirection: "asc", queryFilter: "last_made IS NOT NULL" })),
    select: data => data.items,
  });

/** Gives null when the recipe does not exist. */
export function useRecipe(slug) {
  const source = useSource();
  return useQuery({
    queryKey: ["recipes", source.key, "detail", slug],
    queryFn: () => findOne(source.api.recipes.getOne(slug)),
  });
}

/** The recipe behind a shared link, or null when the link expired. */
export const useSharedRecipe = id =>
  useQuery({ queryKey: ["recipes", "shared", id], queryFn: () => findOne(shared.getShared(id)) });

/** The values of a filter: `kind` is "categories", "tags", "tools" or "foods". */
export function useFilterOptions(kind) {
  const source = useSource();
  return useQuery({
    queryKey: ["options", source.key, kind],
    queryFn: () => unwrap(source.api[kind].getAll(1, -1, { orderBy: "name", orderDirection: "asc" })),
    select: data => data.items,
  });
}
