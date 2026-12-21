import { z } from "zod";
import { timeSchema } from "./market.ts";
import { priceSchema, quoteSchema, symbolSchema } from "./quotes.ts";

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
