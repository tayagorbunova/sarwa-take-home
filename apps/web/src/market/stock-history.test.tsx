import {
  API_PREFIX,
  type Candle,
  type CandleHistory,
  type HistoryPoint,
  type MarketState,
  type PriceHistory,
  type TradingDay,
  type Quote,
  type Session,
  STOCKS_PATH,
  STREAM_PATH,
  type StockList,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { setupWorker } from "msw/browser";
import type { JsonBodyType, WebSocketHandlerConnection } from "msw";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { renderHook } from "vitest-browser-react";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { useLivePrices, useLiveQuote } from "./live-prices.ts";
import { useLiveCandles, useLiveHistory } from "./stock-history.ts";

const MINUTE = 60_000;

const DAY_START = Date.UTC(2026, 11, 18, 1, 0);

const FRIDAY: TradingDay = {
  date: "2026-12-18",
  start: DAY_START,
  regularClose: Date.UTC(2026, 11, 18, 21),
  end: Date.UTC(2026, 11, 19, 1),
};

const REGULAR_OPEN = Date.UTC(2026, 11, 18, 14, 30);

const LISTED_AT = Date.UTC(2026, 11, 18, 19, 0);

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

afterEach(() => {
  worker.resetHandlers();
});

afterAll(async () => {
  await worker.stop();
});

type QuoteParts = {
  price: string;
  time: number;
  session?: Session;
  date?: string;
};

function appleQuote({ price, time, session = "regular", date = "2026-12-18" }: QuoteParts): Quote {
  return {
    symbol: "AAPL",
    price,
    time,
    session,
    regularSession: {
      date,
      open: "99.00",
      high: "103.00",
      low: "98.00",
      close: null,
      previousClose: "99.00",
      volume: 1_000_000,
    },
  };
}

const APPLE_LIST: StockList = {
  time: LISTED_AT,
  stocks: [
    {
      symbol: "AAPL",
      name: "Apple",
      quote: appleQuote({ price: "100.00", time: LISTED_AT }),
      trend: [],
    },
  ],
};

function point(time: number, price: string): HistoryPoint {
  return { time, price, session: "regular" };
}

function candle(time: number, open: string, high: string, low: string, close: string): Candle {
  return { time, open, high, low, close };
}

type LiveStream = {
  sendQuote: (quote: Quote) => void;
  sendMarket: (state: MarketState) => void;
};

function serveStream(): LiveStream {
  const clients: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(APPLE_LIST)),
    stream.addEventListener("connection", ({ client }) => {
      clients.push(client);
    }),
  );

  function send(message: StreamMessage) {
    for (const client of clients) {
      client.send(JSON.stringify(message));
    }
  }

  return {
    sendQuote: (quote) => send({ type: "quotes", time: quote.time, quotes: [quote] }),
    sendMarket: (state) =>
      send({
        type: "market",
        market: {
          state,
          time: LISTED_AT,
          changesAt: LISTED_AT,
          isEarlyClose: false,
          holiday: null,
        },
      }),
  };
}

function serveInTurn<Body extends JsonBodyType>(path: string, bodies: readonly Body[]) {
  const asked = { count: 0 };

  worker.use(
    http.get(`${API_PREFIX}${path}`, () => {
      const body = bodies[Math.min(asked.count, bodies.length - 1)] ?? null;
      asked.count += 1;

      return HttpResponse.json(body);
    }),
  );

  return asked;
}

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

function useAppleDay() {
  useLivePrices();

  return useLiveHistory("AAPL", "1D", { enabled: true });
}

test("the live price moves the chart's last point, and a point that has ended is kept as the next one starts", async () => {
  const live = serveStream();
  const first: PriceHistory = {
    symbol: "AAPL",
    period: "1D",
    day: FRIDAY,
    points: [
      point(DAY_START, "100.00"),
      point(DAY_START + 5 * MINUTE, "101.00"),
      point(DAY_START + 6 * MINUTE, "101.20"),
    ],
    nextPointAt: DAY_START + 10 * MINUTE,
  };
  const second: PriceHistory = {
    symbol: "AAPL",
    period: "1D",
    day: FRIDAY,
    points: [
      point(DAY_START, "100.00"),
      point(DAY_START + 5 * MINUTE, "101.00"),
      point(DAY_START + 10 * MINUTE, "101.60"),
      point(DAY_START + 10 * MINUTE + 10_000, "101.70"),
    ],
    nextPointAt: DAY_START + 15 * MINUTE,
  };
  const loads = serveInTurn("/stocks/AAPL/history", [first, second]);
  const { result } = await renderHook(useAppleDay, { wrapper });
  await expect.poll(() => result.current.history?.points.length).toBe(3);

  live.sendQuote(appleQuote({ price: "101.50", time: DAY_START + 7 * MINUTE }));

  await expect
    .poll(() => result.current.history?.points.at(-1))
    .toEqual(point(DAY_START + 7 * MINUTE, "101.50"));
  expect(result.current.history?.points.slice(0, -1)).toEqual(first.points.slice(0, -1));
  expect(loads.count).toBe(1);

  live.sendQuote(appleQuote({ price: "101.80", time: DAY_START + 10 * MINUTE + 20_000 }));

  await expect.poll(() => loads.count).toBe(2);
  await expect
    .poll(() => result.current.history?.points)
    .toEqual([
      point(DAY_START, "100.00"),
      point(DAY_START + 5 * MINUTE, "101.00"),
      point(DAY_START + 10 * MINUTE, "101.60"),
      point(DAY_START + 10 * MINUTE + 20_000, "101.80"),
    ]);
  expect(result.current.history?.liveRange).toEqual({
    low: point(DAY_START + 6 * MINUTE, "101.20"),
    high: point(DAY_START + 10 * MINUTE + 20_000, "101.80"),
  });
});

test("the chart's range keeps the highest and lowest the live price reached, so a price that falls back doesn't shrink it", async () => {
  const live = serveStream();
  serveInTurn("/stocks/AAPL/history", [
    {
      symbol: "AAPL",
      period: "1D",
      day: FRIDAY,
      points: [point(DAY_START, "100.00"), point(DAY_START + MINUTE, "101.20")],
      nextPointAt: DAY_START + 5 * MINUTE,
    },
  ]);
  const { result } = await renderHook(useAppleDay, { wrapper });
  await expect
    .poll(() => result.current.history?.liveRange)
    .toEqual({
      low: point(DAY_START + MINUTE, "101.20"),
      high: point(DAY_START + MINUTE, "101.20"),
    });

  live.sendQuote(appleQuote({ price: "103.00", time: DAY_START + 2 * MINUTE }));
  await expect
    .poll(() => result.current.history?.liveRange)
    .toEqual({
      low: point(DAY_START + MINUTE, "101.20"),
      high: point(DAY_START + 2 * MINUTE, "103.00"),
    });

  live.sendQuote(appleQuote({ price: "100.80", time: DAY_START + 3 * MINUTE }));
  await expect
    .poll(() => result.current.history?.liveRange)
    .toEqual({
      low: point(DAY_START + 3 * MINUTE, "100.80"),
      high: point(DAY_START + 2 * MINUTE, "103.00"),
    });

  live.sendQuote(appleQuote({ price: "101.00", time: DAY_START + 4 * MINUTE }));
  await expect.poll(() => result.current.history?.points.at(-1)?.price).toBe("101.00");
  expect(result.current.history?.liveRange).toEqual({
    low: point(DAY_START + 3 * MINUTE, "100.80"),
    high: point(DAY_START + 2 * MINUTE, "103.00"),
  });
});

function useAppleDayWithQuote() {
  useLivePrices();

  return {
    ...useLiveHistory("AAPL", "1D", { enabled: true }),
    livePrice: useLiveQuote("AAPL")?.price,
  };
}

test("a day that has ended keeps its last point, so the next day's first price waits for that day's chart", async () => {
  const live = serveStream();
  const ended: PriceHistory = {
    symbol: "AAPL",
    period: "1D",
    day: FRIDAY,
    points: [point(DAY_START, "100.00"), point(DAY_START + 24 * 60 * MINUTE, "101.00")],
    nextPointAt: null,
  };
  serveInTurn("/stocks/AAPL/history", [ended]);
  const { result } = await renderHook(useAppleDayWithQuote, { wrapper });
  await expect.poll(() => result.current.history?.points.length).toBe(2);

  live.sendQuote(appleQuote({ price: "102.00", time: DAY_START + 24 * 60 * MINUTE + 30_000 }));

  await expect.poll(() => result.current.livePrice).toBe("102.00");
  expect(result.current.history?.points).toEqual(ended.points);
});

function useAppleWeek() {
  useLivePrices();

  return useLiveHistory("AAPL", "1W", { enabled: true });
}

test("on a chart whose start slides, the range keeps a reached price until it falls out of the chart", async () => {
  const live = serveStream();
  serveInTurn("/stocks/AAPL/history", [
    {
      symbol: "AAPL",
      period: "1W",
      points: [
        point(DAY_START, "100.00"),
        point(DAY_START + 30 * MINUTE, "101.00"),
        point(DAY_START + 40 * MINUTE, "101.20"),
      ],
      nextPointAt: DAY_START + 60 * MINUTE,
    },
    {
      symbol: "AAPL",
      period: "1W",
      points: [
        point(DAY_START + 30 * MINUTE, "101.00"),
        point(DAY_START + 60 * MINUTE, "101.10"),
        point(DAY_START + 61 * MINUTE, "101.00"),
      ],
      nextPointAt: DAY_START + 90 * MINUTE,
    },
    {
      symbol: "AAPL",
      period: "1W",
      points: [
        point(DAY_START + 60 * MINUTE, "101.10"),
        point(DAY_START + 90 * MINUTE, "101.50"),
        point(DAY_START + 91 * MINUTE, "101.40"),
      ],
      nextPointAt: DAY_START + 120 * MINUTE,
    },
  ]);
  const { result } = await renderHook(useAppleWeek, { wrapper });
  await expect.poll(() => result.current.history?.points.length).toBe(3);

  live.sendQuote(appleQuote({ price: "103.00", time: DAY_START + 45 * MINUTE }));
  await expect.poll(() => result.current.history?.points.at(-1)?.price).toBe("103.00");

  live.sendQuote(appleQuote({ price: "101.00", time: DAY_START + 61 * MINUTE }));

  await expect.poll(() => result.current.history?.points[0]?.time).toBe(DAY_START + 30 * MINUTE);
  expect(result.current.history?.liveRange).toEqual({
    low: point(DAY_START + 61 * MINUTE, "101.00"),
    high: point(DAY_START + 45 * MINUTE, "103.00"),
  });

  live.sendQuote(appleQuote({ price: "101.40", time: DAY_START + 91 * MINUTE }));

  await expect.poll(() => result.current.history?.points[0]?.time).toBe(DAY_START + 60 * MINUTE);
  expect(result.current.history?.liveRange).toEqual({
    low: point(DAY_START + 61 * MINUTE, "101.00"),
    high: point(DAY_START + 91 * MINUTE, "101.40"),
  });
});

function useAppleDayCandles() {
  useLivePrices();

  return useLiveCandles("AAPL", "1D", { enabled: true });
}

test("a live price inside the last half hour moves its candle, and one after it fetches the candles again, which already hold that price", async () => {
  const live = serveStream();
  const first: CandleHistory = {
    symbol: "AAPL",
    period: "1D",
    day: FRIDAY,
    length: "PT30M",
    candles: [
      candle(DAY_START, "100.00", "101.00", "99.50", "100.50"),
      candle(DAY_START + 30 * MINUTE, "100.50", "100.80", "100.20", "100.60"),
    ],
    lastCandleEndsAt: DAY_START + 60 * MINUTE,
    time: DAY_START + 35 * MINUTE,
  };
  const second: CandleHistory = {
    ...first,
    candles: [
      ...first.candles,
      candle(DAY_START + 60 * MINUTE, "100.90", "100.90", "100.85", "100.85"),
    ],
    lastCandleEndsAt: DAY_START + 90 * MINUTE,
    time: DAY_START + 61 * MINUTE + 10_000,
  };
  const loads = serveInTurn("/stocks/AAPL/candles", [first, second]);
  const { result } = await renderHook(useAppleDayCandles, { wrapper });
  await expect.poll(() => result.current.candles?.candles.length).toBe(2);

  live.sendQuote(appleQuote({ price: "101.00", time: DAY_START + 40 * MINUTE }));

  await expect
    .poll(() => result.current.candles?.candles.at(-1))
    .toEqual(candle(DAY_START + 30 * MINUTE, "100.50", "101.00", "100.20", "101.00"));
  expect(loads.count).toBe(1);

  live.sendQuote(appleQuote({ price: "100.90", time: DAY_START + 61 * MINUTE }));

  await expect.poll(() => loads.count).toBe(2);
  await expect.poll(() => result.current.candles?.candles).toEqual(second.candles);
});

function useAppleMonthCandles() {
  useLivePrices();

  return {
    ...useLiveCandles("AAPL", "1M", { enabled: true }),
    livePrice: useLiveQuote("AAPL")?.price,
  };
}

test("a day's candle moves only with regular-hours prices, and the next day's first one fetches the candles again", async () => {
  const live = serveStream();
  const today = candle(REGULAR_OPEN, "99.00", "103.00", "98.00", "102.00");
  const loads = serveInTurn("/stocks/AAPL/candles", [
    {
      symbol: "AAPL",
      period: "1M",
      length: "P1D",
      candles: [today],
      lastCandleEndsAt: Date.UTC(2026, 11, 18, 21),
      time: LISTED_AT - MINUTE,
    },
  ]);
  const { result } = await renderHook(useAppleMonthCandles, { wrapper });
  await expect.poll(() => result.current.candles?.candles).toEqual([today]);

  live.sendQuote(appleQuote({ price: "104.00", time: LISTED_AT }));

  await expect
    .poll(() => result.current.candles?.candles)
    .toEqual([candle(REGULAR_OPEN, "99.00", "104.00", "98.00", "104.00")]);

  live.sendQuote(
    appleQuote({ price: "110.00", time: LISTED_AT + 2 * 60 * MINUTE, session: "after-hours" }),
  );

  await expect.poll(() => result.current.livePrice).toBe("110.00");
  expect(result.current.candles?.candles).toEqual([
    candle(REGULAR_OPEN, "99.00", "104.00", "98.00", "104.00"),
  ]);
  expect(loads.count).toBe(1);

  live.sendQuote(
    appleQuote({ price: "105.00", time: LISTED_AT + 3 * 24 * 60 * MINUTE, date: "2026-12-21" }),
  );

  await expect.poll(() => loads.count).toBe(2);
});

function useAppleDayCandlesWithQuote() {
  useLivePrices();

  return {
    ...useLiveCandles("AAPL", "1D", { enabled: true }),
    livePrice: useLiveQuote("AAPL")?.price,
  };
}

test("candles with no trades yet ignore prices older than the server's answer, and the first newer price fetches the first candle", async () => {
  const live = serveStream();
  const empty: CandleHistory = {
    symbol: "AAPL",
    period: "1D",
    day: FRIDAY,
    length: "PT30M",
    candles: [],
    lastCandleEndsAt: null,
    time: DAY_START + 30_000,
  };
  const loads = serveInTurn("/stocks/AAPL/candles", [
    empty,
    {
      ...empty,
      candles: [candle(DAY_START, "101.00", "101.00", "101.00", "101.00")],
      lastCandleEndsAt: DAY_START + 30 * MINUTE,
      time: DAY_START + 65_000,
    },
  ]);
  const { result } = await renderHook(useAppleDayCandlesWithQuote, { wrapper });
  await expect.poll(() => result.current.candles?.time).toBe(DAY_START + 30_000);

  live.sendQuote(appleQuote({ price: "100.50", time: DAY_START - MINUTE }));
  await expect.poll(() => result.current.livePrice).toBe("100.50");
  expect(loads.count).toBe(1);

  live.sendQuote(appleQuote({ price: "101.00", time: DAY_START + 60_000 }));
  await expect.poll(() => loads.count).toBe(2);
  await expect
    .poll(() => result.current.candles?.candles)
    .toEqual([candle(DAY_START, "101.00", "101.00", "101.00", "101.00")]);

  live.sendQuote(appleQuote({ price: "101.10", time: DAY_START + 90_000 }));
  await expect
    .poll(() => result.current.candles?.candles)
    .toEqual([candle(DAY_START, "101.00", "101.10", "101.00", "101.10")]);
  expect(loads.count).toBe(2);
});

test("a change of market session fetches the history again, so a new trading day starts fresh", async () => {
  const live = serveStream();
  const loads = serveInTurn("/stocks/AAPL/history", [
    {
      symbol: "AAPL",
      period: "1D",
      day: FRIDAY,
      points: [point(DAY_START, "100.00")],
      nextPointAt: DAY_START + 5 * MINUTE,
    },
  ]);
  const { result } = await renderHook(useAppleDay, { wrapper });
  await expect.poll(() => result.current.history?.points.length).toBe(1);

  live.sendMarket("after-hours");
  live.sendMarket("after-hours");
  live.sendQuote(appleQuote({ price: "100.40", time: DAY_START + MINUTE }));

  await expect.poll(() => result.current.history?.points.at(-1)?.price).toBe("100.40");
  expect(loads.count).toBe(1);

  live.sendMarket("overnight");

  await expect.poll(() => loads.count).toBe(2);
});
