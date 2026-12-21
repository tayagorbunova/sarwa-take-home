import type { CandleLength, ChartPeriod, Period } from "@sarwa-take-home/contracts";
import {
  latestTradingDay,
  NEW_YORK,
  type TradingDay,
  tradingDaysBetween,
} from "../market/calendar.ts";

export const CANDLE_LENGTHS: Readonly<Record<Period, CandleLength>> = {
  "1D": "PT30M",
  "1W": "PT2H",
  "1M": "P1D",
  "3M": "P1D",
  "1Y": "P1W",
  "5Y": "P1M",
};

export type MultiDayPeriod = Exclude<Period, "1D">;

const PERIOD_SPANS: Readonly<Record<MultiDayPeriod, Temporal.DurationLike>> = {
  "1W": { weeks: 1 },
  "1M": { months: 1 },
  "3M": { months: 3 },
  "1Y": { years: 1 },
  "5Y": { years: 5 },
};

export type PeriodWindow = {
  from: number;
  days: TradingDay[];
};

export function periodWindow(period: MultiDayPeriod, now: number): PeriodWindow {
  const from = Temporal.Instant.fromEpochMilliseconds(now)
    .toZonedDateTimeISO(NEW_YORK)
    .subtract(PERIOD_SPANS[period]).epochMilliseconds;

  return { from, days: tradingDaysBetween(from, now) };
}

export function closesInWindow(window: PeriodWindow) {
  return window.days.filter((day) => day.regularClose >= window.from);
}

function chartDay(day: TradingDay) {
  return { date: day.date, start: day.start, regularClose: day.regularClose, end: day.end };
}

export function chartPeriod(period: Period, now: number): ChartPeriod {
  switch (period) {
    case "1D":
      return { period, day: chartDay(latestTradingDay(now)) };
    case "1W":
      return { period, days: periodWindow(period, now).days.map(chartDay) };
    default:
      return { period };
  }
}
