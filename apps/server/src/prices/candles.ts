import {
  type Candle,
  type CandleLength,
  coversRegularHoursOnly,
  type Period,
  type RegularHoursCandleLength,
} from "@sarwa-take-home/contracts";
import { LRUCache } from "lru-cache";
import {
  latestTradingDay,
  TRADING_DAY_COUNT,
  type TradingDay,
  tradingDayAtIndex,
} from "../market/calendar.ts";
import { startPrice } from "./history.ts";
import { CANDLE_LENGTHS, type MultiDayPeriod, periodSessions, periodWindow } from "./periods.ts";
import { forEachTrade, type StockModel } from "./price-path.ts";
import { priceText } from "./price-text.ts";
import type { RegularSessions } from "./regular-session.ts";

const FINISHED_DAYS_CACHED = 256;

type CandleCents = {
  time: number;
  end: number;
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

const SESSION_GROUPS: Readonly<Record<RegularHoursCandleLength, (day: TradingDay) => string>> = {
  P1D: (day) => day.date,
  P1W: (day) => day.week,
  P1M: (day) => day.month,
};

function candleStep(length: CandleLength) {
  return Temporal.Duration.from(length).total("milliseconds");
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
    const time = day.start + Math.floor((trade.time - day.start) / step) * step;
    addToCandle(candles, time, {
      time,
      end: Math.min(time + step, day.end),
      open: trade.cents,
      high: trade.cents,
      low: trade.cents,
      close: trade.cents,
    });
  });

  return [...candles.values()];
}

function lastCloseOfGroup(day: TradingDay, group: (day: TradingDay) => string) {
  let last = day;

  for (let index = day.index + 1; index < TRADING_DAY_COUNT; index += 1) {
    const next = tradingDayAtIndex(index);

    if (group(next) !== group(day)) {
      break;
    }

    last = next;
  }

  return last.regularClose;
}

function fromStartOfGroup(days: TradingDay[], group: (day: TradingDay) => string) {
  const [first] = days;
  const earlier: TradingDay[] = [];

  for (let index = (first?.index ?? 0) - 1; first !== undefined && index >= 0; index -= 1) {
    const day = tradingDayAtIndex(index);

    if (group(day) !== group(first)) {
      break;
    }

    earlier.unshift(day);
  }

  return [...earlier, ...days];
}

function groupedCandles(
  model: StockModel,
  sessions: RegularSessions,
  days: TradingDay[],
  now: number,
  group: (day: TradingDay) => string,
) {
  const candles = new Map<string, CandleCents>();

  for (const day of fromStartOfGroup(days, group)) {
    const summary = sessions.summaryAt(model, day, now);

    if (summary) {
      const key = group(day);
      const end = candles.get(key)?.end ?? lastCloseOfGroup(day, group);
      addToCandle(candles, key, { ...summary, time: day.regularOpen, end });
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
    const length = CANDLE_LENGTHS[period];

    if (coversRegularHoursOnly(length)) {
      return groupedCandles(
        model,
        sessions,
        periodSessions(period, now),
        now,
        SESSION_GROUPS[length],
      );
    }

    const window = periodWindow(period, now);

    const step = candleStep(length);

    return window.days.flatMap((day) =>
      dayCandles(model, day, step, now).filter((candle) => candle.end > window.from),
    );
  }

  function periodCandles(model: StockModel, period: Period, now: number) {
    const candles =
      period === "1D"
        ? dayCandles(model, latestTradingDay(now), candleStep(CANDLE_LENGTHS[period]), now)
        : multiDayCandles(model, period, now);

    return {
      startPrice: startPrice(model, period, now),
      candles: candles.map(toCandle),
      lastCandleEndsAt: candles.at(-1)?.end ?? null,
    };
  }

  return { periodCandles };
}
