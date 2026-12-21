import { readFileSync } from "node:fs";
import { symbolSchema } from "@sarwa-take-home/contracts";
import { parse } from "csv-parse/sync";
import { z } from "zod";

export type SimulatedStock = {
  symbol: string;
  name: string;
  firstSession: { date: string; open: number; close: number };
  realClose: number;
  dailyVolatility: number;
  averageVolume: number;
  volumeSpread: number;
  preMarketActivity: number;
  afterHoursActivity: number;
};

export const REAL_CLOSE_DATE = "2026-12-18";

const STOCKS_FILE = new URL("stocks.csv", import.meta.url);

const priceSchema = z.coerce.number().positive();

const shareSchema = z.coerce.number().min(0).max(1);

const rowSchema = z
  .object({
    symbol: symbolSchema,
    name: z.string().min(1),
    firstDate: z.iso.date(),
    firstOpen: priceSchema,
    firstClose: priceSchema,
    realClose: priceSchema,
    dailyVolatility: z.coerce.number().positive(),
    averageVolume: z.coerce.number().int().positive(),
    volumeSpread: z.coerce.number().positive(),
    preMarketActivity: shareSchema,
    afterHoursActivity: shareSchema,
  })
  .transform(({ firstDate, firstOpen, firstClose, ...stock }): SimulatedStock => ({
    ...stock,
    firstSession: { date: firstDate, open: firstOpen, close: firstClose },
  }));

export const STOCKS: readonly SimulatedStock[] = rowSchema
  .array()
  .parse(parse(readFileSync(STOCKS_FILE), { columns: true }));
