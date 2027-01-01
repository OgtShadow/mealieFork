import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { queryClient } from "../../../app/queryClient.js";
import { startSession } from "../../../app/session.js";
import { t } from "../../../i18n/i18n.js";
import { openApp } from "../../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../../test/server.js";

let calls;

beforeEach(() => {
  queryClient.clear();
  localStorage.removeItem("mealie.import");
  setCookie(makeToken("anna"));
  startSession();
  calls = fakeServer(({ url }) => {
    if (url === "/api/users/self") return [200, { id: "anna", username: "anna", groupSlug: "home" }];
    if (url.startsWith("/api/groups/reports")) return [200, []];
    if (url === "/api/recipes/create/url/bulk") return [202, {}];
    return [200, { items: [], page: 1, total_pages: 1, total: 0 }];
  });
});

test("takes the address that a phone shared inside a text", async () => {
  openApp("/g/home/r/create/url?recipe_import_text=Look%20https%3A%2F%2Fexample.com%2Fsoup%20good");
  expect((await screen.findByRole("textbox", { name: t("home.import.address") })).value).toBe("https://example.com/soup");
});

test("does not import a wrong address", async () => {
  openApp("/g/home/r/create/url");
  await userEvent.type(await screen.findByRole("textbox", { name: t("home.import.address") }), "soup");
  await userEvent.click(screen.getByRole("button", { name: t("home.import.submit") }));
  expect(await screen.findByText(t("home.import.address-wrong"))).toBeTruthy();
});

test("imports many links and names the wrong line", async () => {
  openApp("/g/home/r/create/bulk");
  const field = await screen.findByRole("textbox", { name: t("home.import.addresses") });
  await userEvent.type(field, "https://example.com/a\nnope");
  expect(screen.getByText(t("home.import.lines-wrong", { line: "nope" }))).toBeTruthy();
  await userEvent.type(field, "{Backspace>4/}https://example.com/b");
  await userEvent.click(screen.getByRole("button", { name: t("home.import.submit-many", 2) }));
  expect(await screen.findByText(t("home.import.started"))).toBeTruthy();
  expect(calls).toContain("post /api/recipes/create/url/bulk");
});

test("old addresses of the photo import and of unknown ways still open a form", async () => {
  openApp("/g/home/r/create/debug");
  expect(await screen.findByRole("heading", { level: 1, name: t("home.import.url") })).toBeTruthy();
});
