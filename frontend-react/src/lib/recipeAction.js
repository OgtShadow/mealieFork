const SHARE = /\$\{share-link-expires-seconds-([1-9]\d*)\}/g;

/** The times, in seconds, for which the address of an action needs a shared link. */
export const shareTimes = address => [...new Set([...address.matchAll(SHARE)].map(([, seconds]) => Number(seconds)))];

/** Puts the data of a recipe in the address of an action. `shared` maps the seconds to a shared link. */
export function fillAddress(address, { recipe, scale, page, shared = {} }) {
  const values = {
    url: page,
    id: recipe.id,
    slug: recipe.slug,
    servings: (recipe.recipeServings || 1) * scale,
    yieldQuantity: (recipe.recipeYieldQuantity || 1) * scale,
    yieldText: recipe.recipeYield || "",
  };
  return address
    .replace(SHARE, (field, seconds) => shared[seconds] ?? field)
    .replace(/\$\{(\w+)\}/g, (field, name) => values[name] ?? field);
}
