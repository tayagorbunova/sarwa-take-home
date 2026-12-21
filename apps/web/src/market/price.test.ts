import { expect, test } from "vitest";
import { formatChange, parsePrice } from "./price.ts";

test("a one-cent rise keeps its plus sign when the percent rounds to 0.00%", () => {
  const change = { from: parsePrice("1000.00"), to: parsePrice("1000.01") };

  expect(formatChange(change)).toEqual({ direction: "gain", amount: "+$0.01", percent: "+0.00%" });
});
