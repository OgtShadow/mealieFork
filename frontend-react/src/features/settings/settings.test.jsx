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
