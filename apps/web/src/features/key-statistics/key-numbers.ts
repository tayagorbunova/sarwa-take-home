import type { PriceRange, Quote, Statistics } from "@sarwa-take-home/contracts";
import { newYorkDate, weekdayName } from "@/market/clock-time.ts";
import { formatPrice, parsePrice } from "@/market/price.ts";
import { m } from "@/paraglide/messages.js";
import { INTL_LOCALE } from "@/shared/intl-locale.ts";

export type KeyNumbers = {
  session: Quote["regularSession"];
  yearRange: PriceRange;
};

export const KEY_NUMBERS = ["open", "previousClose", "dayRange", "yearRange", "volume"] as const;

export type KeyNumberName = (typeof KEY_NUMBERS)[number];

const WHOLE_VOLUME = new Intl.NumberFormat(INTL_LOCALE);

const COMPACT_VOLUME = new Intl.NumberFormat(INTL_LOCALE, {
  notation: "compact",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const SMALLEST_COMPACT_VOLUME = 1000;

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

function formatVolume(volume: number) {
  return (volume < SMALLEST_COMPACT_VOLUME ? WHOLE_VOLUME : COMPACT_VOLUME).format(volume);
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
      return formatVolume(session.volume);
  }
}

export function closeNote(session: KeyNumbers["session"], now: number) {
  if (session.close === null) {
    return undefined;
  }

  if (session.date === newYorkDate(now)) {
    return m.key_statistics_as_of_todays_close();
  }

  return m.key_statistics_as_of_close({ day: weekdayName(session.date) });
}
