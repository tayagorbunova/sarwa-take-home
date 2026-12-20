import { LRUCache } from "lru-cache";
import type { TradingDay } from "../market/calendar.ts";
import { itemAt } from "./item-at.ts";
import {
  dailyVolume,
  forEachTrade,
  openingAuctionTime,
  regularPrices,
  type StockModel,
  toCents,
} from "./price-path.ts";
import { regularVolumeShare } from "./trading-activity.ts";

const LIVE_SESSIONS_CACHED = 64;

export type RegularSummary = {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

type SessionTrades = {
  times: Float64Array;
  cents: Int32Array;
  highs: Int32Array;
  lows: Int32Array;
};

type SessionDay = {
  model: StockModel;
  day: TradingDay;
};

function regularTrades(model: StockModel, day: TradingDay): SessionTrades {
  const times: number[] = [];
  const cents: number[] = [];

  forEachTrade(model, day, { from: day.regularOpen, to: day.regularClose }, (trade) => {
    times.push(trade.time);
    cents.push(trade.cents);
  });

  const highs = Int32Array.from(cents);
  const lows = Int32Array.from(cents);

  for (let index = 1; index < cents.length; index += 1) {
    highs[index] = Math.max(itemAt(highs, index), itemAt(highs, index - 1));
    lows[index] = Math.min(itemAt(lows, index), itemAt(lows, index - 1));
  }

  return { times: Float64Array.from(times), cents: Int32Array.from(cents), highs, lows };
}

function lastIndexAtOrBefore(times: Float64Array, time: number) {
  let low = 0;
  let high = times.length;

  while (low < high) {
    const middle = (low + high) >>> 1;

    if (itemAt(times, middle) <= time) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low - 1;
}

function regularVolume(model: StockModel, day: TradingDay, time: number) {
  const elapsed = (time - day.regularOpen) / (day.regularClose - day.regularOpen);

  return Math.round(dailyVolume(model, day.index) * regularVolumeShare(elapsed));
}

function finishedSummary(model: StockModel, day: TradingDay): RegularSummary {
  const prices = regularPrices(model, day);

  return {
    open: toCents(prices.open),
    high: toCents(prices.high),
    low: toCents(prices.low),
    close: toCents(prices.close),
    volume: regularVolume(model, day, day.regularClose),
  };
}

export function hasOpened(model: StockModel, day: TradingDay, time: number) {
  return day.index >= model.firstDay && openingAuctionTime(model, day) <= time;
}

export function createRegularSessions() {
  const liveTrades = new LRUCache<string, SessionTrades, SessionDay>({
    max: LIVE_SESSIONS_CACHED,
    memoMethod: (_key, _stale, { context }) => regularTrades(context.model, context.day),
  });

  function inProgressSummary(model: StockModel, day: TradingDay, time: number): RegularSummary {
    const trades = liveTrades.memo(`${model.stock.symbol}:${day.index}`, {
      context: { model, day },
    });
    const last = lastIndexAtOrBefore(trades.times, time);

    return {
      open: itemAt(trades.cents, 0),
      high: itemAt(trades.highs, last),
      low: itemAt(trades.lows, last),
      close: itemAt(trades.cents, last),
      volume: regularVolume(model, day, time),
    };
  }

  function summaryAt(model: StockModel, day: TradingDay, time: number) {
    if (!hasOpened(model, day, time)) {
      return undefined;
    }

    return time >= day.regularClose
      ? finishedSummary(model, day)
      : inProgressSummary(model, day, time);
  }

  return { summaryAt };
}

export type RegularSessions = ReturnType<typeof createRegularSessions>;
