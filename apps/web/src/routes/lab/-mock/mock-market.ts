import { useSyncExternalStore } from "react";
import type { PriceRange } from "./mock-history.ts";
import { gaussian, intradayPoints, seededRandom } from "./random.ts";
import { MOCK_STOCKS, type MockStock } from "./stocks.ts";

const TICK_MS = 1000;

const MOVE_VOLATILITY = 0.0003;

const QUIETEST_PACE = 0.15;

const BUSIEST_PACE = 0.6;

const MEASURED_PACES: Record<string, number> = { AAPL: 0.5 };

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

function tick() {
  quotes = quotes.map(move);

  for (const listener of listeners) {
    listener();
  }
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
