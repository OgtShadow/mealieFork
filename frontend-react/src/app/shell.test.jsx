import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { t } from "../i18n/i18n.js";
import { openApp } from "../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../test/server.js";
import { queryClient } from "./queryClient.js";
import { startSession } from "./session.js";

/** Answers with an empty page, except for the addresses in `answers`. */
const server = (answers = {}) => fakeServer(({ url }) => {
  if (url === "/api/users/self") return [200, { username: "anna", groupSlug: "home" }];
  const known = Object.keys(answers).find(start => url.startsWith(start));
  return known ? answers[known] : [200, { page: 1, total_pages: 1, total: 0, items: [] }];
});

beforeEach(() => {
  queryClient.clear();
  setCookie(makeToken("anna"));
  startSession();
});

test("the navigation has the four places in the agreed order and marks the current one", async () => {
  server();
  openApp("/");
  const nav = await screen.findByRole("navigation");
  const links = within(nav).getAllByRole("link");
  expect(links.map(link => link.textContent)).toEqual(["recipes", "shopping", "plan", "today"].map(key => t(`home.nav.${key}`)));
  expect(links[0].getAttribute("aria-current")).toBe("page");
});

test("each page names the browser tab", async () => {
  server();
  openApp("/shopping-lists");
  await screen.findByRole("heading", { level: 1 });
  expect(document.title).toBe(`${t("home.nav.shopping")} · Mealie`);
});

test("the account menu changes the theme and can go back to the system one", async () => {
  server();
  openApp("/today");
  await userEvent.click(await screen.findByRole("button", { name: t("home.account", { name: "anna" }) }));
  // The menu stays open, so people can compare the themes
  const choose = async label => userEvent.click(await screen.findByRole("menuitemradio", { name: label }));
  await choose(t("settings.theme.dark"));
  expect(document.documentElement.dataset.mantineColorScheme).toBe("dark");
  await choose(t("home.theme.auto"));
  expect(document.documentElement.dataset.mantineColorScheme).toBe("light");
});

test("a page that crashes keeps the navigation", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  // An answer that the page does not expect
  server({ "/api/households/mealplans": [200, { items: [{ date: null }, null] }] });
  openApp("/household/mealplan/planner/view");
  expect(await screen.findByText(t("home.crash-title"))).toBeTruthy();
  expect(screen.getByRole("navigation")).toBeTruthy();
});

test("a refused request says that the access is missing and does not offer another try", async () => {
  server({ "/api/households/mealplans": [403] });
  openApp("/household/mealplan/planner/view");
  expect(await screen.findByText(t("home.no-access-title"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: t("home.retry") })).toBeNull();
});
