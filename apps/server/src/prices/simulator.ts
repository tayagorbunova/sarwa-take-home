import type { Period, PriceRange, Quote, RegularSession, Trade } from "@sarwa-take-home/contracts";
import { latestTradingDay, tradingDayAtIndex } from "../market/calendar.ts";
import { createCandles } from "./candles.ts";
import { historyPoints, trendLine } from "./history.ts";
import { periodSessions } from "./periods.ts";
import { buildStockModel, lastTrade, previousCloseCents, type StockModel } from "./price-path.ts";
import { priceText } from "./price-text.ts";
import { createRegularSessions, hasOpened } from "./regular-session.ts";
import { STOCKS } from "./stocks.ts";

function buildModels() {
  const stocks = new Map(STOCKS.map((stock) => [stock.symbol, stock]));
  const models = new Map<string, StockModel>();

  function build(symbol: string): StockModel {
    const built = models.get(symbol);
    const stock = stocks.get(symbol);

    if (built !== undefined) {
      return built;
    }

    if (stock === undefined) {
      throw new RangeError(`${symbol} isn't listed`);
    }

    const model = buildStockModel(stock, stock.benchmark && build(stock.benchmark.symbol));
    models.set(symbol, model);

    return model;
  }

  for (const symbol of stocks.keys()) {
    build(symbol);
  }

  return models;
}

export function createSimulator() {
  const models = buildModels();
  const sessions = createRegularSessions();
  const candles = createCandles(sessions);

  function modelOf(symbol: string) {
    const model = models.get(symbol);

    if (!model) {
      throw new RangeError(`${symbol} isn't listed`);
    }

    return model;
  }

  function regularSessionAt(model: StockModel, time: number): RegularSession {
    const latest = latestTradingDay(time);
    const day = hasOpened(model, latest, time) ? latest : tradingDayAtIndex(latest.index - 1);
    const summary = sessions.summaryAt(model, day, time);

    if (!summary) {
      throw new RangeError(`${model.stock.symbol} had no regular session by ${time}`);
    }

    return {
      date: day.date,
      open: priceText(summary.open),
      high: priceText(summary.high),
      low: priceText(summary.low),
      close: time >= day.regularClose ? priceText(summary.close) : null,
      previousClose: priceText(previousCloseCents(model, day.index)),
      volume: summary.volume,
    };
  }

  function trade(symbol: string, time: number): Trade {
    const last = lastTrade(modelOf(symbol), time);

    if (!last) {
      throw new RangeError(`${symbol} hadn't traded by ${time}`);
    }

    return { symbol, price: priceText(last.cents), time: last.time, session: last.session };
  }

  function fiftyTwoWeekRange(symbol: string, time: number): PriceRange {
    const model = modelOf(symbol);
    const range = { low: Infinity, high: 0 };

    for (const day of periodSessions("1Y", time)) {
      const summary = sessions.summaryAt(model, day, time);

      if (summary) {
        range.low = Math.min(range.low, summary.low);
        range.high = Math.max(range.high, summary.high);
      }
    }

    return { low: priceText(range.low), high: priceText(range.high) };
  }

  return {
    listings: STOCKS.map((stock) => ({ symbol: stock.symbol, name: stock.name })),
    trade,
    regularSession: (symbol: string, time: number) => regularSessionAt(modelOf(symbol), time),
    quote: (symbol: string, time: number): Quote => ({
      ...trade(symbol, time),
      regularSession: regularSessionAt(modelOf(symbol), time),
    }),
    hasTraded: (symbol: string, after: number, time: number) =>
      lastTrade(modelOf(symbol), time, after) !== undefined,
    trend: (symbol: string, time: number) => trendLine(modelOf(symbol), time),
    history: (symbol: string, period: Period, time: number) =>
      historyPoints(modelOf(symbol), period, time),
    candles: (symbol: string, period: Period, time: number) =>
      candles.periodCandles(modelOf(symbol), period, time),
    fiftyTwoWeekRange,
  };
}

export type Simulator = ReturnType<typeof createSimulator>;
