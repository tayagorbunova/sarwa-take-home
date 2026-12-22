import { expect, test } from "vitest";
import { countdownText } from "./time-left.ts";

test("the countdown keeps counting in hours past a day, as 24:12:31", () => {
  const left = ((24 * 60 + 12) * 60 + 31) * 1000;

  expect(countdownText(0, left)).toBe("24:12:31");
  expect(countdownText(0, 65_000)).toBe("00:01:05");
});
