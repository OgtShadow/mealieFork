import { expect, test } from "vitest";
import { toLocalTime, toUtcTime } from "./utcTime.js";

test("a time survives the way to the server and back", () => {
  expect(toLocalTime(toUtcTime("17:30"))).toBe("17:30");
  expect(toLocalTime(`${toUtcTime("00:05")}:00`)).toBe("00:05");
});
