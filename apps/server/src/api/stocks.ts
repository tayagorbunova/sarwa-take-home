import {
  CANDLES_PATH,
  type CandleHistory,
  HISTORY_PATH,
  historyQuerySchema,
  type PriceHistory,
  STATISTICS_PATH,
  type Statistics,
  STOCK_PATH,
  STOCKS_PATH,
  type Stock,
  type StockList,
  stockListQuerySchema,
  stockParamsSchema,
  type StockReply,
} from "@sarwa-take-home/contracts";
import type { FastifyPluginCallback, FastifyRequest } from "fastify";
import { CANDLE_LENGTHS, chartPeriod } from "../prices/periods.ts";
import type { Listing, PriceSource } from "../prices/price-source.ts";

const PAGE_SIZE = 50;

export class UnlistedStockError extends Error {}

function isSymbol(listing: Listing, text: string) {
  return listing.symbol.toLowerCase() === text;
}

function matchesSearch(listing: Listing, text: string) {
  return listing.name.toLowerCase().includes(text) || listing.symbol.toLowerCase().startsWith(text);
}

function searched(listings: readonly Listing[], query: string) {
  const text = query.toLowerCase();

  return listings
    .filter((listing) => matchesSearch(listing, text))
    .toSorted((first, second) => Number(isSymbol(second, text)) - Number(isSymbol(first, text)));
}

function clockTime(request: FastifyRequest) {
  return Date.now() + request.clockOffset;
}

export const stockRoutes: FastifyPluginCallback<{ prices: PriceSource }> = (
  scope,
  options,
  done,
) => {
  const listings = new Map(options.prices.listings.map((listing) => [listing.symbol, listing]));

  function listingOf(request: FastifyRequest) {
    const symbol = stockParamsSchema.parse(request.params).symbol;
    const listing = listings.get(symbol);

    if (!listing) {
      throw new UnlistedStockError(`${symbol} isn't listed`);
    }

    return listing;
  }

  function stockAt(listing: Listing, time: number): Stock {
    return {
      ...listing,
      quote: options.prices.quote(listing.symbol, time),
      trend: options.prices.trend(listing.symbol, time),
    };
  }

  scope.get(STOCKS_PATH, (request): StockList => {
    const time = clockTime(request);
    const asked = stockListQuerySchema.parse(request.query);

    if (asked.kind === "symbols") {
      const symbols = new Set(asked.symbols);
      const stocks = options.prices.listings
        .filter((listing) => symbols.has(listing.symbol))
        .map((listing) => stockAt(listing, time));

      return { time, stocks, total: stocks.length, nextCursor: null };
    }

    const matches = searched(options.prices.listings, asked.query);
    const start = Number(asked.cursor ?? 0);
    const end = start + PAGE_SIZE;
    const stocks = matches.slice(start, end).map((listing) => stockAt(listing, time));

    return {
      time,
      stocks,
      total: matches.length,
      nextCursor: end < matches.length ? String(end) : null,
    };
  });

  scope.get(STOCK_PATH, (request): StockReply => {
    const time = clockTime(request);

    return { time, stock: stockAt(listingOf(request), time) };
  });

  scope.get(HISTORY_PATH, (request): PriceHistory => {
    const symbol = listingOf(request).symbol;
    const period = historyQuerySchema.parse(request.query).period;
    const time = clockTime(request);

    return {
      symbol,
      ...chartPeriod(period, time),
      ...options.prices.history(symbol, period, time),
    };
  });

  scope.get(CANDLES_PATH, (request): CandleHistory => {
    const symbol = listingOf(request).symbol;
    const period = historyQuerySchema.parse(request.query).period;
    const time = clockTime(request);

    return {
      symbol,
      ...chartPeriod(period, time),
      length: CANDLE_LENGTHS[period],
      ...options.prices.candles(symbol, period, time),
      time,
    };
  });

  scope.get(STATISTICS_PATH, (request): Statistics => {
    const symbol = listingOf(request).symbol;

    return {
      symbol,
      fiftyTwoWeekRange: options.prices.fiftyTwoWeekRange(symbol, clockTime(request)),
    };
  });

  done();
};
