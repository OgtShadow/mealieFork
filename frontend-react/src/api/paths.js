export const recipePath = (groupSlug, slug) => `/g/${groupSlug}/r/${slug}`;

/** `image` changes with every new photo, so the browser can keep the old address in its cache. */
export const recipeImageUrl = recipe =>
  `${import.meta.env.BASE_URL}api/media/recipes/${recipe.id}/images/min-original.webp?version=${encodeURIComponent(recipe.image)}`;
