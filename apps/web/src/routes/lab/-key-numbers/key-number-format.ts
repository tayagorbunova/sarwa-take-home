import type { KeyNumbers, PriceRange } from "@/routes/lab/-mock/mock-history.ts";
import { formatPrice } from "@/routes/lab/-stock-list/format.ts";
import { isSameNewYorkDay, weekdayName } from "@/routes/lab/-stock-page/readout.ts";

export const VOLUME_FORMATS = ["short", "full"] as const;

export type VolumeFormat = (typeof VOLUME_FORMATS)[number];

export const KEY_NUMBERS = ["open", "previousClose", "dayRange", "yearRange", "volume"] as const;

export type KeyNumberName = (typeof KEY_NUMBERS)[number];

export const KEY_NUMBER_LABELS: Record<KeyNumberName, string> = {
  open: "Open",
  previousClose: "Previous close",
  dayRange: "Day’s range",
  yearRange: "52-week range",
  volume: "Volume",
};

const PRICE = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const VOLUMES: Record<VolumeFormat, Intl.NumberFormat> = {
  short: new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }),
  full: new Intl.NumberFormat("en-US"),
};

export function formatRange(range: PriceRange) {
  if (range.low === range.high) {
    return formatPrice(range.low);
  }

  return PRICE.formatRange(range.low, range.high);
}

export function formatVolume(volume: number, format: VolumeFormat) {
  return VOLUMES[format].format(volume);
}

export function keyNumberValue(name: KeyNumberName, numbers: KeyNumbers, format: VolumeFormat) {
  const values: Record<KeyNumberName, string> = {
    open: formatPrice(numbers.open),
    previousClose: formatPrice(numbers.previousClose),
    dayRange: formatRange(numbers.dayRange),
    yearRange: formatRange(numbers.yearRange),
    volume: formatVolume(numbers.volume, format),
  };

  return values[name];
}

export function asOfClose(closeTime: number, clock: number) {
  const day = isSameNewYorkDay(closeTime, clock) ? "today" : weekdayName(closeTime);

  return `As of ${day}’s close`;
}
