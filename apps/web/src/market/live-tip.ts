import {
  type Candle,
  type CandleHistory,
  type HistoryPoint,
  type PriceHistory,
  type Quote,
  coversRegularHoursOnly,
} from "@sarwa-take-home/contracts";
import { parsePrice } from "./price.ts";

export type Boundary = { kind: "ahead" } | { kind: "passed"; at: number };

export type LiveRange = {
  low: HistoryPoint;
  high: HistoryPoint;
};

export type LoadedHistory = PriceHistory & {
  liveRange: LiveRange | undefined;
};

function isHigher(first: string, second: string) {
  return parsePrice(first) >= parsePrice(second);
}

function isLower(first: string, second: string) {
  return parsePrice(first) <= parsePrice(second);
}

function higher(first: string, second: string) {
  return isHigher(second, first) ? second : first;
}

function lower(first: string, second: string) {
  return isLower(second, first) ? second : first;
}

function widenRange(range: LiveRange | undefined, reached: HistoryPoint): LiveRange {
  return {
    low: range === undefined || isLower(reached.price, range.low.price) ? reached : range.low,
    high: range === undefined || isHigher(reached.price, range.high.price) ? reached : range.high,
  };
}

function quotePoint(quote: Quote): HistoryPoint {
  return { time: quote.time, price: quote.price, session: quote.session };
}

export function withLiveTip(history: LoadedHistory, quote: Quote): LoadedHistory {
  const tip = history.points.at(-1);

  if (history.nextPointAt === null || (tip !== undefined && quote.time <= tip.time)) {
    return history;
  }

  return {
    ...history,
    points: [...history.points.slice(0, -1), quotePoint(quote)],
    liveRange: widenRange(history.liveRange, quotePoint(quote)),
  };
}

export function loadedHistory(
  fresh: PriceHistory,
  previous: LoadedHistory | undefined,
): LoadedHistory {
  const start = fresh.points[0];
  const tip = fresh.points.at(-1);

  if (start === undefined || tip === undefined) {
    return { ...fresh, liveRange: undefined };
  }

  const reached = previous?.liveRange ? [previous.liveRange.low, previous.liveRange.high] : [];
  const kept = reached.filter((point) => point.time >= start.time);

  return { ...fresh, liveRange: kept.reduce(widenRange, widenRange(undefined, tip)) };
}

export function historyBoundary(history: PriceHistory): Boundary {
  const tip = history.points.at(-1);

  if (history.nextPointAt === null || tip === undefined || tip.time <= history.nextPointAt) {
    return { kind: "ahead" };
  }

  return { kind: "passed", at: history.nextPointAt };
}

type CandleFit = "inside" | "after" | "outside";

function candleFit(candles: CandleHistory, quote: Quote): CandleFit {
  if (coversRegularHoursOnly(candles.length) && quote.session !== "regular") {
    return "outside";
  }

  if (candles.lastCandleEndsAt === null || quote.time > candles.lastCandleEndsAt) {
    return "after";
  }

  return "inside";
}

function isNewer(candles: CandleHistory, quote: Quote | undefined): quote is Quote {
  return quote !== undefined && quote.time > candles.time;
}

function movedCandle(candle: Candle, price: string): Candle {
  return {
    ...candle,
    high: higher(candle.high, price),
    low: lower(candle.low, price),
    close: price,
  };
}

export function withLiveCandle(candles: CandleHistory, quote: Quote | undefined): CandleHistory {
  const last = candles.candles.at(-1);

  if (!isNewer(candles, quote) || last === undefined || candleFit(candles, quote) !== "inside") {
    return candles;
  }

  return { ...candles, candles: [...candles.candles.slice(0, -1), movedCandle(last, quote.price)] };
}

export function candlesBoundary(candles: CandleHistory, quote: Quote | undefined): Boundary {
  if (!isNewer(candles, quote) || candleFit(candles, quote) !== "after") {
    return { kind: "ahead" };
  }

  return { kind: "passed", at: candles.time };
}
