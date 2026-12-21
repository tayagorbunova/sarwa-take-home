import {
  API_PREFIX,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type Stock,
  type StockList,
  type StockReply,
  type StreamMessage,
  type StreamRequest,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupWorker } from "msw/browser";
import type { WebSocketHandlerConnection } from "msw";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useFollow } from "@/market/followed-stocks.ts";
import { useLivePrices } from "@/market/live-prices.ts";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { LiveKeyStatistics } from "./live-key-statistics.tsx";

const FRIDAY_AFTERNOON = Date.UTC(2026, 11, 18, 19, 5);

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FRIDAY_AFTERNOON);
});

afterEach(() => {
  vi.useRealTimers();
  worker.resetHandlers();
});

afterAll(async () => {
  await worker.stop();
});

type SessionParts = Partial<Quote["regularSession"]>;

function appleQuote(time: number, session: SessionParts = {}): Quote {
  return {
    symbol: "AAPL",
    price: "337.76",
    time,
    session: "regular",
    regularSession: {
      date: "2026-12-18",
      open: "331.72",
      high: "338.80",
      low: "326.33",
      close: null,
      previousClose: "328.73",
      volume: 30_810_000,
      ...session,
    },
  };
}

function serveApple(quote: Quote) {
  const stock: Stock = {
    symbol: "AAPL",
    name: "Apple",
    quote,
    trend: { start: 0, step: 900_000, end: 0, prices: [] },
  };
  const list: StockList = { time: quote.time, stocks: [stock], total: 1, nextCursor: null };
  const reply: StockReply = { time: quote.time, stock };

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(list)),
    http.get(`${API_PREFIX}/stocks/AAPL`, () => HttpResponse.json(reply)),
  );
}

function serveStatistics() {
  worker.use(
    http.get(`${API_PREFIX}/stocks/AAPL/statistics`, () =>
      HttpResponse.json({ symbol: "AAPL", fiftyTwoWeekRange: { low: "243.42", high: "360.83" } }),
    ),
  );
}

function serveStream() {
  const clients: WebSocketHandlerConnection["client"][] = [];
  const requests: StreamRequest[] = [];

  worker.use(
    stream.addEventListener("connection", ({ client }) => {
      clients.push(client);
      client.addEventListener("message", (event) => {
        requests.push(JSON.parse(event.data as string) as StreamRequest);
      });
    }),
  );

  return {
    requests,
    sendQuote({ regularSession, ...trade }: Quote) {
      const messages: StreamMessage[] = [
        { type: "trades", time: trade.time, trades: [trade] },
        {
          type: "day-statistics",
          time: trade.time,
          statistics: [{ symbol: trade.symbol, regularSession }],
        },
      ];

      for (const client of clients) {
        for (const message of messages) {
          client.send(JSON.stringify(message));
        }
      }
    },
  };
}

function LiveApple({ isFollowed }: { isFollowed: boolean }) {
  useLivePrices();
  useFollow("AAPL", { channel: "day-statistics", enabled: isFollowed });

  return <LiveKeyStatistics symbol="AAPL" />;
}

async function renderApple() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  function app({ isFollowed }: { isFollowed: boolean }) {
    return (
      <QueryClientProvider client={client}>
        <LiveApple isFollowed={isFollowed} />
      </QueryClientProvider>
    );
  }

  const screen = await render(app({ isFollowed: true }));

  return {
    ...screen,
    follow: () => screen.rerender(app({ isFollowed: true })),
    unfollow: () => screen.rerender(app({ isFollowed: false })),
  };
}

test("shows the session's open, previous close, day's range, 52-week range and volume", async () => {
  serveStream();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  serveStatistics();

  const screen = await renderApple();

  await expect.element(screen.getByRole("definition").first()).toHaveTextContent("$331.72");
  expect(
    screen
      .getByRole("term")
      .elements()
      .map((term) => term.textContent),
  ).toEqual(["Open", "Previous close", "Day’s range", "52-week range", "Volume"]);
  expect(
    screen
      .getByRole("definition")
      .elements()
      .map((value) => value.textContent),
  ).toEqual(["$331.72", "$328.73", "$326.33 – $338.80", "$243.42 – $360.83", "30.81M"]);
});

test("while the market is open, the day's range and volume follow the live price, and a new high widens the 52-week range too", async () => {
  const live = serveStream();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  serveStatistics();

  const screen = await renderApple();
  await expect.element(screen.getByRole("definition").first()).toHaveTextContent("$331.72");

  live.sendQuote(appleQuote(FRIDAY_AFTERNOON + 60_000, { high: "361.00", volume: 31_000_000 }));

  await expect.element(screen.getByRole("definition").nth(4)).toHaveTextContent("31M");
  expect(screen.getByRole("definition").nth(2).element()).toHaveTextContent("$326.33 – $361.00");
  expect(screen.getByRole("definition").nth(3).element()).toHaveTextContent("$243.42 – $361.00");
  expect(screen.getByText(/As of/).query()).toBeNull();
});

test("day statistics still on their way after the stock was let go are dropped, so coming back never shows the last visit's", async () => {
  const live = serveStream();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  serveStatistics();
  const screen = await renderApple();
  live.sendQuote(appleQuote(FRIDAY_AFTERNOON + 60_000, { high: "361.00", volume: 31_000_000 }));
  await expect.element(screen.getByRole("definition").nth(4)).toHaveTextContent("31M");

  await screen.unfollow();
  await expect
    .poll(() => live.requests.at(-1), { timeout: 3000 })
    .toEqual({ type: "unsubscribe", channel: "day-statistics", symbols: ["AAPL"] });
  live.sendQuote(appleQuote(FRIDAY_AFTERNOON + 120_000, { high: "362.00", volume: 32_000_000 }));
  await screen.follow();

  await expect.element(screen.getByRole("definition").nth(4)).toHaveTextContent("30.81M");
});

test("before the next open, the numbers are the last session's, as of that day's close", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 18, 12, 30));
  serveStream();
  serveApple(appleQuote(Date.UTC(2026, 11, 18, 12, 29), { date: "2026-12-17", close: "337.76" }));
  serveStatistics();

  const screen = await renderApple();

  await expect.element(screen.getByText("As of Thursday’s close")).toBeVisible();
});

test("in the evening, New York's date decides that the close was today, though it's already tomorrow in UTC", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 19, 2));
  serveStream();
  serveApple(appleQuote(Date.UTC(2026, 11, 19, 1, 59), { close: "337.76" }));
  serveStatistics();

  const screen = await renderApple();

  await expect.element(screen.getByText("As of today’s close")).toBeVisible();
});

test("if a stock that isn't in the loaded list fails to load, key statistics show the failure, and Try again loads it", async () => {
  serveStream();
  serveStatistics();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
      HttpResponse.json({ time: FRIDAY_AFTERNOON, stocks: [], total: 0, nextCursor: null }),
    ),
    http.get(`${API_PREFIX}/stocks/AAPL`, () => HttpResponse.json(null, { status: 500 }), {
      once: true,
    }),
  );

  const screen = await renderApple();

  await expect
    .element(screen.getByRole("status"))
    .toHaveTextContent("Couldn’t load key statistics");
  await screen.getByRole("button", { name: "Try again" }).click();

  await expect.element(screen.getByRole("definition").first()).toHaveTextContent("$331.72");
});
