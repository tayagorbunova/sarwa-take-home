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
import { CANDLE_LENGTHS } from "../prices/periods.ts";
import type { PriceSource } from "../prices/price-source.ts";
import { demoTime } from "./demo.ts";

export class UnlistedStockError extends Error {}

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
    const time = demoTime(request);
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

    return { symbol, period, points: options.prices.history(symbol, period, demoTime(request)) };
  });

  scope.get(CANDLES_PATH, (request): CandleHistory => {
    const symbol = listedSymbol(request);
    const period = historyQuerySchema.parse(request.query).period;

    return {
      symbol,
      period,
      length: CANDLE_LENGTHS[period],
      candles: options.prices.candles(symbol, period, demoTime(request)),
    };
  });

  scope.get(STATISTICS_PATH, (request): Statistics => {
    const symbol = listedSymbol(request);

    return {
      symbol,
      fiftyTwoWeekRange: options.prices.fiftyTwoWeekRange(symbol, demoTime(request)),
    };
  });

  done();
};
