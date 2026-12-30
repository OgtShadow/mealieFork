import { expect, test } from "vitest";
import { changeFilters, countFilters, readFilters, toQuery } from "./recipeFilters.js";

const params = text => new URLSearchParams(text);

test("reads and changes the filters in the address", () => {
  const start = params("search=soup&tags=a&tags=b&page=x");
  expect(readFilters(start).tags).toEqual(["a", "b"]);
  expect(changeFilters(start, { tags: ["c"], favorites: true }).toString()).toBe("search=soup&page=x&tags=c&favorites=1");
  expect(changeFilters(start, { tags: [], search: "" }).toString()).toBe("page=x");
});

test("keeps the filters of old links and removes them together", () => {
  const old = params("tags=a&requireAllTags=true&queryFilter=rating >= 4");
  expect(toQuery(old, { sort: "name" })).toEqual({
    tags: ["a"], requireAllTags: "true", queryFilter: "rating >= 4", orderBy: "name", orderDirection: "asc",
  });
  expect(countFilters(readFilters(old))).toBe(2);
  expect(changeFilters(old, { foreign: false }).toString()).toBe("tags=a");
});

test("favorites join an old filter", () =>
  expect(toQuery(params("favorites=1&queryFilter=rating >= 4"), { search: "x", userId: "u" }).queryFilter)
    .toBe("(rating >= 4) AND favorited_by.id IN [\"u\"]"));

test("a search beats the sort, and a random order gets its seed", () => {
  expect(toQuery(params(""), { search: "x", sort: "rating" })).toEqual({ search: "x" });
  expect(toQuery(params(""), { sort: "random", seed: "7" })).toEqual({ orderBy: "random", paginationSeed: "7" });
  expect(toQuery(params(""), { sort: "unknown" }).orderBy).toBe("name");
});
