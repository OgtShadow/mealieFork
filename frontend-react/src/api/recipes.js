import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

const PAGE_SIZE = 24;

/** Recipes page by page. Without a search they are in alphabetical order, with one the best match is first. */
export const useRecipes = ({ search, category }) =>
  useInfiniteQuery({
    queryKey: ["recipes", "list", { search, category }],
    queryFn: ({ pageParam }) => unwrap(api.recipes.search({
      page: pageParam,
      perPage: PAGE_SIZE,
      ...(search ? { search } : { orderBy: "name", orderDirection: "asc" }),
      ...(category ? { categories: [category] } : {}),
    })),
    initialPageParam: 1,
    getNextPageParam: ({ page, total_pages: pages }) => (page < pages ? page + 1 : undefined),
    placeholderData: keepPreviousData,
  });

/** Recipes that were cooked, starting from the one cooked longest ago. */
export const useForgottenRecipes = () =>
  useQuery({
    queryKey: ["recipes", "forgotten"],
    queryFn: () => unwrap(api.recipes.search({ page: 1, perPage: 4, orderBy: "last_made", orderDirection: "asc", queryFilter: "last_made IS NOT NULL" })),
    select: data => data.items,
  });

/** Gives null when the recipe does not exist. */
export const useRecipe = slug =>
  useQuery({
    queryKey: ["recipes", "detail", slug],
    queryFn: async () => {
      const { data, error } = await api.recipes.getOne(slug);
      if (error && error.response?.status !== 404) throw error;
      return data;
    },
  });

export const useCategories = () =>
  useQuery({ queryKey: ["categories"], queryFn: () => unwrap(api.categories.getAll()), select: data => data.items });
