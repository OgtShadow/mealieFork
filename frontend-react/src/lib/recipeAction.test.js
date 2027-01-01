import { expect, test } from "vitest";
import { fillAddress, shareTimes } from "./recipeAction.js";

const recipe = { id: "1", slug: "pasta", recipeServings: 2, recipeYield: "pieces" };

test("the address of an action gets the data of the recipe", () => {
  const address = "app://add?u=${url}&s=${slug}&n=${servings}&q=${yieldQuantity}&t=${yieldText}&x=${other}";
  expect(fillAddress(address, { recipe, scale: 2, page: "http://home/r" })).toBe("app://add?u=http://home/r&s=pasta&n=4&q=2&t=pieces&x=${other}");
});

test("an action can need shared links for some time", () => {
  const address = "https://a.b/?a=${share-link-expires-seconds-20}&b=${share-link-expires-seconds-60}&c=${share-link-expires-seconds-20}&d=${share-link-expires-seconds-0}";
  expect(shareTimes(address)).toEqual([20, 60]);
  expect(fillAddress(address, { recipe, scale: 1, page: "", shared: { 20: "A", 60: "B" } })).toBe("https://a.b/?a=A&b=B&c=A&d=${share-link-expires-seconds-0}");
});
