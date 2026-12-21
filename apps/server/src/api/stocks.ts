import {
  CANDLES_PATH,
  type CandleHistory,
  HISTORY_PATH,
  historyQuerySchema,
  type PriceHistory,
  STATISTICS_PATH,
  type Statistics,
  STOCKS_PATH,
  type StockList,
  stockParamsSchema,
} from "@sarwa-take-home/contracts";
import type { FastifyPluginCallback, FastifyRequest } from "fastify";
import { CANDLE_LENGTHS, chartPeriod } from "../prices/periods.ts";
import type { PriceSource } from "../prices/price-source.ts";

export class UnlistedStockError extends Error {}

function clockTime(request: FastifyRequest) {
  return Date.now() + request.clockOffset;
}

export const stockRoutes: FastifyPluginCallback<{ prices: PriceSource }> = (
  scope,
  options,
  done,
) => {
  const listed = new Set(options.prices.listings.map((listing) => listing.symbol));

  function listedSymbol(request: FastifyRequest) {
    const symbol = stockParamsSchema.parse(request.params).symbol;

    if (!listed.has(symbol)) {
      throw new UnlistedStockError(`${symbol} isn't listed`);
    }

    return symbol;
  }

  scope.get(STOCKS_PATH, (request): StockList => {
    const time = clockTime(request);
    const stocks = options.prices.listings.map((listing) => ({
      ...listing,
      quote: options.prices.quote(listing.symbol, time),
      trend: options.prices.trend(listing.symbol, time),
    }));

    return { time, stocks };
  });

  scope.get(HISTORY_PATH, (request): PriceHistory => {
    const symbol = listedSymbol(request);
    const period = historyQuerySchema.parse(request.query).period;
    const time = clockTime(request);

    return {
      symbol,
      ...chartPeriod(period, time),
      ...options.prices.history(symbol, period, time),
    };
  });

  scope.get(CANDLES_PATH, (request): CandleHistory => {
    const symbol = listedSymbol(request);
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
    const symbol = listedSymbol(request);

    return {
      symbol,
      fiftyTwoWeekRange: options.prices.fiftyTwoWeekRange(symbol, clockTime(request)),
    };
  });

  done();
};
