import {
  API_PREFIX,
  DEMO_CLOCK_PATH,
  type DemoClock,
  MARKET_STATUS_PATH,
  type MarketState,
  type MarketStatus,
  STOCKS_PATH,
  STREAM_PATH,
  type StockList,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useRef } from "react";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  chooseHours,
  setDropConnection,
  setSlowNetwork,
  useDemoSettings,
} from "@/market/demo/demo-settings.ts";
import { useLivePrices } from "@/market/live-prices.ts";
import { useHasStockList } from "@/market/stock-list.ts";
import "@/ui/theme/global.css";
import { DemoHint } from "./demo-hint.tsx";
import { DemoPanel } from "./demo-panel.tsx";
import { useHintDismissal } from "./hint-dismissal.ts";

const NOW = Date.UTC(2026, 11, 18, 22, 5);

const HINT = /Try other hours in the demo panel/;

const FRAME_MS = 16;

const FADE_FRAMES = 20;

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: "error" });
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

async function passFrames(count: number) {
  for (let frame = 0; frame < count; frame += 1) {
    await passTime(FRAME_MS);
  }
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
  useLivePrices();
  const hasList = useHasStockList();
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

function quietMarket(state: MarketState) {
  const loads = { sockets: 0, openMarket: () => {} };
  const list: StockList = { time: NOW, stocks: [] };

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(list)),
    http.get(`${API_PREFIX}${MARKET_STATUS_PATH}`, () => HttpResponse.json(statusOf(state))),
    stream.addEventListener("connection", ({ client }) => {
      loads.sockets += 1;
      const message: StreamMessage = { type: "market", market: statusOf(state) };
      client.send(JSON.stringify(message));
      loads.openMarket = () => {
        const opening: StreamMessage = { type: "market", market: statusOf("regular") };
        client.send(JSON.stringify(opening));
      };
    }),
  );

  return loads;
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

test("while New York is quiet, the hint points at the panel 2 seconds after the list loads", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const loads = quietMarket("after-hours");

  await render(withQueries(<Page />));
  await passTimeUntil(() => listLoaded() && loads.sockets > 0);
  await passTime(1900);

  expect(page.getByText(HINT).query()).toBeNull();

  await passTime(200);

  expect(page.getByText(HINT).query()).not.toBeNull();
});

test("during regular hours there's no hint, since live prices show the app at its best", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const loads = quietMarket("regular");

  await render(withQueries(<Page />));
  await passTimeUntil(() => listLoaded() && loads.sockets > 0);
  await passTime(2100);

  expect(page.getByText(HINT).query()).toBeNull();
});

test("when the market opens, the hint keeps its words as it fades away", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const loads = quietMarket("after-hours");

  await render(withQueries(<Page />));
  await passTimeUntil(() => listLoaded() && loads.sockets > 0);
  await passTime(2100);
  await passFrames(FADE_FRAMES);
  loads.openMarket();
  await passFrames(3);

  expect(page.getByText(/after the close/).query()).not.toBeNull();

  await passTimeUntil(() => page.getByRole("button", { name: "Got it" }).query() === null);
});

test("Got it keeps the hint away, even when the page opens again", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const loads = quietMarket("closed");
  const queryClient = new QueryClient();

  const firstVisit = await render(withQueries(<Page />, queryClient));
  await passTimeUntil(() => listLoaded() && loads.sockets > 0);
  await passTime(2100);
  await page.getByRole("button", { name: "Got it" }).click();
  await firstVisit.unmount();

  await render(withQueries(<Page />, queryClient));
  await passTimeUntil(() => listLoaded() && loads.sockets > 1);
  await passTime(2100);

  expect(page.getByText(HINT).query()).toBeNull();
});

test("a click elsewhere closes the hint for the rest of the visit, even if it's drawn again", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const loads = quietMarket("closed");
  const queryClient = new QueryClient();

  const firstDrawing = await render(withQueries(<Page />, queryClient));
  await passTimeUntil(() => listLoaded() && loads.sockets > 0);
  await passTime(2100);
  await passFrames(FADE_FRAMES);
  await page.getByRole("button", { name: "Demo" }).click();
  await passTimeUntil(() => page.getByText(HINT).query() === null);
  await firstDrawing.unmount();

  await render(withQueries(<Page />, queryClient));
  await passTimeUntil(() => listLoaded() && loads.sockets > 1);
  await passTime(2100);

  expect(page.getByText(HINT).query()).toBeNull();
});

test("opening the panel dismisses the hint for good, since the reviewer has found it", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const loads = quietMarket("overnight");
  const queryClient = new QueryClient();

  const firstVisit = await render(withQueries(<Page hasPanel />, queryClient));
  await passTimeUntil(() => listLoaded() && loads.sockets > 0);
  await passTime(2100);
  await page.getByRole("button", { name: "Demo" }).click();
  await passTimeUntil(() => page.getByText(HINT).query() === null);

  await firstVisit.unmount();
  await render(withQueries(<Page hasPanel />, queryClient));
  await passTimeUntil(() => listLoaded() && loads.sockets > 1);
  await passTime(2100);

  expect(page.getByText(HINT).query()).toBeNull();
});
