import type { PriceRange, Quote, Statistics } from "@sarwa-take-home/contracts";
import { newYorkDate } from "@/market/clock-time.ts";
import { formatPrice, parsePrice } from "@/market/price.ts";
import { m } from "@/paraglide/messages.js";

export type KeyNumbers = {
  session: Quote["regularSession"];
  yearRange: PriceRange;
};

export const KEY_NUMBERS = ["open", "previousClose", "dayRange", "yearRange", "volume"] as const;

export type KeyNumberName = (typeof KEY_NUMBERS)[number];

const VOLUME = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

const WEEKDAY = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });

export const KEY_NUMBER_LABELS: Readonly<Record<KeyNumberName, () => string>> = {
  open: m.key_statistics_open,
  previousClose: m.key_statistics_previous_close,
  dayRange: m.key_statistics_day_range,
  yearRange: m.key_statistics_year_range,
  volume: m.key_statistics_volume,
};

function lower(first: string, second: string) {
  return parsePrice(second) < parsePrice(first) ? second : first;
}

function higher(first: string, second: string) {
  return parsePrice(second) > parsePrice(first) ? second : first;
}

function formatRange(range: PriceRange) {
  const low = formatPrice(parsePrice(range.low));
  const high = formatPrice(parsePrice(range.high));

  return low === high ? low : m.key_statistics_range({ low, high });
}

export function keyNumbers(quote: Quote, statistics: Statistics): KeyNumbers {
  const session = quote.regularSession;
  const year = statistics.fiftyTwoWeekRange;

  return {
    session,
    yearRange: { low: lower(year.low, session.low), high: higher(year.high, session.high) },
  };
}

export function keyNumberValue(name: KeyNumberName, numbers: KeyNumbers) {
  const session = numbers.session;

  switch (name) {
    case "open":
      return formatPrice(parsePrice(session.open));
    case "previousClose":
      return formatPrice(parsePrice(session.previousClose));
    case "dayRange":
      return formatRange({ low: session.low, high: session.high });
    case "yearRange":
      return formatRange(numbers.yearRange);
    case "volume":
      return VOLUME.format(session.volume);
  }
}

export function closeNote(session: KeyNumbers["session"], now: number) {
  if (session.close === null) {
    return undefined;
  }

  if (session.date === newYorkDate(now)) {
    return m.key_statistics_as_of_todays_close();
  }

  return m.key_statistics_as_of_close({ day: WEEKDAY.format(new Date(`${session.date}T12:00Z`)) });
}
