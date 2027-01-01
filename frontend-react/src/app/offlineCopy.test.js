import { QueryClient } from "@tanstack/react-query";
import { beforeEach, expect, test, vi } from "vitest";
import { keepOfflineCopy, restoreOfflineCopy } from "./offlineCopy.js";

const LIST = ["shopping", "list", "1"];

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  return () => vi.useRealTimers();
});

/** An app that has loaded some data and was closed */
function leaveData(userId) {
  const client = new QueryClient();
  keepOfflineCopy(client, () => userId);
  client.setQueryData(["user", "self"], { id: userId });
  client.setQueryData(LIST, { name: "Market" }, { updatedAt: 1000 });
  client.setQueryData(["recipes", "own"], "not for the copy");
  vi.advanceTimersByTime(1000);
}

test("the user and the shopping lists come back, with their age", () => {
  leaveData("anna");
  const client = new QueryClient();
  restoreOfflineCopy(client, "anna");
  expect(client.getQueryData(["user", "self"])).toEqual({ id: "anna" });
  expect(client.getQueryState(LIST)).toMatchObject({ data: { name: "Market" }, dataUpdatedAt: 1000 });
  expect(client.getQueryData(["recipes", "own"])).toBeUndefined();
});

test.each(["jan", null])("another person (%s) finds nothing, and the copy is gone", (userId) => {
  leaveData("anna");
  const client = new QueryClient();
  restoreOfflineCopy(client, userId);
  expect(client.getQueryCache().getAll()).toHaveLength(0);
  expect(localStorage).toHaveLength(0);
});

test("a damaged copy does not stop the app", () => {
  localStorage.setItem("mealie.offline", "{");
  expect(() => restoreOfflineCopy(new QueryClient(), "anna")).not.toThrow();
});
