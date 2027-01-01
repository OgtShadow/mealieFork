import { expect, test } from "vitest";
import { loadCatalog } from "./catalog.js";
import { DEPARTMENTS } from "./departments.js";
import { findDepartment } from "./shoppingCategories.js";

test.each(["pl", "en"])("the dictionary knows every product of the catalog: %s", async (language) => {
  const names = (await loadCatalog(language)).map(({ name }) => name);
  expect(names.length).toBeGreaterThan(600);
  expect(names.filter(name => !findDepartment(name, language))).toEqual([]);
  // Nobody starts with an empty department
  const counts = Object.groupBy(names, name => findDepartment(name, language).department);
  expect(Object.keys(DEPARTMENTS[language]).filter(department => !(counts[department]?.length >= 5))).toEqual([]);
});

test.each([
  ["frozen", "ciasto filo"], ["bakery", "ciasto do pizzy"], ["drinks", "piwo imbirowe"], ["produce", "kiełek fasoli"], ["spices", "papryka aleppo"],
  ["spices", "nasiono kopru włoskiego"], ["canned", "masło jabłkowe"], ["canned", "karczoch konserwowy"], ["canned", "marynowana cytryna"],
  ["canned", "zielone chili pokrojone w kostkę"], ["sauces", "syrop z agawy"], ["produce", "papryczka jalapeño"], ["spices", "płatek chili"], ["dairy", "kaszkawał"], ["alcohol", "miodu pitnego"],
])("%s: %s", (department, name) => {
  expect(findDepartment(name, "pl")?.department).toBe(department);
});
