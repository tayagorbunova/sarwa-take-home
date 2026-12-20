import { expect, test } from "vitest";
import { formatChange, parsePrice } from "./price.ts";

test("a change of $0.075 shows as +$0.08, where floating point would give +$0.07", () => {
  const change = { from: parsePrice("326.570000"), to: parsePrice("326.645000") };

  expect(formatChange(change)).toEqual({ direction: "gain", amount: "+$0.08", percent: "+0.02%" });
});

test("a one-cent rise keeps its plus sign when the percent rounds to 0.00%", () => {
  const change = { from: parsePrice("1000.00"), to: parsePrice("1000.01") };

  expect(formatChange(change)).toEqual({ direction: "gain", amount: "+$0.01", percent: "+0.00%" });
});

test("a fall of $0.075 shows as -$0.08, rounding half a cent away from zero like a rise", () => {
  const change = { from: parsePrice("326.645000"), to: parsePrice("326.570000") };

  expect(formatChange(change)).toEqual({ direction: "loss", amount: "-$0.08", percent: "-0.02%" });
});
