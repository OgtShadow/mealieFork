import { expect, test } from "vitest";
import { groupBySection } from "./sections.js";

test("a title starts a section and the items before it have none", () => {
  const [a, b, c] = [{ id: "a", title: "" }, { id: "b", title: "Sos" }, { id: "c", title: null }];
  expect(groupBySection([a, b, c])).toEqual([
    { title: "", start: 0, items: [a] },
    { title: "Sos", start: 1, items: [b, c] },
  ]);
  expect(groupBySection([])).toEqual([]);
});
