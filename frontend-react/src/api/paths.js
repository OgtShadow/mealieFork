export const recipePath = (groupSlug, slug) => `/g/${groupSlug}/r/${slug}`;

/** The recipe of a plan entry, in the planned amount and, with `cook`, ready to cook */
export function plannedRecipePath(groupSlug, { recipe, recipeScale = 1 }, cook = false) {
  const params = new URLSearchParams({ ...(recipeScale === 1 ? {} : { scale: recipeScale }), ...(cook ? { cook: "1" } : {}) });
  return recipePath(groupSlug, recipe.slug) + (params.size > 0 ? `?${params}` : "");
}

export const sharedRecipePath = (groupSlug, shareId) => `/g/${groupSlug}/shared/r/${shareId}`;

/** Opens the form of a recipe, with `parse` also splits its plain ingredients */
export const editRecipePath = (groupSlug, slug, parse = false) => `${recipePath(groupSlug, slug)}?edit=true${parse ? "&parse=true" : ""}`;

/** A way to add a recipe: "url", "html", "ai", "bulk", "zip" or "new" */
export const createRecipePath = (groupSlug, way) => `/g/${groupSlug}/r/create/${way}`;

/** One cookbook, or the list of them without `slug` */
export const cookbookPath = (groupSlug, slug) => `/g/${groupSlug}/cookbooks${slug ? `/${slug}` : ""}`;

export const eventImageUrl = event => `${import.meta.env.BASE_URL}api/media/recipes/${event.recipeId}/images/timeline/${event.id}/min-original.webp`;

export const recipeAssetUrl = (recipe, fileName) =>
  `${import.meta.env.BASE_URL}api/media/recipes/${recipe.id}/assets/${encodeURIComponent(fileName)}`;

export const listPath = listId => `/shopping-lists/${listId}`;

/** The list of recipes, for example with { tags: "id" } */
export const recipesPath = (groupSlug, filters) => `/g/${groupSlug}?${new URLSearchParams(filters)}`;

/** `image` changes with every new photo, so the browser can keep the old address in its cache. */
export const recipeImageUrl = recipe =>
  `${import.meta.env.BASE_URL}api/media/recipes/${recipe.id}/images/min-original.webp?version=${encodeURIComponent(recipe.image)}`;
