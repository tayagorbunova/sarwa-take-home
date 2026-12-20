import type { PriceRange, Quote, RegularSession } from "@sarwa-take-home/contracts";
import { latestTradingDay, tradingDayAtIndex } from "../market/calendar.ts";
import { createCandles } from "./candles.ts";
import { historyPoints, trendPoints } from "./history.ts";
import { closesInWindow, periodWindow } from "./periods.ts";
import { buildStockModel, lastTrade, previousCloseCents, type StockModel } from "./price-path.ts";
import type { PriceSource } from "./price-source.ts";
import { priceText } from "./price-text.ts";
import { createRegularSessions, hasOpened } from "./regular-session.ts";
import { STOCKS } from "./stocks.ts";

export function createSimulator(): PriceSource {
  const models = new Map(STOCKS.map((stock) => [stock.symbol, buildStockModel(stock)]));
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

  function quote(symbol: string, time: number): Quote {
    const model = modelOf(symbol);
    const trade = lastTrade(model, time);

    if (!trade) {
      throw new RangeError(`${symbol} hadn't traded by ${time}`);
    }

    return {
      symbol,
      price: priceText(trade.cents),
      time: trade.time,
      session: trade.session,
      regularSession: regularSessionAt(model, time),
    };
  }

  function fiftyTwoWeekRange(symbol: string, time: number): PriceRange {
    const model = modelOf(symbol);
    const range = { low: Infinity, high: 0 };

    for (const day of closesInWindow(periodWindow("1Y", time))) {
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
    quote,
    hasTraded: (symbol, after, time) => lastTrade(modelOf(symbol), time, after) !== undefined,
    trend: (symbol, time) => trendPoints(modelOf(symbol), time),
    history: (symbol, period, time) => historyPoints(modelOf(symbol), period, time),
    candles: (symbol, period, time) => candles.periodCandles(modelOf(symbol), period, time),
    fiftyTwoWeekRange,
  };
}
