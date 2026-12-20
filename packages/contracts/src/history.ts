import { z } from "zod";
import { sessionSchema, timeSchema } from "./market.ts";
import { priceSchema, quoteSchema, symbolSchema } from "./quotes.ts";

export const periodSchema = z.enum(["1D", "1W", "1M", "3M", "1Y", "5Y"]);

export type Period = z.infer<typeof periodSchema>;

export const historyPointSchema = z.object({
  time: timeSchema,
  price: priceSchema,
  session: sessionSchema,
});

export type HistoryPoint = z.infer<typeof historyPointSchema>;

export const priceHistorySchema = z.object({
  symbol: symbolSchema,
  period: periodSchema,
  points: z.array(historyPointSchema),
});

export type PriceHistory = z.infer<typeof priceHistorySchema>;

export const candleLengthSchema = z.enum(["PT30M", "PT2H", "P1D", "P1W", "P1M"]);

export type CandleLength = z.infer<typeof candleLengthSchema>;

export const candleSchema = z.object({
  time: timeSchema,
  open: priceSchema,
  high: priceSchema,
  low: priceSchema,
  close: priceSchema,
});

export type Candle = z.infer<typeof candleSchema>;

export const candleHistorySchema = z.object({
  symbol: symbolSchema,
  period: periodSchema,
  length: candleLengthSchema,
  candles: z.array(candleSchema),
});

export type CandleHistory = z.infer<typeof candleHistorySchema>;

export const stockSchema = z.object({
  symbol: symbolSchema,
  name: z.string(),
  quote: quoteSchema,
  trend: z.array(historyPointSchema),
});

export type Stock = z.infer<typeof stockSchema>;

export const stockListSchema = z.object({
  time: timeSchema,
  stocks: z.array(stockSchema),
});

export type StockList = z.infer<typeof stockListSchema>;

export const stockParamsSchema = z.object({ symbol: symbolSchema });

export const historyQuerySchema = z.object({ period: periodSchema.default("1D") });
