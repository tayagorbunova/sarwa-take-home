import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { renderHook } from "vitest-browser-react";
import { useStar, useUnstar, useWatchlist, useWatchlistSync } from "./watchlist.ts";

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const APPLE = { symbol: "AAPL", name: "Apple" };

function ignoreFailedSave() {}

function useWatchlistAndActions() {
  useWatchlistSync();

  return {
    symbols: useWatchlist().data,
    star: useStar({ onFailedSave: ignoreFailedSave }),
    unstar: useUnstar({ onFailedSave: ignoreFailedSave }),
  };
}

async function openApp() {
  const queryClient = new QueryClient();
  const rendered = await renderHook(useWatchlistAndActions, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
  await expect.poll(() => rendered.result.current.symbols).toBeDefined();

  return { ...rendered, queryClient };
}

async function savesFinished(queryClient: QueryClient) {
  await expect.poll(() => queryClient.isMutating()).toBe(0);
}

test("a star stays after a reload", async () => {
  const firstVisit = await openApp();

  firstVisit.result.current.star(APPLE);
  await savesFinished(firstVisit.queryClient);
  await firstVisit.unmount();
  const reload = await openApp();

  expect(reload.result.current.symbols).toEqual(new Set(["AAPL"]));
});

test("a quick star and unstar stays unstarred after a reload", async () => {
  const firstVisit = await openApp();

  firstVisit.result.current.star(APPLE);
  firstVisit.result.current.unstar(APPLE);
  await savesFinished(firstVisit.queryClient);
  await firstVisit.unmount();
  const reload = await openApp();

  expect(reload.result.current.symbols).toEqual(new Set([]));
});

test("a failed save puts the star back", async () => {
  localStorage.setItem("watchlist", JSON.stringify(["AAPL", "TSLA"]));
  const { result, queryClient } = await openApp();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("The storage is full", "QuotaExceededError");
  });

  result.current.unstar(APPLE);
  await savesFinished(queryClient);

  expect(result.current.symbols).toEqual(new Set(["AAPL", "TSLA"]));
});

test("a star made in another tab shows here", async () => {
  const { result } = await openApp();

  localStorage.setItem("watchlist", JSON.stringify(["NVDA"]));
  window.dispatchEvent(new StorageEvent("storage", { key: "watchlist" }));

  await expect.poll(() => result.current.symbols).toEqual(new Set(["NVDA"]));
});

test("a watchlist that isn't valid in storage starts empty instead of breaking the list", async () => {
  localStorage.setItem("watchlist", "{not json");

  const { result } = await openApp();

  expect(result.current.symbols).toEqual(new Set([]));
});
