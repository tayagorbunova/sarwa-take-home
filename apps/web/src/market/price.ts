type Direction = "gain" | "loss" | "flat";

export type PriceChange = {
  from: number;
  to: number;
};

const DECIMAL_PLACES = 6;

const MILLIONTHS_PER_CENT = 10_000;

const CENTS_PER_DOLLAR = 100;

const MILLIONTHS_PER_DOLLAR = MILLIONTHS_PER_CENT * CENTS_PER_DOLLAR;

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

export function parsePrice(text: string) {
  return Number(`${text}e${DECIMAL_PLACES}`);
}

function toCents(millionths: number) {
  return Math.sign(millionths) * Math.round(Math.abs(millionths) / MILLIONTHS_PER_CENT);
}

function directionOf(cents: number): Direction {
  if (cents > 0) {
    return "gain";
  }

  return cents < 0 ? "loss" : "flat";
}

export function formatPrice(price: number) {
  return PRICE.format(toCents(price) / CENTS_PER_DOLLAR);
}

export function formatWholeDollars(price: number) {
  return WHOLE_DOLLARS.format(price / MILLIONTHS_PER_DOLLAR);
}

export function formatUnsignedPercent(change: PriceChange) {
  return PERCENT.format(Math.abs((change.to - change.from) / change.from));
}

export function formatChange(change: PriceChange) {
  const cents = toCents(change.to - change.from);
  const direction = directionOf(cents);

  return {
    direction,
    amount: AMOUNT.format(cents / CENTS_PER_DOLLAR),
    percent: `${SIGNS[direction]}${formatUnsignedPercent(change)}`,
  };
}
