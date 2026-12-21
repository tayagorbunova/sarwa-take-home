import { afterEach, expect, test, vi } from "vitest";
import { renderHook } from "vitest-browser-react";
import { star, unstar, useWatchlist } from "./watchlist.ts";

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("a star stays after a reload", async () => {
  const firstVisit = await renderHook(useWatchlist);

  star("AAPL");
  await firstVisit.unmount();
  const reload = await renderHook(useWatchlist);

  expect(reload.result.current).toEqual(new Set(["AAPL"]));
});

test("a star keeps a stock that another tab added in the meantime", async () => {
  const { result } = await renderHook(useWatchlist);
  localStorage.setItem("watchlist", JSON.stringify(["TSLA"]));

  star("AAPL");

  await expect.poll(() => result.current).toEqual(new Set(["TSLA", "AAPL"]));
});

test("a failed save throws and leaves the watchlist as it was", async () => {
  localStorage.setItem("watchlist", JSON.stringify(["AAPL", "TSLA"]));
  const { result } = await renderHook(useWatchlist);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("The storage is full", "QuotaExceededError");
  });

  expect(() => unstar("AAPL")).toThrow("The storage is full");
  expect(result.current).toEqual(new Set(["AAPL", "TSLA"]));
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
