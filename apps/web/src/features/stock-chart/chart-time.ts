import type { CandleLength, Period } from "@sarwa-take-home/contracts";
import { NEW_YORK } from "@/market/clock-time.ts";
import { m } from "@/paraglide/messages.js";
import { INTL_LOCALE } from "@/shared/intl-locale.ts";

const CLOCK = new Intl.DateTimeFormat(INTL_LOCALE, {
  timeZone: NEW_YORK,
  hour: "numeric",
  minute: "2-digit",
});

const WEEKDAY_CLOCK = new Intl.DateTimeFormat(INTL_LOCALE, {
  timeZone: NEW_YORK,
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
});

const MONTH_DAY_CLOCK = new Intl.DateTimeFormat(INTL_LOCALE, {
  timeZone: NEW_YORK,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const FULL_DATE = new Intl.DateTimeFormat(INTL_LOCALE, {
  timeZone: NEW_YORK,
  month: "short",
  day: "numeric",
  year: "numeric",
});

const MONTH_YEAR = new Intl.DateTimeFormat(INTL_LOCALE, {
  timeZone: NEW_YORK,
  month: "short",
  year: "numeric",
});

function newYorkTime(clock: Intl.DateTimeFormat, time: number) {
  return m.stock_chart_new_york_time({ time: clock.format(time) });
}

const POINT_TIMES: Readonly<Record<Period, (time: number) => string>> = {
  "1D": (time) => newYorkTime(CLOCK, time),
  "1W": (time) => newYorkTime(WEEKDAY_CLOCK, time),
  "1M": (time) => newYorkTime(MONTH_DAY_CLOCK, time),
  "3M": (time) => FULL_DATE.format(time),
  "1Y": (time) => FULL_DATE.format(time),
  "5Y": (time) => FULL_DATE.format(time),
};

const CANDLE_TIMES: Readonly<Record<CandleLength, (time: number) => string>> = {
  PT30M: (time) => newYorkTime(CLOCK, time),
  PT2H: (time) => newYorkTime(WEEKDAY_CLOCK, time),
  P1D: (time) => FULL_DATE.format(time),
  P1W: (time) => m.stock_chart_week_of({ date: FULL_DATE.format(time) }),
  P1M: (time) => MONTH_YEAR.format(time),
};

export function pointTime(period: Period, time: number) {
  return POINT_TIMES[period](time);
}

export function candleTime(length: CandleLength, time: number) {
  return CANDLE_TIMES[length](time);
}
