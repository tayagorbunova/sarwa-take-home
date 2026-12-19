import type { MockQuote } from "@/routes/lab/-mock/mock-market.ts";

export const CHANGE_FORMATS = ["percent", "amount", "both"] as const;

export type ChangeFormat = (typeof CHANGE_FORMATS)[number];

export type Direction = "gain" | "loss" | "flat";

export type PriceChange = {
  from: number;
  to: number;
};

const PRICE = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const AMOUNT = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  signDisplay: "exceptZero",
});

const PERCENT = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "never",
});

const SIGNS: Record<Direction, string> = { gain: "+", loss: "-", flat: "" };

export function formatPrice(price: number) {
  return PRICE.format(price);
}

export function sinceClose(quote: Pick<MockQuote, "price" | "previousClose">): PriceChange {
  return { from: quote.previousClose, to: quote.price };
}

function difference(change: PriceChange) {
  const amount = change.to - change.from;

  return { amount, percent: amount / change.from };
}

export function changeDirection(change: PriceChange): Direction {
  const cents = Math.round((change.to - change.from) * 100);

  if (cents > 0) {
    return "gain";
  }

  return cents < 0 ? "loss" : "flat";
}

function formatAmount(change: PriceChange) {
  return AMOUNT.format(difference(change).amount);
}

function formatPercent(change: PriceChange) {
  return `${SIGNS[changeDirection(change)]}${PERCENT.format(Math.abs(difference(change).percent))}`;
}

export function formatChange(change: PriceChange, format: ChangeFormat) {
  if (format === "amount") {
    return formatAmount(change);
  }

  if (format === "percent") {
    return formatPercent(change);
  }

  return `${formatAmount(change)} (${formatPercent(change)})`;
}
