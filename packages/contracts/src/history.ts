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

export const tradingDaySchema = z.object({
  date: z.iso.date(),
  start: timeSchema,
  regularClose: timeSchema,
  end: timeSchema,
});

export type TradingDay = z.infer<typeof tradingDaySchema>;

export const chartPeriodSchema = z.discriminatedUnion("period", [
  z.object({ period: z.literal("1D"), day: tradingDaySchema }),
  z.object({ period: z.literal("1W"), days: z.array(tradingDaySchema) }),
  z.object({ period: periodSchema.exclude(["1D", "1W"]) }),
]);

export type ChartPeriod = z.infer<typeof chartPeriodSchema>;

export const priceHistorySchema = z
  .object({
    symbol: symbolSchema,
    startPrice: priceSchema,
    points: z.array(historyPointSchema),
    nextPointAt: timeSchema.nullable(),
  })
  .and(chartPeriodSchema);

export type PriceHistory = z.infer<typeof priceHistorySchema>;

export const REGULAR_HOURS_CANDLE_LENGTHS = ["P1D", "P1W", "P1M"] as const;

export type RegularHoursCandleLength = (typeof REGULAR_HOURS_CANDLE_LENGTHS)[number];

export const candleLengthSchema = z.enum(["PT30M", "PT2H", ...REGULAR_HOURS_CANDLE_LENGTHS]);

export type CandleLength = z.infer<typeof candleLengthSchema>;

export function coversRegularHoursOnly(length: CandleLength): length is RegularHoursCandleLength {
  return REGULAR_HOURS_CANDLE_LENGTHS.some((regular) => regular === length);
}

export const candleSchema = z.object({
  time: timeSchema,
  open: priceSchema,
  high: priceSchema,
  low: priceSchema,
  close: priceSchema,
});

export type Candle = z.infer<typeof candleSchema>;

export const candleHistorySchema = z
  .object({
    symbol: symbolSchema,
    length: candleLengthSchema,
    startPrice: priceSchema,
    candles: z.array(candleSchema),
    lastCandleEndsAt: timeSchema.nullable(),
    time: timeSchema,
  })
  .and(chartPeriodSchema);

export type CandleHistory = z.infer<typeof candleHistorySchema>;

export const trendSchema = z.object({
  startPrice: priceSchema,
  start: timeSchema,
  step: z.int().positive(),
  end: timeSchema,
  prices: z.array(priceSchema),
});

export type Trend = z.infer<typeof trendSchema>;

export const stockSchema = z.object({
  symbol: symbolSchema,
  name: z.string(),
  quote: quoteSchema,
  trend: trendSchema,
});

export type Stock = z.infer<typeof stockSchema>;

export function matchesSearch(stock: Pick<Stock, "symbol" | "name">, query: string) {
  const text = query.toLowerCase();

  return stock.name.toLowerCase().includes(text) || stock.symbol.toLowerCase().startsWith(text);
}

export const stockListSchema = z.object({
  time: timeSchema,
  stocks: z.array(stockSchema),
  total: z.number().int().nonnegative(),
  nextCursor: z.string().nullable(),
});

export type StockList = z.infer<typeof stockListSchema>;

const SYMBOL_SEPARATOR = ",";

export const stockListQuerySchema = z
  .object({
    symbols: z
      .string()
      .transform((symbols) => symbols.split(SYMBOL_SEPARATOR))
      .pipe(z.array(symbolSchema))
      .optional(),
    query: z.string().trim().default(""),
    cursor: z.string().regex(/^\d+$/).optional(),
  })
  .transform(({ symbols, query, cursor }) =>
    symbols === undefined
      ? { kind: "page" as const, query, cursor }
      : { kind: "symbols" as const, symbols },
  );

export function symbolsParam(symbols: readonly string[]) {
  return symbols.join(SYMBOL_SEPARATOR);
}

export const stockReplySchema = z.object({
  time: timeSchema,
  stock: stockSchema,
});

export type StockReply = z.infer<typeof stockReplySchema>;

export const stockParamsSchema = z.object({ symbol: symbolSchema });

export const historyQuerySchema = z.object({ period: periodSchema.default("1D") });
