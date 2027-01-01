/** The filters with many values. The names are the same in the address, in the API and in old saved links. */
export const KINDS = ["categories", "tags", "tools", "foods"];

/** Filters of old saved links. This app passes them on, but only lets people remove them. */
const FOREIGN = ["queryFilter", "cookbook", "households", "requireAllCategories", "requireAllTags", "requireAllTools", "requireAllFoods"];

const NULLS_LAST = { orderByNullPosition: "last" };
export const SORTS = {
  name: { label: "general.sort-alphabetically", query: { orderBy: "name", orderDirection: "asc" } },
  created: { label: "home.recipes.sort-newest", query: { orderBy: "created_at", orderDirection: "desc" } },
  rating: { label: "home.recipes.sort-rating", query: { orderBy: "rating", orderDirection: "desc", ...NULLS_LAST } },
  time: { label: "home.recipes.sort-time", query: { orderBy: "total_time_seconds", orderDirection: "asc", ...NULLS_LAST } },
  made: { label: "home.recipes.sort-made", ownOnly: true, query: { orderBy: "last_made", orderDirection: "desc", ...NULLS_LAST } },
  random: { label: "general.random", query: { orderBy: "random" } },
};

export function readFilters(params) {
  return {
    ...Object.fromEntries(KINDS.map(kind => [kind, params.getAll(kind)])),
    favorites: params.has("favorites"),
    foreign: FOREIGN.some(name => params.has(name)),
  };
}

export const countFilters = filters => KINDS.filter(kind => filters[kind].length > 0).length + filters.favorites + filters.foreign;

/** Returns the address parameters with some filters changed: { tags: ["id"], favorites: true, search: "" } */
export function changeFilters(params, changes) {
  const next = new URLSearchParams(params);
  for (const [name, value] of Object.entries(changes)) {
    const names = name === "foreign" ? FOREIGN : [name];
    names.forEach(key => next.delete(key));
    if (Array.isArray(value)) value.forEach(item => next.append(name, item));
    else if (value) next.set(name, value === true ? "1" : value);
  }
  return next;
}

/** The query for the recipe list. With a search the best match is first, so the sort does not count. */
export function toQuery(params, { search, sort, seed, userId }) {
  const query = {};
  for (const name of [...KINDS, ...FOREIGN]) {
    const values = params.getAll(name);
    if (values.length > 0) query[name] = [...KINDS, "households"].includes(name) ? values : values[0];
  }
  if (params.has("favorites") && userId) {
    const favorites = `favorited_by.id IN ["${userId}"]`;
    query.queryFilter = query.queryFilter ? `(${query.queryFilter}) AND ${favorites}` : favorites;
  }
  if (search) return { ...query, search };
  return { ...query, ...(SORTS[sort] ?? SORTS.name).query, ...(sort === "random" ? { paginationSeed: seed } : {}) };
}
