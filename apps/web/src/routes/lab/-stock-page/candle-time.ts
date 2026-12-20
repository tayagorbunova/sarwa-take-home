import type { Candle, CandleLength } from "@/routes/lab/-mock/mock-candles.ts";
import type { Period } from "@/routes/lab/-mock/mock-history.ts";

const NEW_YORK = "America/New_York";

const NEW_YORK_ZONE = "\u00a0ET";

const CLOCK = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  hour: "numeric",
  minute: "2-digit",
});

const WEEKDAY_CLOCK = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
});

const MONTH_DAY_CLOCK = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const FULL_DATE = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  month: "short",
  day: "numeric",
  year: "numeric",
});

const MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  month: "short",
  year: "numeric",
});

const INTRADAY_CLOCKS: Partial<Record<Period, Intl.DateTimeFormat>> = {
  "1D": CLOCK,
  "1W": WEEKDAY_CLOCK,
};

export function candleTime(period: Period, length: CandleLength, candle: Candle) {
  if (length === "1 month") {
    return MONTH_YEAR.format(candle.time);
  }

  if (length === "1 week") {
    return `Week of ${FULL_DATE.format(candle.time)}`;
  }

  if (length === "1 day") {
    return FULL_DATE.format(candle.time);
  }

  const clock = INTRADAY_CLOCKS[period] ?? MONTH_DAY_CLOCK;

  return `${clock.format(candle.time)}${NEW_YORK_ZONE}`;
}
