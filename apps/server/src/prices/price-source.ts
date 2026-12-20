import type {
  Candle,
  HistoryPoint,
  Period,
  PriceRange,
  Quote,
  Stock,
} from "@sarwa-take-home/contracts";

export type Listing = Pick<Stock, "symbol" | "name">;

export type PriceSource = {
  listings: readonly Listing[];
  quote(symbol: string, time: number): Quote;
  hasTraded(symbol: string, after: number, time: number): boolean;
  trend(symbol: string, time: number): HistoryPoint[];
  history(symbol: string, period: Period, time: number): HistoryPoint[];
  candles(symbol: string, period: Period, time: number): Candle[];
  fiftyTwoWeekRange(symbol: string, time: number): PriceRange;
};
