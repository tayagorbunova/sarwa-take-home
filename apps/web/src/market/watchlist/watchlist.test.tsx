import { afterEach, expect, test, vi } from "vitest";
import { renderHook } from "vitest-browser-react";
import { star, useWatchlist } from "./watchlist.ts";

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("a star keeps a stock that another tab added in the meantime", async () => {
  const { result } = await renderHook(useWatchlist);
  localStorage.setItem("watchlist", JSON.stringify(["TSLA"]));

  star("AAPL");

  await expect.poll(() => result.current).toEqual(new Set(["TSLA", "AAPL"]));
});

test("a watchlist that isn't valid in storage starts empty instead of breaking the list", async () => {
  localStorage.setItem("watchlist", "{not json");

  const { result } = await renderHook(useWatchlist);

  expect(result.current).toEqual(new Set([]));
});

test("a storage the browser blocks shows an empty watchlist instead of breaking the list", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Access is denied for this document", "SecurityError");
  });

  const { result } = await renderHook(useWatchlist);

  expect(result.current).toEqual(new Set([]));
});
