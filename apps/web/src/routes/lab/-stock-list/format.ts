import type { MockQuote } from "@/routes/lab/-mock/mock-market.ts";

export const CHANGE_FORMATS = ["percent", "amount", "both"] as const;

export type ChangeFormat = (typeof CHANGE_FORMATS)[number];

export type Direction = "gain" | "loss" | "flat";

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

function dayChange(quote: MockQuote) {
  const amount = quote.price - quote.previousClose;

  return { amount, percent: amount / quote.previousClose };
}

export function changeDirection(quote: MockQuote): Direction {
  const cents = Math.round((quote.price - quote.previousClose) * 100);

  if (cents > 0) {
    return "gain";
  }

  return cents < 0 ? "loss" : "flat";
}

function formatAmount(quote: MockQuote) {
  return AMOUNT.format(dayChange(quote).amount);
}

function formatPercent(quote: MockQuote) {
  return `${SIGNS[changeDirection(quote)]}${PERCENT.format(Math.abs(dayChange(quote).percent))}`;
}

export function formatChange(quote: MockQuote, format: ChangeFormat) {
  if (format === "amount") {
    return formatAmount(quote);
  }

  if (format === "percent") {
    return formatPercent(quote);
  }

  return `${formatAmount(quote)} (${formatPercent(quote)})`;
}
