import {
  API_PREFIX,
  type CandleHistory,
  type Period,
  type PriceHistory,
  type Quote,
  type Statistics,
  STOCKS_PATH,
  STREAM_PATH,
  type StockList,
  type StreamRequest,
  type TradingDay,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { HttpResponse, http } from "msw/http";
import { setupWorker } from "msw/browser";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { createAppRouter } from "@/router.ts";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import "@/ui/theme/global.css";

const FRIDAY_11_AM = Date.UTC(2026, 11, 18, 16, 0);

const FRIDAY: TradingDay = {
  date: "2026-12-18",
  start: Date.UTC(2026, 11, 18, 1),
  regularClose: Date.UTC(2026, 11, 18, 21),
  end: Date.UTC(2026, 11, 19, 1),
};

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FRIDAY_11_AM + 60_000);
});

afterEach(async () => {
  await document.activeViewTransition?.finished;
  vi.useRealTimers();
  localStorage.clear();
  await page.viewport(414, 896);
  worker.resetHandlers();
});

afterAll(async () => {
  await worker.stop();
});

const APPLE_QUOTE: Quote = {
  symbol: "AAPL",
  price: "334.10",
  time: FRIDAY_11_AM,
  session: "regular",
  regularSession: {
    date: "2026-12-18",
    open: "331.72",
    high: "334.80",
    low: "330.90",
    close: null,
    previousClose: "328.73",
    volume: 12_400_000,
  },
};

const APPLE_LIST: StockList = {
  time: FRIDAY_11_AM,
  total: 1,
  nextCursor: null,
  stocks: [
    {
      symbol: "AAPL",
      name: "Apple",
      quote: APPLE_QUOTE,
      trend: { start: 0, step: 900_000, end: 0, prices: [] },
    },
  ],
};

const APPLE_DAY: PriceHistory = {
  symbol: "AAPL",
  period: "1D",
  day: FRIDAY,
  points: [
    { time: FRIDAY.start, price: "328.90", session: "after-hours" },
    { time: Date.UTC(2026, 11, 18, 14, 30), price: "331.72", session: "regular" },
    { time: FRIDAY_11_AM, price: "334.10", session: "regular" },
  ],
  nextPointAt: FRIDAY_11_AM + 5 * 60_000,
};

const APPLE_YEAR: PriceHistory = {
  symbol: "AAPL",
  period: "1Y",
  points: [
    { time: Date.UTC(2025, 11, 18, 21), price: "250.00", session: "regular" },
    { time: FRIDAY_11_AM, price: "334.10", session: "regular" },
  ],
  nextPointAt: null,
};

const APPLE_YEAR_CANDLES: CandleHistory = {
  symbol: "AAPL",
  period: "1Y",
  length: "P1W",
  candles: [
    {
      time: Date.UTC(2025, 11, 22, 14, 30),
      open: "250.00",
      high: "256.00",
      low: "249.10",
      close: "255.20",
    },
    {
      time: Date.UTC(2026, 11, 14, 14, 30),
      open: "330.00",
      high: "335.00",
      low: "328.00",
      close: "334.10",
    },
  ],
  lastCandleEndsAt: Date.UTC(2026, 11, 18, 21),
  time: FRIDAY_11_AM,
};

const APPLE_STATISTICS: Statistics = {
  symbol: "AAPL",
  fiftyTwoWeekRange: { low: "241.30", high: "338.80" },
};

const HISTORIES: Partial<Record<Period, PriceHistory>> = { "1D": APPLE_DAY, "1Y": APPLE_YEAR };

function serveApple() {
  const sockets = { opened: 0 };

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(APPLE_LIST)),
    http.get(`${API_PREFIX}/stocks/AAPL`, () =>
      HttpResponse.json({ time: APPLE_LIST.time, stock: APPLE_LIST.stocks[0] }),
    ),
    http.get(`${API_PREFIX}/stocks/AAPL/history`, ({ request }) => {
      const period = new URL(request.url).searchParams.get("period") as Period;

      return HttpResponse.json(HISTORIES[period] ?? null);
    }),
    http.get(`${API_PREFIX}/stocks/AAPL/candles`, () => HttpResponse.json(APPLE_YEAR_CANDLES)),
    http.get(`${API_PREFIX}/stocks/AAPL/statistics`, () => HttpResponse.json(APPLE_STATISTICS)),
    stream.addEventListener("connection", () => {
      sockets.opened += 1;
    }),
  );

  return sockets;
}

function serveLongList() {
  serveApple();

  const others = Array.from({ length: 12 }, (_, index) => {
    const symbol = `S${index}`;

    return {
      symbol,
      name: `Stock ${index}`,
      quote: { ...APPLE_QUOTE, symbol },
      trend: { start: 0, step: 900_000, end: 0, prices: [] },
    };
  });

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
      HttpResponse.json({ ...APPLE_LIST, stocks: [...others, ...APPLE_LIST.stocks] }),
    ),
  );
}

async function openApp(address: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createAppRouter({
    queryClient,
    history: createMemoryHistory({ initialEntries: [address] }),
  });

  await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}

test("opening a stock shows its name, symbol, price and 1D chart", async () => {
  serveApple();
  await openApp("/stocks/AAPL");

  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();
  await expect.element(page.getByText("AAPL", { exact: true })).toBeVisible();
  await expect.element(page.getByText("$334.10")).toBeVisible();
  await expect
    .element(page.getByRole("slider", { name: "Apple price chart, 1 day" }))
    .toBeInTheDocument();
  await expect.element(page.getByText("$241.30 – $338.80")).toBeVisible();
});

test("a stock that isn't in the loaded list opens by its symbol", async () => {
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json({ ...APPLE_LIST, stocks: [] })),
  );
  await openApp("/stocks/AAPL");

  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();
  await expect.element(page.getByText("$334.10")).toBeVisible();
});

test("a stock page follows its stock's prices and day statistics on the price socket, even for a stock that isn't in the loaded list", async () => {
  const requests: StreamRequest[] = [];
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json({ ...APPLE_LIST, stocks: [] })),
    stream.addEventListener("connection", ({ client }) => {
      client.addEventListener("message", (event) => {
        requests.push(JSON.parse(event.data as string) as StreamRequest);
      });
    }),
  );
  await openApp("/stocks/AAPL");

  await expect
    .poll(() => requests)
    .toEqual([
      { type: "subscribe", channel: "trades", symbols: ["AAPL"] },
      { type: "subscribe", channel: "day-statistics", symbols: ["AAPL"] },
    ]);
});

test("a symbol typed in any case opens the stock, at its address in capitals", async () => {
  serveApple();
  const router = await openApp("/stocks/aApl?period=1Y");

  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();
  await expect.element(page.getByRole("radio", { name: "1Y" })).toBeChecked();
  expect(router.state.location.href).toBe("/stocks/AAPL?period=1Y");
});

test("opening a stock from the list moves focus to its name", async () => {
  serveApple();
  const router = await openApp("/");
  await expect.element(page.getByRole("heading", { level: 1, name: "Stocks" })).toBeVisible();

  await router.navigate({ to: "/stocks/$symbol", params: { symbol: "AAPL" } });

  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toHaveFocus();
});

test("an unknown period or chart type in the address falls back to 1D as a line", async () => {
  serveApple();
  await openApp("/stocks/AAPL?period=2D&chart=bars");

  await expect.element(page.getByRole("radio", { name: "1D" })).toBeChecked();
  await expect.element(page.getByRole("radio", { name: "Line" })).toBeChecked();
  await expect
    .element(page.getByRole("slider", { name: "Apple price chart, 1 day" }))
    .toBeInTheDocument();
});

test("the address opens the period and chart type it names", async () => {
  serveApple();
  await openApp("/stocks/AAPL?period=1Y&chart=candles");

  await expect.element(page.getByRole("radio", { name: "1Y" })).toBeChecked();
  await expect.element(page.getByRole("radio", { name: "Candles" })).toBeChecked();
  await expect
    .element(page.getByRole("slider", { name: "Apple price chart, 1 year" }))
    .toHaveAttribute("aria-valuetext", expect.stringMatching(/open \$330\.00/));
});

test("a symbol the list doesn't have says Stock not found, with focus on that heading", async () => {
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}/ZZZZ`, () => HttpResponse.json(null, { status: 404 })),
  );
  const router = await openApp("/");
  await expect.element(page.getByRole("heading", { level: 1, name: "Stocks" })).toBeVisible();

  await router.navigate({ to: "/stocks/$symbol", params: { symbol: "ZZZZ" } });

  await expect
    .element(page.getByRole("heading", { level: 1, name: "Stock not found" }))
    .toHaveFocus();
  await expect
    .element(page.getByText("There’s no stock with the symbol “\u2068ZZZZ\u2069”."))
    .toBeVisible();
  await expect.element(page.getByRole("link", { name: "Stocks" })).toBeVisible();
});

test("a symbol no stock can have says Stock not found, not that it failed to load", async () => {
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}/NOPE.`, () => HttpResponse.json(null, { status: 400 })),
  );

  await openApp("/stocks/NOPE.");

  await expect
    .element(page.getByRole("heading", { level: 1, name: "Stock not found" }))
    .toBeVisible();
  await expect.element(page.getByRole("button", { name: "Try again" })).not.toBeInTheDocument();
});

test("a symbol the server doesn't list is never asked for on the price socket", async () => {
  const requests: StreamRequest[] = [];
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json({ ...APPLE_LIST, stocks: [] })),
    http.get(`${API_PREFIX}${STOCKS_PATH}/ZZZZ`, () => HttpResponse.json(null, { status: 404 })),
    stream.addEventListener("connection", ({ client }) => {
      client.addEventListener("message", (event) => {
        requests.push(JSON.parse(event.data as string) as StreamRequest);
      });
    }),
  );
  const router = await openApp("/stocks/ZZZZ");
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Stock not found" }))
    .toBeVisible();

  await router.navigate({ to: "/stocks/$symbol", params: { symbol: "AAPL" } });

  await expect
    .poll(() => requests)
    .toEqual([
      { type: "subscribe", channel: "trades", symbols: ["AAPL"] },
      { type: "subscribe", channel: "day-statistics", symbols: ["AAPL"] },
    ]);
});

test("the Stocks link goes to the list, and moving between the list and a stock keeps one price socket", async () => {
  const sockets = serveApple();
  const router = await openApp("/stocks/AAPL");
  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();

  await page.getByRole("link", { name: "Stocks" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "Stocks" })).toBeVisible();

  router.history.back();

  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();
  expect(sockets.opened).toBe(1);
});

test("clicking anywhere on a row, its price included, opens the stock", async () => {
  serveApple();
  await openApp("/");
  const row = page.getByRole("listitem").filter({ hasText: "Apple" });
  await expect.element(row).toBeVisible();
  const box = row.element().getBoundingClientRect();

  await row.click({ position: { x: box.width - 8, y: box.height / 2 } });

  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();
});

test("the star on a row stars the stock without opening it", async () => {
  serveApple();
  const router = await openApp("/");

  await page.getByRole("button", { name: "Watch Apple" }).click();

  await expect
    .element(page.getByRole("button", { name: "Watch Apple" }))
    .toHaveAttribute("aria-pressed", "true");
  expect(router.state.location.pathname).toBe("/");
});

test("the search text lives in the address, so the list comes back with it", async () => {
  serveApple();
  const router = await openApp("/");

  await page.getByRole("searchbox", { name: "Search stocks" }).fill("app");

  await expect.poll(() => router.state.location.searchStr).toBe("?q=app");

  await page.getByRole("link", { name: "Apple" }).click();
  await page.getByRole("link", { name: "Stocks" }).click();

  await expect.element(page.getByRole("searchbox", { name: "Search stocks" })).toHaveValue("app");
});

test("going back to the list puts focus on the row of the stock just left", async () => {
  serveApple();
  await openApp("/");

  await page.getByRole("link", { name: "Apple" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();
  await page.getByRole("link", { name: "Stocks" }).click();

  await expect.element(page.getByRole("link", { name: "Apple" })).toHaveFocus();
});

test("after switching the period, the Stocks link still goes back to the list it came from", async () => {
  serveApple();
  const router = await openApp("/?q=app");

  await page.getByRole("link", { name: "Apple" }).click();
  await page.getByRole("radio", { name: "1Y" }).click();
  await expect.poll(() => router.state.location.searchStr).toBe("?period=1Y");
  await page.getByRole("link", { name: "Stocks" }).click();

  await expect.element(page.getByRole("searchbox", { name: "Search stocks" })).toHaveValue("app");
  expect(router.history.canGoBack()).toBe(false);
});

test("going back to the list returns it to where it was scrolled", async () => {
  serveLongList();
  await page.viewport(375, 500);
  await openApp("/");
  const apple = page.getByRole("link", { name: "Apple" });
  await expect.element(apple).toBeVisible();
  apple.element().scrollIntoView({ block: "center" });
  const scrolled = window.scrollY;
  expect(scrolled).toBeGreaterThan(0);

  await apple.click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Apple" })).toBeVisible();
  await page.getByRole("link", { name: "Stocks" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "Stocks" })).toBeInTheDocument();
  await expect.poll(() => window.scrollY).toBe(scrolled);
});

test("starring a stock on its page stars it in the list too", async () => {
  serveApple();
  await openApp("/stocks/AAPL");

  await page.getByRole("button", { name: "Watch Apple" }).click();
  await page.getByRole("link", { name: "Stocks" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "Stocks" })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Watch Apple" }))
    .toHaveAttribute("aria-pressed", "true");
});
