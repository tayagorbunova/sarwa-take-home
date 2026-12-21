import {
  candleHistorySchema,
  periodSchema,
  priceHistorySchema,
  type Stock,
  statisticsSchema,
  stockListSchema,
} from "@sarwa-take-home/contracts";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { buildServer } from "../server.ts";

const THURSDAY_AFTERNOON = Date.UTC(2026, 11, 17, 19, 5);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(THURSDAY_AFTERNOON);
});

afterEach(() => {
  vi.useRealTimers();
});

function startServer() {
  const server = buildServer({});
  onTestFinished(() => server.close());

  return server;
}

async function getJson(url: string, server = startServer()) {
  const response = await server.inject({ url });

  return { status: response.statusCode, body: response.json<unknown>() };
}

async function listedStock(symbol: string, server = startServer()): Promise<Stock> {
  const { body } = await getJson("/api/stocks", server);
  const stocks = stockListSchema.parse(body).stocks;
  const stock = stocks.find((listed) => listed.symbol === symbol);

  if (!stock) {
    throw new Error(`${symbol} is not listed`);
  }

  return stock;
}

test("the stock list carries the server's time, moved by the demo clock, so the app can say when its prices were current", async () => {
  const { body } = await getJson("/api/stocks?clockOffset=-3600000");

  expect(stockListSchema.parse(body).time).toBe(Date.UTC(2026, 11, 17, 18, 5));
});

test("candles carry the server's time, moved by the demo clock, so the page can tell which live prices they already hold", async () => {
  const { body } = await getJson("/api/stocks/AAPL/candles?period=1D&clockOffset=-3600000");

  expect(candleHistorySchema.parse(body).time).toBe(Date.UTC(2026, 11, 17, 18, 5));
});

test("returns the same price for the same moment after a restart", async () => {
  const before = await getJson("/api/stocks/AAPL/history?period=1D");
  vi.setSystemTime(THURSDAY_AFTERNOON + 60 * 60 * 1000);
  const afterRestart = await getJson("/api/stocks/AAPL/history?period=1D&clockOffset=-3600000");

  expect(before.status).toBe(200);
  expect(afterRestart.body).toEqual(before.body);
});

test("the 1Y history starts at the close a year back", async () => {
  const { body } = await getJson("/api/stocks/AAPL/history?period=1Y");
  const history = priceHistorySchema.parse(body);
  const closeAYearBack = Date.UTC(2025, 11, 17, 21);

  expect(history.points[0]?.time).toBe(closeAYearBack);
});

test.each(periodSchema.options)("%s history ends at the live price", async (period) => {
  const server = startServer();
  const stock = await listedStock("AAPL", server);
  const { body } = await getJson(`/api/stocks/AAPL/history?period=${period}`, server);
  const history = priceHistorySchema.parse(body);

  expect(history.points.at(-1)?.price).toBe(stock.quote.price);
});

test("the 1D history starts at 8 PM the evening before, with a point every 5 minutes", async () => {
  const { body } = await getJson("/api/stocks/AAPL/history?period=1D");
  const history = priceHistorySchema.parse(body);
  const wednesdayEvening = Date.UTC(2026, 11, 17, 1);

  expect(history.points[0]?.time).toBe(wednesdayEvening);
  expect(history.points[1]?.time).toBe(wednesdayEvening + 5 * 60_000);
});

test("the 1D history names its trading day, from 8 PM the evening before to 8 PM, with the 4 PM close", async () => {
  const { body } = await getJson("/api/stocks/AAPL/history?period=1D");

  expect(priceHistorySchema.parse(body)).toMatchObject({
    period: "1D",
    day: {
      date: "2026-12-17",
      start: Date.UTC(2026, 11, 17, 1),
      regularClose: Date.UTC(2026, 11, 17, 21),
      end: Date.UTC(2026, 11, 18, 1),
    },
  });
});

test("on Christmas Eve the 1D trading day closes at 1 PM and ends at 5 PM", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 24, 15));
  const { body } = await getJson("/api/stocks/AAPL/candles?period=1D");

  expect(candleHistorySchema.parse(body)).toMatchObject({
    period: "1D",
    day: {
      date: "2026-12-24",
      regularClose: Date.UTC(2026, 11, 24, 18),
      end: Date.UTC(2026, 11, 24, 22),
    },
  });
});

test("the 1W history lists its trading days, skipping the weekend, with Monday's starting on Sunday at 8 PM", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 21, 15));
  const { body } = await getJson("/api/stocks/AAPL/history?period=1W");

  expect(priceHistorySchema.parse(body)).toMatchObject({
    period: "1W",
    days: [
      { date: "2026-12-14" },
      { date: "2026-12-15" },
      { date: "2026-12-16" },
      { date: "2026-12-17" },
      { date: "2026-12-18", end: Date.UTC(2026, 11, 19, 1) },
      { date: "2026-12-21", start: Date.UTC(2026, 11, 21, 1) },
    ],
  });
});

test("uses Apple's real close on December 18, 2026", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 21, 15));
  const { body } = await getJson("/api/stocks/AAPL/history?period=3M");
  const history = priceHistorySchema.parse(body);
  const fridayClose = Date.UTC(2026, 11, 18, 21);

  expect(history.points.find((point) => point.time === fridayClose)?.price).toBe("337.76");
});

test("SpaceX's history starts at its close on its listing day, June 12, 2026", async () => {
  const { body } = await getJson("/api/stocks/SPCX/history?period=5Y");
  const history = priceHistorySchema.parse(body);

  expect(history.points[0]).toEqual({
    time: Date.UTC(2026, 5, 12, 20),
    price: "160.95",
    session: "regular",
  });
});

test.each(periodSchema.options)(
  "every %s candle's high and low hold its open and close",
  async (period) => {
    const { body } = await getJson(`/api/stocks/TSLA/candles?period=${period}`);
    const { candles } = candleHistorySchema.parse(body);

    expect(candles.length).toBeGreaterThan(0);

    for (const candle of candles) {
      const prices = [candle.open, candle.close].map(Number);

      expect(Number(candle.high)).toBeGreaterThanOrEqual(Math.max(...prices));
      expect(Number(candle.low)).toBeLessThanOrEqual(Math.min(...prices));
    }
  },
);

test.each(["1D", "1W", "1M"])("the last %s candle follows the live price", async (period) => {
  const server = startServer();
  const stock = await listedStock("NVDA", server);
  const { body } = await getJson(`/api/stocks/NVDA/candles?period=${period}`, server);
  const { candles } = candleHistorySchema.parse(body);

  expect(candles.at(-1)?.close).toBe(stock.quote.price);
});

test.each([
  {
    period: "1D",
    now: Date.UTC(2026, 11, 17, 19, 7),
    nextPointAt: Date.UTC(2026, 11, 17, 19, 10),
    reason: "the next 5-minute mark",
  },
  {
    period: "1M",
    now: Date.UTC(2026, 11, 18, 22),
    nextPointAt: Date.UTC(2026, 11, 21, 15),
    reason: "Monday's first hourly mark at 10 AM, after Friday's close",
  },
  {
    period: "3M",
    now: Date.UTC(2026, 11, 17, 19, 7),
    nextPointAt: Date.UTC(2026, 11, 17, 21),
    reason: "the day's close",
  },
  {
    period: "5Y",
    now: Date.UTC(2026, 11, 18, 22),
    nextPointAt: Date.UTC(2026, 11, 24, 18),
    reason: "the next week's close, early on Christmas Eve, as Christmas is a holiday",
  },
])(
  "the $period history says when its next point is due: $reason",
  async ({ period, now, nextPointAt }) => {
    vi.setSystemTime(now);
    const { body } = await getJson(`/api/stocks/AAPL/history?period=${period}`);

    expect(priceHistorySchema.parse(body).nextPointAt).toBe(nextPointAt);
  },
);

test("the 1D history has no next point once its trading day has ended", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 19, 15));
  const { body } = await getJson("/api/stocks/AAPL/history?period=1D");

  expect(priceHistorySchema.parse(body).nextPointAt).toBeNull();
});

test("the 5Y history keeps a week's close as a point once that close has passed", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 18, 22));
  const { body } = await getJson("/api/stocks/AAPL/history?period=5Y");
  const history = priceHistorySchema.parse(body);

  expect(history.points.at(-2)).toEqual({
    time: Date.UTC(2026, 11, 18, 21),
    price: "337.76",
    session: "regular",
  });
});

test.each([
  { period: "1D", lastCandleEndsAt: Date.UTC(2026, 11, 17, 19, 30), reason: "its half hour" },
  { period: "1W", lastCandleEndsAt: Date.UTC(2026, 11, 17, 21), reason: "its two hours" },
  { period: "1M", lastCandleEndsAt: Date.UTC(2026, 11, 17, 21), reason: "the day's close" },
  { period: "1Y", lastCandleEndsAt: Date.UTC(2026, 11, 18, 21), reason: "the week's last close" },
  { period: "5Y", lastCandleEndsAt: Date.UTC(2026, 11, 31, 21), reason: "the month's last close" },
])("the last $period candle ends at $reason", async ({ period, lastCandleEndsAt }) => {
  vi.setSystemTime(Date.UTC(2026, 11, 17, 19, 7));
  const { body } = await getJson(`/api/stocks/AAPL/candles?period=${period}`);

  expect(candleHistorySchema.parse(body).lastCandleEndsAt).toBe(lastCandleEndsAt);
});

test("returns 404 for a stock it doesn't list", async () => {
  const { status } = await getJson("/api/stocks/ZZZZ/history?period=1D");

  expect(status).toBe(404);
});

test.each(["AAPL", "MA", "ANT"])(
  "%s's finished day has the open, high, low and close of its real trades",
  async (symbol) => {
    vi.setSystemTime(Date.UTC(2026, 11, 19, 17));
    const server = startServer();
    const { regularSession } = (await listedStock(symbol, server)).quote;
    const { body } = await getJson(`/api/stocks/${symbol}/candles?period=1D`, server);
    const opening = Date.UTC(2026, 11, 18, 14, 30);
    const closing = Date.UTC(2026, 11, 18, 21);
    const regular = candleHistorySchema
      .parse(body)
      .candles.filter((candle) => candle.time >= opening && candle.time < closing);

    expect(regularSession.date).toBe("2026-12-18");
    expect(regularSession.open).toBe(regular[0]?.open);
    expect(regularSession.high).toBe(
      Math.max(...regular.map((candle) => Number(candle.high))).toFixed(2),
    );
    expect(regularSession.low).toBe(
      Math.min(...regular.map((candle) => Number(candle.low))).toFixed(2),
    );
    expect(regularSession.close).toBe(regular.at(-1)?.close);
  },
);

test("the 52-week range spans the past year's candles", async () => {
  const server = startServer();
  const statistics = await getJson("/api/stocks/AAPL/statistics", server);
  const year = await getJson("/api/stocks/AAPL/candles?period=1Y", server);
  const { candles } = candleHistorySchema.parse(year.body);

  expect(statisticsSchema.parse(statistics.body).fiftyTwoWeekRange).toEqual({
    low: Math.min(...candles.map((candle) => Number(candle.low))).toFixed(2),
    high: Math.max(...candles.map((candle) => Number(candle.high))).toFixed(2),
  });
});
