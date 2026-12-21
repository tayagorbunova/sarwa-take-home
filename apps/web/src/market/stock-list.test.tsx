import {
  API_PREFIX,
  DEMO_CLOCK_PATH,
  type DemoClock,
  STOCKS_PATH,
  type StockList,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { renderHook } from "vitest-browser-react";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { chooseHours } from "./demo/demo-settings.ts";
import { useStockList } from "./stock-list.ts";

const DEVICE_CLOCK_AT_LOAD = Date.UTC(2026, 11, 18, 19, 14, 0);

const SERVER_CLOCK_AT_LOAD = Date.UTC(2026, 11, 18, 19, 14, 30);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

afterEach(async () => {
  await chooseHours("new-york");
  worker.resetHandlers();
  vi.useRealTimers();
});

afterAll(async () => {
  await worker.stop();
});

async function passTime(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
}

async function settleUntil(isDone: () => boolean) {
  while (!isDone()) {
    await passTime(0);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

test("the list reloads at the quarter hours of the server's clock, moved by the demo clock, not the device's, so each new trend point arrives on time", async () => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
    now: DEVICE_CLOCK_AT_LOAD,
  });
  const fiveAndAHalfMinutesBack = -(5 * 60 + 30) * 1000;
  let loads = 0;

  worker.use(
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, () => {
      const demoClock: DemoClock = { clockOffset: fiveAndAHalfMinutesBack };

      return HttpResponse.json(demoClock);
    }),
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => {
      loads += 1;
      const nineOClockOnTheMovedClock = SERVER_CLOCK_AT_LOAD + fiveAndAHalfMinutesBack;
      const list: StockList = { time: nineOClockOnTheMovedClock, stocks: [] };

      return HttpResponse.json(list);
    }),
  );

  await chooseHours("pre-market");
  const { result } = await renderHook(() => useStockList((list) => list.time), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    ),
  });
  await settleUntil(() => result.current.data !== undefined);
  await passTime(5 * 60 * 1000 + 59_000);

  expect(loads).toBe(1);

  await passTime(2000);

  await expect.poll(() => loads).toBe(2);
});
