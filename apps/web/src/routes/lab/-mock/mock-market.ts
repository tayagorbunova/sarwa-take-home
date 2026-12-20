import { useSyncExternalStore } from "react";
import type { PriceRange } from "./mock-history.ts";
import { gaussian, intradayPoints, seededRandom } from "./random.ts";
import { MOCK_STOCKS, type MockStock } from "./stocks.ts";

const TICK_MS = 1000;

const MOVE_VOLATILITY = 0.0003;

const QUIETEST_PACE = 0.15;

const BUSIEST_PACE = 0.6;

const MEASURED_PACES: Record<string, number> = { AAPL: 0.5 };

const MOST_CATCH_UP_TICKS = 60;

export type PriceMove = {
  direction: "up" | "down";
  id: number;
};

export type MockQuote = MockStock & {
  points: readonly number[];
  range: PriceRange;
  pace: number;
  lastMove: PriceMove | null;
};

export function mockQuote(stock: MockStock): MockQuote {
  const random = seededRandom(`${stock.symbol}-pace`);
  const pace = QUIETEST_PACE + random() * (BUSIEST_PACE - QUIETEST_PACE);

  return {
    ...stock,
    points: intradayPoints(stock.symbol, stock.previousClose, stock.price),
    range: { low: stock.price, high: stock.price },
    pace: MEASURED_PACES[stock.symbol] ?? pace,
    lastMove: null,
  };
}

const listeners = new Set<() => void>();

let quotes: readonly MockQuote[] = MOCK_STOCKS.map(mockQuote);

let moveCount = 0;

let timer: number | undefined;

let frozenAt: number | null = null;

function randomCents(price: number) {
  const cents = Math.round(gaussian(Math.random) * MOVE_VOLATILITY * price * 100);

  if (cents !== 0) {
    return cents;
  }

  return Math.random() < 0.5 ? -1 : 1;
}

function move(quote: MockQuote): MockQuote {
  if (Math.random() > quote.pace) {
    return quote;
  }

  const cents = randomCents(quote.price);
  const price = Math.round(quote.price * 100 + cents) / 100;
  moveCount += 1;

  return {
    ...quote,
    price,
    points: [...quote.points.slice(0, -1), price],
    range: { low: Math.min(quote.range.low, price), high: Math.max(quote.range.high, price) },
    lastMove: { direction: cents > 0 ? "up" : "down", id: moveCount },
  };
}

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function tick() {
  if (frozenAt !== null) {
    return;
  }

  quotes = quotes.map(move);
  notify();
}

function catchUp(quote: MockQuote, ticks: number): MockQuote {
  let next = quote;

  for (let count = 0; count < ticks; count += 1) {
    next = move(next);
  }

  if (next.price === quote.price) {
    return { ...next, lastMove: quote.lastMove };
  }

  moveCount += 1;

  return {
    ...next,
    lastMove: { direction: next.price > quote.price ? "up" : "down", id: moveCount },
  };
}

export function freezeMockMarket() {
  frozenAt ??= Date.now();
}

export function thawMockMarket() {
  frozenAt = null;
}

export function resumeMockMarket() {
  if (frozenAt === null) {
    return;
  }

  const ticks = Math.min(Math.round((Date.now() - frozenAt) / TICK_MS), MOST_CATCH_UP_TICKS);
  frozenAt = null;
  quotes = quotes.map((quote) => catchUp(quote, ticks));
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (listeners.size === 1) {
    timer = window.setInterval(tick, TICK_MS);
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      window.clearInterval(timer);
    }
  };
}

export function useMockQuotes() {
  return useSyncExternalStore(subscribe, () => quotes);
}
