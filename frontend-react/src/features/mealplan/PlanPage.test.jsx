import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { queryClient } from "../../app/queryClient.js";
import { startSession } from "../../app/session.js";
import { t } from "../../i18n/i18n.js";
import { nextDays } from "../../lib/days.js";
import { openApp } from "../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../test/server.js";

const PLAN = "/api/households/mealplans";
const PAGE = "/household/mealplan/planner/view";
const soup = { id: "r1", slug: "soup", name: "Soup", recipeServings: 4 };
const monday = { date: "2026-12-28", endDate: null };
let entries;
let sent;
let noMatch;

/** A server that keeps the plan. The week starts on Monday. */
beforeEach(() => {
  queryClient.clear();
  localStorage.clear();
  setCookie(makeToken("u1"));
  startSession();
  sent = [];
  noMatch = false;
  entries = [
    { id: 1, ...monday, entryType: "lunch", position: 0, recipe: soup, recipeId: "r1", recipeScale: 2, title: "", text: "" },
    { id: 2, ...monday, entryType: "dinner", position: 1, recipe: null, title: "Pizza", text: "", recipeScale: 1 },
  ];
  fakeServer(({ method, url, data }) => {
    if (url === "/api/users/self") return [200, { id: "u1", username: "anna", groupSlug: "home" }];
    if (url === "/api/households/self") return [200, { preferences: { firstDayOfWeek: 1 } }];
    if (!url.startsWith(PLAN)) return [200, { page: 1, total_pages: 1, items: url.includes("/recipes") ? [soup] : [] }];
    if (method === "get") return [200, { items: entries }];
    const body = data && JSON.parse(data);
    sent.push([method, url.slice(PLAN.length), body]);
    if (url.endsWith("/random")) {
      if (noMatch) return [404];
      entries = [...entries, { id: 9, ...body, position: 2, recipe: { ...soup, name: "Stew" }, recipeScale: 1 }];
    }
    else if (method === "delete") entries = entries.filter(({ id }) => !url.endsWith(`/${id}`));
    return [200, {}];
  });
});

const choose = async (name, action) => {
  await userEvent.click(await screen.findByRole("button", { name: t("home.plan.actions", { name }) }));
  await userEvent.click(await screen.findByRole("menuitem", { name: action }));
};

test("an old address opens the week with its first day, and the recipe keeps the planned scale", async () => {
  const router = openApp("/household/mealplan/planner/edit?start=2026-12-31&end=2027-01-13");
  const link = await screen.findByRole("link", { name: "Soup ×2" });
  expect(link.getAttribute("href")).toBe("/g/home/r/soup?scale=2");
  expect(router.state.location.pathname).toBe(PAGE);
  await userEvent.click(screen.getByRole("button", { name: t("home.plan.next-week") }));
  expect(router.state.location.search).toBe("?start=2027-01-04");
});

test("the menu changes the order without dragging", async () => {
  openApp(`${PAGE}?start=2026-12-28`);
  await choose("Pizza", t("home.plan.up"));
  await waitFor(() => expect(sent).toEqual([["put", "/reorder", [{ ...monday, entryIds: [2, 1] }]]]));
});

test("another random recipe takes the place, and the old one stays when nothing matches", async () => {
  noMatch = true;
  openApp(`${PAGE}?start=2026-12-28`);
  await choose("Soup", t("home.plan.another"));
  expect(await screen.findByText(t("home.plan.no-match"))).toBeTruthy();
  expect(entries.map(({ id }) => id)).toEqual([1, 2]);
  noMatch = false;
  await choose("Soup", t("home.plan.another"));
  expect(await screen.findByRole("link", { name: "Stew" })).toBeTruthy();
  expect(entries.map(({ id }) => id)).toEqual([2, 9]);
});

test("changes the servings and moves the meal to the whole week", async () => {
  openApp(`${PAGE}?start=2026-12-28`);
  await choose("Soup", t("home.plan.edit-or-move"));
  const dialog = await screen.findByRole("dialog");
  const servings = within(dialog).getByLabelText(t("home.plan.servings"));
  expect(servings.value).toBe("8");
  await userEvent.clear(servings);
  await userEvent.type(servings, "6");
  await userEvent.click(within(dialog).getByRole("switch"));
  await userEvent.click(within(dialog).getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject(["put", "/1", { date: "2026-12-28", endDate: "2027-01-03", recipeId: "r1", recipeScale: 1.5, entryType: "lunch" }]);
});

test("a meal without a recipe needs a title", async () => {
  openApp(`${PAGE}?start=2026-12-28`);
  await userEvent.click((await screen.findAllByRole("button", { name: new RegExp(t("home.plan.add-to", { day: "" })) }))[2]);
  const dialog = await screen.findByRole("dialog");
  await userEvent.click(within(dialog).getByText(t("home.plan.note")));
  const add = within(dialog).getByRole("button", { name: t("home.plan.add") });
  await userEvent.click(add);
  expect(within(dialog).getByText(t("home.plan.title-missing"))).toBeTruthy();
  await userEvent.type(within(dialog).getByLabelText(t("home.plan.title")), "Leftovers");
  await userEvent.click(add);
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject(["post", "", { date: "2026-12-30", endDate: null, title: "Leftovers", recipeId: null }]);
});

test("removes a meal only after a question", async () => {
  openApp(`${PAGE}?start=2026-12-28`);
  await choose("Pizza", t("home.plan.delete"));
  expect(sent).toEqual([]);
  await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: t("home.plan.delete") }));
  await waitFor(() => expect(entries.map(({ id }) => id)).toEqual([1]));
});

test("today cooks a meal of the week", async () => {
  const [today] = nextDays(1);
  entries = [{ ...entries[0], date: today, endDate: nextDays(7)[6] }];
  openApp("/today");
  await userEvent.click(await screen.findByRole("button", { name: new RegExp(t("home.today.cook-today")) }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject(["put", "/1", { date: today, endDate: null }]);
});
