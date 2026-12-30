export const recipePath = (groupSlug, slug) => `/g/${groupSlug}/r/${slug}`;

/** The recipe of a plan entry, in the planned amount and, with `cook`, ready to cook */
export function plannedRecipePath(groupSlug, { recipe, recipeScale = 1 }, cook = false) {
  const params = new URLSearchParams({ ...(recipeScale === 1 ? {} : { scale: recipeScale }), ...(cook ? { cook: "1" } : {}) });
  return recipePath(groupSlug, recipe.slug) + (params.size > 0 ? `?${params}` : "");
}

export const sharedRecipePath = (groupSlug, shareId) => `/g/${groupSlug}/shared/r/${shareId}`;

export const listPath = listId => `/shopping-lists/${listId}`;

/** The list of recipes, for example with { tags: "id" } */
export const recipesPath = (groupSlug, filters) => `/g/${groupSlug}?${new URLSearchParams(filters)}`;

/** `image` changes with every new photo, so the browser can keep the old address in its cache. */
export const recipeImageUrl = recipe =>
  `${import.meta.env.BASE_URL}api/media/recipes/${recipe.id}/images/min-original.webp?version=${encodeURIComponent(recipe.image)}`;
