import { z } from "zod";
import { sessionSchema, timeSchema } from "./market.ts";

export const symbolSchema = z.string().regex(/^[A-Z]{1,5}(\.[A-Z])?$/);

export const priceSchema = z.string().regex(/^(0|[1-9]\d*)\.\d{2,6}$/);

export const priceRangeSchema = z.object({
  low: priceSchema,
  high: priceSchema,
});

export type PriceRange = z.infer<typeof priceRangeSchema>;

export const regularSessionSchema = z.object({
  date: z.iso.date(),
  open: priceSchema,
  high: priceSchema,
  low: priceSchema,
  close: priceSchema.nullable(),
  previousClose: priceSchema,
  volume: z.int().nonnegative(),
});

export type RegularSession = z.infer<typeof regularSessionSchema>;

export const tradeSchema = z.object({
  symbol: symbolSchema,
  price: priceSchema,
  time: timeSchema,
  session: sessionSchema,
});

export type Trade = z.infer<typeof tradeSchema>;

export const quoteSchema = tradeSchema.extend({
  regularSession: regularSessionSchema,
});

export type Quote = z.infer<typeof quoteSchema>;

export const dayStatisticsSchema = z.object({
  symbol: symbolSchema,
  regularSession: regularSessionSchema,
});

export type DayStatistics = z.infer<typeof dayStatisticsSchema>;

export const statisticsSchema = z.object({
  symbol: symbolSchema,
  fiftyTwoWeekRange: priceRangeSchema,
});

export type Statistics = z.infer<typeof statisticsSchema>;
