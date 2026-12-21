type Direction = "gain" | "loss" | "flat";

export type PriceChange = {
  from: number;
  to: number;
};

const CENTS_PER_DOLLAR = 100;

const PRICE_LOCALE = "en-US";

const PRICE = new Intl.NumberFormat(PRICE_LOCALE, { style: "currency", currency: "USD" });

const WHOLE_DOLLARS = new Intl.NumberFormat(PRICE_LOCALE, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const AMOUNT = new Intl.NumberFormat(PRICE_LOCALE, {
  style: "currency",
  currency: "USD",
  signDisplay: "exceptZero",
});

const PERCENT = new Intl.NumberFormat(PRICE_LOCALE, {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "never",
});

const SIGNS: Record<Direction, string> = { gain: "+", loss: "-", flat: "" };

export function toCents(text: string) {
  return Math.round(Number(text) * CENTS_PER_DOLLAR);
}

export function lowerPrice(first: string, second: string) {
  return toCents(second) < toCents(first) ? second : first;
}

export function higherPrice(first: string, second: string) {
  return toCents(second) > toCents(first) ? second : first;
}

export function changeBetween(from: string, to: string): PriceChange {
  return { from: toCents(from), to: toCents(to) };
}

function directionOf(cents: number): Direction {
  if (cents > 0) {
    return "gain";
  }

  return cents < 0 ? "loss" : "flat";
}

export function formatPrice(cents: number) {
  return PRICE.format(cents / CENTS_PER_DOLLAR);
}

export function formatWholeDollars(cents: number) {
  return WHOLE_DOLLARS.format(cents / CENTS_PER_DOLLAR);
}

export function formatUnsignedPercent(change: PriceChange) {
  return PERCENT.format(Math.abs((change.to - change.from) / change.from));
}

export function formatChange(change: PriceChange) {
  const cents = change.to - change.from;
  const direction = directionOf(cents);

  return {
    direction,
    amount: AMOUNT.format(cents / CENTS_PER_DOLLAR),
    percent: `${SIGNS[direction]}${formatUnsignedPercent(change)}`,
  };
}
