import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";
import { useUser } from "./user.js";

const RATINGS = ["user", "ratings"];
const NONE = { rating: null, isFavorite: false };

const useRatings = select =>
  useQuery({ queryKey: RATINGS, queryFn: () => unwrap(api.users.getSelfRatings()), select, enabled: !!useUser() });

/** What the signed-in user thinks about a recipe: { rating, isFavorite }. Undefined until it is loaded. */
export const useOpinion = recipeId =>
  useRatings(({ ratings }) => ratings.find(rating => rating.recipeId === recipeId) ?? NONE).data;

const toFavoriteIds = ({ ratings }) => new Set(ratings.filter(rating => rating.isFavorite).map(rating => rating.recipeId));

/** The ids of the favorite recipes. Empty until they are loaded and for guests. */
export const useFavoriteIds = () => useRatings(toFavoriteIds).data ?? new Set();

/** Saves a part of the opinion, { rating } or { isFavorite }. Shows it at once and takes it back on an error. */
export function useSaveOpinion(recipe) {
  const userId = useUser().id;
  const client = useQueryClient();
  const patch = change => client.setQueryData(RATINGS, data => data && {
    ratings: [
      ...data.ratings.filter(rating => rating.recipeId !== recipe.id),
      { ...(data.ratings.find(rating => rating.recipeId === recipe.id) ?? { recipeId: recipe.id, ...NONE }), ...change },
    ],
  });

  return useMutation({
    mutationFn: ({ rating, isFavorite }) => {
      if (isFavorite === undefined) return unwrap(api.users.setRating(userId, recipe.slug, rating, null));
      return unwrap(isFavorite ? api.users.addFavorite(userId, recipe.slug) : api.users.removeFavorite(userId, recipe.slug));
    },
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey: RATINGS });
      const before = client.getQueryData(RATINGS)?.ratings.find(rating => rating.recipeId === recipe.id) ?? NONE;
      patch(change);
      return before;
    },
    onError: (_, change, before) => before && patch(before),
    onSettled: () => Promise.all([
      client.invalidateQueries({ queryKey: RATINGS }),
      client.invalidateQueries({ queryKey: ["recipes"] }),
    ]),
  });
}
