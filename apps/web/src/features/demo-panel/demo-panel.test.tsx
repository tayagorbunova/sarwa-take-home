import {
  API_PREFIX,
  DEMO_CLOCK_PATH,
  type DemoClock,
  MARKET_STATUS_PATH,
  type MarketState,
  type MarketStatus,
  STOCKS_PATH,
  type StockList,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useRef } from "react";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  chooseHours,
  setDropConnection,
  setSlowNetwork,
  useDemoSettings,
} from "@/market/demo/demo-settings.ts";
import { useStockList } from "@/market/stock-list.ts";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { DemoHint } from "./demo-hint.tsx";
import { DemoPanel } from "./demo-panel.tsx";
import { useHintDismissal } from "./hint-dismissal.ts";

const NOW = Date.UTC(2026, 11, 18, 22, 5);

const HINT = /See the app at other market hours/;

const FRAME_MS = 16;

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

beforeEach(async () => {
  await chooseHours("new-york");
  setDropConnection(false);
  setSlowNetwork(false);
  useHintDismissal.setState({ isDismissed: false, isClosedForVisit: false });
});

afterEach(() => {
  worker.resetHandlers();
  vi.useRealTimers();
});

afterAll(async () => {
  await worker.stop();
});

function statusOf(state: MarketState): MarketStatus {
  return { state, time: NOW, changesAt: NOW + 60 * 60 * 1000, isEarlyClose: false, holiday: null };
}

async function passTime(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

function listLoaded() {
  return page.getByText("List loaded").query() !== null;
}

async function passTimeUntil(isDone: () => boolean) {
  while (!isDone()) {
    await passTime(FRAME_MS);
  }
}

function withQueries(children: ReactNode, queryClient = new QueryClient()) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function Page({ hasPanel = false }: { hasPanel?: boolean }) {
  const hasList = useStockList(() => true).data === true;
  const anchor = useRef<HTMLButtonElement>(null);
  const trigger = (
    <button ref={anchor} type="button">
      Demo
    </button>
  );

  const opener = hasPanel ? <DemoPanel trigger={trigger} side="top" align="center" /> : trigger;

  return (
    <>
      {opener}
      {hasList && <p>List loaded</p>}
      <DemoHint anchor={anchor} side="top" align="center" />
    </>
  );
}

function serveList() {
  const list: StockList = { time: NOW, stocks: [] };

  worker.use(http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(list)));
}

test("picking other hours checks them at once, before the demo clock answers", async () => {
  let releaseClock = () => {};
  const clockHeld = new Promise<void>((resolve) => {
    releaseClock = resolve;
  });

  worker.use(
    http.get(`${API_PREFIX}${MARKET_STATUS_PATH}`, () => HttpResponse.json(statusOf("closed"))),
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, async () => {
      await clockHeld;
      const demoClock: DemoClock = { clockOffset: -60 * 60 * 1000 };

      return HttpResponse.json(demoClock);
    }),
  );

  await render(
    withQueries(
      <DemoPanel trigger={<button type="button">Demo</button>} side="top" align="center" />,
    ),
  );
  await page.getByRole("button", { name: "Demo" }).click();
  await page.getByRole("radio", { name: "Pre-market" }).click();

  await expect.element(page.getByRole("radio", { name: "Pre-market" })).toBeChecked();
  expect(useDemoSettings.getState().hours).toBe("new-york");

  releaseClock();

  await expect.poll(() => useDemoSettings.getState().hours).toBe("pre-market");
});

test("a demo clock that fails to load puts the choice back, so the panel never shows hours the page isn't in", async () => {
  const errors: unknown[] = [];
  const keepError = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.error);
  };
  window.addEventListener("error", keepError);

  worker.use(
    http.get(`${API_PREFIX}${MARKET_STATUS_PATH}`, () => HttpResponse.json(statusOf("closed"))),
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, () => new HttpResponse(null, { status: 500 })),
  );

  await render(
    withQueries(
      <DemoPanel trigger={<button type="button">Demo</button>} side="top" align="center" />,
    ),
  );
  await page.getByRole("button", { name: "Demo" }).click();
  await page.getByRole("radio", { name: "Closed" }).click();

  await expect.poll(() => errors.length).toBe(1);
  await expect.element(page.getByRole("radio", { name: "Follow New York time" })).toBeChecked();
  expect(useDemoSettings.getState().hours).toBe("new-york");

  window.removeEventListener("error", keepError);
});

test("Follow New York time says what New York's market is doing now", async () => {
  worker.use(
    http.get(`${API_PREFIX}${MARKET_STATUS_PATH}`, () => HttpResponse.json(statusOf("closed"))),
  );

  await render(
    withQueries(
      <DemoPanel trigger={<button type="button">Demo</button>} side="top" align="center" />,
    ),
  );
  await page.getByRole("button", { name: "Demo" }).click();

  await expect.element(page.getByText("Market closed now")).toBeVisible();
});

test("on a first visit the hint describes the panel 2 seconds after the list loads", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  serveList();

  await render(withQueries(<Page />));
  await passTimeUntil(listLoaded);
  await passTime(1900);

  expect(page.getByText(HINT).query()).toBeNull();

  await passTime(200);

  await expect
    .element(page.getByText(HINT))
    .toHaveTextContent("See the app at other market hours, or with a dropped or slow connection.");
});

test("Got it keeps the hint away, even when the page opens again", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  serveList();
  const queryClient = new QueryClient();

  const firstVisit = await render(withQueries(<Page />, queryClient));
  await passTimeUntil(listLoaded);
  await passTime(2100);
  await page.getByRole("button", { name: "Got it" }).click();
  await firstVisit.unmount();

  await render(withQueries(<Page />, queryClient));
  await passTimeUntil(listLoaded);
  await passTime(2100);

  expect(page.getByText(HINT).query()).toBeNull();
});

test("a click elsewhere closes the hint for the rest of the visit, even if it's drawn again", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  serveList();
  const queryClient = new QueryClient();

  const firstDrawing = await render(withQueries(<Page />, queryClient));
  await passTimeUntil(listLoaded);
  await passTime(2100);
  await passTimeUntil(() => page.getByText(HINT).query() !== null);
  await passTime(300);
  await page.getByRole("button", { name: "Demo" }).click();
  await passTimeUntil(() => page.getByText(HINT).query() === null);
  await firstDrawing.unmount();

  await render(withQueries(<Page />, queryClient));
  await passTimeUntil(listLoaded);
  await passTime(2100);

  expect(page.getByText(HINT).query()).toBeNull();
});

test("opening the panel dismisses the hint for good, since the reviewer has found it", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  serveList();
  worker.use(
    http.get(`${API_PREFIX}${MARKET_STATUS_PATH}`, () => HttpResponse.json(statusOf("regular"))),
  );
  const queryClient = new QueryClient();

  const firstVisit = await render(withQueries(<Page hasPanel />, queryClient));
  await passTimeUntil(listLoaded);
  await passTime(2100);
  await page.getByRole("button", { name: "Demo" }).click();
  await passTimeUntil(() => page.getByText(HINT).query() === null);

  await firstVisit.unmount();
  await render(withQueries(<Page hasPanel />, queryClient));
  await passTimeUntil(listLoaded);
  await passTime(2100);

  expect(page.getByText(HINT).query()).toBeNull();
});
