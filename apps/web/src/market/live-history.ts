import {
  type Candle,
  type CandleHistory,
  type HistoryPoint,
  type PriceHistory,
  type Trade,
  coversRegularHoursOnly,
} from "@sarwa-take-home/contracts";
import { higherPrice, lowerPrice, toCents } from "./price.ts";

export type Boundary = { kind: "ahead" } | { kind: "passed"; at: number };

type LiveRange = {
  low: HistoryPoint;
  high: HistoryPoint;
};

export type LoadedHistory = PriceHistory & {
  liveRange: LiveRange | undefined;
};

function isHigher(first: string, second: string) {
  return toCents(first) >= toCents(second);
}

function isLower(first: string, second: string) {
  return toCents(first) <= toCents(second);
}

function widenRange(range: LiveRange | undefined, reached: HistoryPoint): LiveRange {
  return {
    low: range === undefined || isLower(reached.price, range.low.price) ? reached : range.low,
    high: range === undefined || isHigher(reached.price, range.high.price) ? reached : range.high,
  };
}

function tradePoint(trade: Trade): HistoryPoint {
  return { time: trade.time, price: trade.price, session: trade.session };
}

export function withLivePoint(history: LoadedHistory, trade: Trade): LoadedHistory {
  const last = history.points.at(-1);

  if (history.nextPointAt === null || (last !== undefined && trade.time <= last.time)) {
    return history;
  }

  return {
    ...history,
    points: [...history.points.slice(0, -1), tradePoint(trade)],
    liveRange: widenRange(history.liveRange, tradePoint(trade)),
  };
}

export function loadedHistory(
  fresh: PriceHistory,
  previous: LoadedHistory | undefined,
): LoadedHistory {
  const start = fresh.points[0];
  const last = fresh.points.at(-1);

  if (start === undefined || last === undefined) {
    return { ...fresh, liveRange: undefined };
  }

  const reached = previous?.liveRange ? [previous.liveRange.low, previous.liveRange.high] : [];
  const kept = reached.filter((point) => point.time >= start.time);

  return { ...fresh, liveRange: kept.reduce(widenRange, widenRange(undefined, last)) };
}

export function historyBoundary(history: PriceHistory): Boundary {
  const last = history.points.at(-1);

  if (history.nextPointAt === null || last === undefined || last.time <= history.nextPointAt) {
    return { kind: "ahead" };
  }

  return { kind: "passed", at: history.nextPointAt };
}

type CandleFit = "inside" | "after" | "outside";

function candleFit(history: CandleHistory, trade: Trade): CandleFit {
  if (coversRegularHoursOnly(history.length) && trade.session !== "regular") {
    return "outside";
  }

  if (history.lastCandleEndsAt === null || trade.time > history.lastCandleEndsAt) {
    return "after";
  }

  return "inside";
}

function isNewer(history: CandleHistory, trade: Trade | undefined): trade is Trade {
  return trade !== undefined && trade.time > history.time;
}

function movedCandle(candle: Candle, price: string): Candle {
  return {
    ...candle,
    high: higherPrice(candle.high, price),
    low: lowerPrice(candle.low, price),
    close: price,
  };
}

export function withLiveCandle(history: CandleHistory, trade: Trade | undefined): CandleHistory {
  const last = history.candles.at(-1);

  if (!isNewer(history, trade) || last === undefined || candleFit(history, trade) !== "inside") {
    return history;
  }

  return { ...history, candles: [...history.candles.slice(0, -1), movedCandle(last, trade.price)] };
}

export function candlesBoundary(history: CandleHistory, trade: Trade | undefined): Boundary {
  if (!isNewer(history, trade) || candleFit(history, trade) !== "after") {
    return { kind: "ahead" };
  }

  return { kind: "passed", at: history.time };
}
