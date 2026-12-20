import type { Candle, Period } from "@sarwa-take-home/contracts";
import { LRUCache } from "lru-cache";
import { latestTradingDay, type TradingDay } from "../market/calendar.ts";
import { CANDLE_LENGTHS, closesInWindow, type MultiDayPeriod, periodWindow } from "./periods.ts";
import { forEachTrade, type StockModel } from "./price-path.ts";
import { priceText } from "./price-text.ts";
import type { RegularSessions } from "./regular-session.ts";

const FINISHED_DAYS_CACHED = 256;

type CandleCents = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

type CandleDay = {
  model: StockModel;
  day: TradingDay;
  step: number;
};

function candleStep(period: "1D" | "1W") {
  return Temporal.Duration.from(CANDLE_LENGTHS[period]).total("milliseconds");
}

function toCandle(candle: CandleCents): Candle {
  return {
    time: candle.time,
    open: priceText(candle.open),
    high: priceText(candle.high),
    low: priceText(candle.low),
    close: priceText(candle.close),
  };
}

function addToCandle<Key>(candles: Map<Key, CandleCents>, key: Key, part: CandleCents) {
  const candle = candles.get(key);

  if (!candle) {
    candles.set(key, { ...part });

    return;
  }

  candle.high = Math.max(candle.high, part.high);
  candle.low = Math.min(candle.low, part.low);
  candle.close = part.close;
}

function intradayCandles(model: StockModel, day: TradingDay, step: number, until: number) {
  const candles = new Map<number, CandleCents>();

  forEachTrade(model, day, { from: day.start, to: Math.min(until, day.end) }, (trade) => {
    const time = day.start + (Math.ceil((trade.time - day.start) / step) - 1) * step;
    addToCandle(candles, time, {
      time,
      open: trade.cents,
      high: trade.cents,
      low: trade.cents,
      close: trade.cents,
    });
  });

  return [...candles.values()];
}

function groupedCandles(
  model: StockModel,
  sessions: RegularSessions,
  days: TradingDay[],
  now: number,
  group: (day: TradingDay) => string,
) {
  const candles = new Map<string, CandleCents>();

  for (const day of days) {
    const summary = sessions.summaryAt(model, day, now);

    if (summary) {
      addToCandle(candles, group(day), { ...summary, time: day.regularOpen });
    }
  }

  return [...candles.values()];
}

export function createCandles(sessions: RegularSessions) {
  const finishedDays = new LRUCache<string, CandleCents[], CandleDay>({
    max: FINISHED_DAYS_CACHED,
    memoMethod: (_key, _stale, { context }) =>
      intradayCandles(context.model, context.day, context.step, context.day.end),
  });

  function dayCandles(model: StockModel, day: TradingDay, step: number, now: number) {
    if (now < day.end) {
      return intradayCandles(model, day, step, now);
    }

    return finishedDays.memo(`${model.stock.symbol}:${day.index}:${step}`, {
      context: { model, day, step },
    });
  }

  function multiDayCandles(model: StockModel, period: MultiDayPeriod, now: number) {
    const window = periodWindow(period, now);
    const days = closesInWindow(window);

    switch (period) {
      case "1W": {
        const step = candleStep("1W");

        return window.days.flatMap((day) =>
          dayCandles(model, day, step, now).filter((candle) => candle.time + step > window.from),
        );
      }
      case "1M":
      case "3M":
        return groupedCandles(model, sessions, days, now, (day) => day.date);
      case "1Y":
        return groupedCandles(model, sessions, days, now, (day) => day.week);
      case "5Y":
        return groupedCandles(model, sessions, days, now, (day) => day.month);
    }
  }

  function periodCandles(model: StockModel, period: Period, now: number) {
    const candles =
      period === "1D"
        ? dayCandles(model, latestTradingDay(now), candleStep("1D"), now)
        : multiDayCandles(model, period, now);

    return candles.map(toCandle);
  }

  return { periodCandles };
}
