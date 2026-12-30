export const recipePath = (groupSlug, slug) => `/g/${groupSlug}/r/${slug}`;

export const sharedRecipePath = (groupSlug, shareId) => `/g/${groupSlug}/shared/r/${shareId}`;

export const listPath = listId => `/shopping-lists/${listId}`;

/** The list of recipes, for example with { tags: "id" } */
export const recipesPath = (groupSlug, filters) => `/g/${groupSlug}?${new URLSearchParams(filters)}`;

/** `image` changes with every new photo, so the browser can keep the old address in its cache. */
export const recipeImageUrl = recipe =>
  `${import.meta.env.BASE_URL}api/media/recipes/${recipe.id}/images/min-original.webp?version=${encodeURIComponent(recipe.image)}`;
