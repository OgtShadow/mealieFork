import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

/** The working links to a recipe: { id, expiresAt }, the newest first. */
export const useShareLinks = recipeId =>
  useQuery({
    queryKey: ["share", recipeId],
    queryFn: () => unwrap(api.recipes.share.getAll(1, -1, { recipe_id: recipeId })),
    select: links => links
      .filter(link => new Date(link.expiresAt) > new Date())
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });

function useChangeLinks(recipeId, mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: ["share", recipeId] }) });
}

export const useCreateShareLink = recipeId =>
  useChangeLinks(recipeId, days =>
    unwrap(api.recipes.share.createOne({ recipeId, expiresAt: new Date(Date.now() + days * 86_400_000).toISOString() })));

export const useDeleteShareLink = recipeId =>
  useChangeLinks(recipeId, id => unwrap(api.recipes.share.deleteOne(id)));
