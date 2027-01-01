import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { queryClient } from "../../app/queryClient.js";
import { startSession } from "../../app/session.js";
import { t } from "../../i18n/i18n.js";
import { openApp } from "../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../test/server.js";

const list = items => [200, { page: 1, total_pages: 1, total: items.length, items }];
let user;
let tools;
let sent;

beforeEach(() => {
  queryClient.clear();
  setCookie(makeToken("anna"));
  startSession();
  user = { id: "anna", username: "anna", email: "a@b.c", groupSlug: "home", groupId: "g", householdId: "h", householdSlug: "our", canOrganize: true };
  tools = [{ id: "1", name: "Pan", slug: "pan", householdsWithTool: ["other"] }];
  sent = [];
  fakeServer(({ method, url, data }) => {
    if (url === "/api/users/self") return [200, user];
    if (method !== "get") {
      sent.push([method, url, data ? JSON.parse(data) : null]);
      return [200, {}];
    }
    if (url.startsWith("/api/admin/users")) return list([{ ...user, fullName: "Anna" }, { id: "jan", username: "jan", fullName: "Jan" }]);
    return list(url.startsWith("/api/organizers/tools") ? tools : []);
  });
});

test("changes a tool and keeps what other households have", async () => {
  openApp("/group/data/tools");
  await userEvent.click(await screen.findByRole("button", { name: "Pan" }));
  const dialog = await screen.findByRole("dialog");
  await userEvent.click(within(dialog).getByRole("switch", { name: new RegExp(`^${t("home.data.have-tool")}`) }));
  await userEvent.click(within(dialog).getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0][2]).toMatchObject({ id: "1", name: "Pan", householdsWithTool: ["other", "our"] });
});

test("does not send an empty name and asks before it deletes", async () => {
  openApp("/group/data/tools");
  await userEvent.click(await screen.findByRole("button", { name: t("home.data.tools-add") }));
  await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: t("general.save") }));
  expect(await screen.findByText(t("home.form.required"))).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: t("general.close") }));
  await userEvent.click(await screen.findByRole("button", { name: t("home.plan.actions", { name: "Pan" }) }));
  await userEvent.click(await screen.findByRole("menuitem", { name: t("general.delete") }));
  expect(sent).toEqual([]);
  await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: t("general.delete") }));
  await waitFor(() => expect(sent.map(([method, url]) => `${method} ${url}`)).toEqual(["delete /api/organizers/tools/1"]));
});

test("people without the right see the data but cannot change it", async () => {
  user = { ...user, canOrganize: false };
  openApp("/group/data/tools");
  expect(await screen.findByText("Pan")).toBeTruthy();
  expect(screen.queryByRole("button", { name: t("home.data.tools-add") })).toBeNull();
  expect(screen.queryByRole("button", { name: t("home.plan.actions", { name: "Pan" }) })).toBeNull();
});

test("only an administrator sees the accounts", async () => {
  openApp("/admin/manage/users");
  expect(await screen.findByText(t("home.no-access-title"))).toBeTruthy();
});

test("administrators cannot delete their own account", async () => {
  user = { ...user, admin: true };
  openApp("/admin/manage/users");
  await userEvent.click(await screen.findByRole("button", { name: t("home.plan.actions", { name: "Anna" }) }));
  expect(await screen.findByRole("menuitem", { name: t("general.edit") })).toBeTruthy();
  expect(screen.queryByRole("menuitem", { name: t("general.delete") })).toBeNull();
});

test("a new Mealie starts with the setup", async () => {
  user = { ...user, admin: true, email: "changeme@example.com" };
  openApp("/");
  expect(await screen.findByRole("heading", { level: 1, name: t("home.setup.title") })).toBeTruthy();
});

test("changes what the AI service is told, and goes back to Mealie's text", async () => {
  user = { ...user, canManage: true };
  const PROMPT = { name: "recipes.build-recipe", isSystem: false, defaultContent: "Make a recipe.", mode: "append", content: "Be short.", defaultChanged: false };
  sent = [];
  fakeServer(({ method, url, data }) => {
    if (url === "/api/users/self") return [200, user];
    if (method !== "get") {
      sent.push([method, url, data ? JSON.parse(data) : null]);
      return [200, {}];
    }
    if (url === "/api/groups/self") return [200, { id: "g", name: "Home", preferences: {}, aiProviderSettings: { aiEnabled: false, providers: [] } }];
    if (url === "/api/groups/ai-providers/prompts") return [200, { globalInstructions: "Use grams.", prompts: [PROMPT] }];
    return list([]);
  });
  openApp("/group");

  const all = await screen.findByRole("textbox", { name: t("home.prompts.all") });
  expect(all.value).toBe("Use grams.");
  const form = within(all.closest("form"));
  await userEvent.type(all, " Be exact.");
  await userEvent.click(form.getByRole("button", { name: t("general.save") }));
  await form.findByText(t("home.form.saved"));
  await userEvent.clear(all);
  await userEvent.click(form.getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(sent).toHaveLength(2));

  const open = () => userEvent.click(screen.getByRole("button", { name: new RegExp(`^${t("home.prompts.build")}`) }));
  const choose = async (mode) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(dialog.getByRole("combobox", { name: t("home.prompts.mode") }));
    await userEvent.click(await screen.findByRole("option", { name: t(`home.prompts.${mode}`) }));
    return dialog;
  };
  await open();
  let dialog = await choose("mode-override");
  await userEvent.type(dialog.getByRole("textbox", { name: t("home.prompts.override") }), " Now.");
  await userEvent.click(dialog.getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await open();
  dialog = await choose("mode-default");
  await userEvent.click(dialog.getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(sent).toHaveLength(4));

  const url = "/api/groups/ai-providers/prompts";
  expect(sent).toEqual([
    ["put", `${url}/global`, { mode: "append", content: "Use grams. Be exact." }],
    ["delete", `${url}/global`, null],
    ["put", `${url}/recipes.build-recipe`, { mode: "override", content: "Make a recipe. Now." }],
    ["delete", `${url}/recipes.build-recipe`, null],
  ]);
});

test("shows only the settings that a person can use", async () => {
  openApp("/user/profile");
  const link = name => screen.queryByRole("link", { name: new RegExp(`^${t(name)}`) });
  expect(await screen.findByRole("link", { name: new RegExp(`^${t("home.settings.appearance")}`) })).toBeTruthy();
  expect(link("home.settings.plan-rules")).toBeTruthy();
  expect(link("home.settings.household")).toBeNull();
  expect(link("home.settings.admin")).toBeNull();
  // Needs the advanced options
  expect(link("settings.token.api-tokens")).toBeNull();
});

test("changes the main color and remembers it on the device", async () => {
  openApp("/user/appearance");
  const radio = async name => screen.findByRole("radio", { name: t(`home.settings.color-${name}`) });
  expect((await radio("basil")).getAttribute("aria-checked")).toBe("true");
  await userEvent.click(await radio("plum"));
  expect((await radio("plum")).getAttribute("aria-checked")).toBe("true");
  expect(document.documentElement.getAttribute("data-color")).toBe("plum");
  expect(localStorage.getItem("mealie.color")).toBe("plum");
  localStorage.removeItem("mealie.color");
  document.documentElement.removeAttribute("data-color");
});
