import type {
  CandleHistory,
  Period,
  PriceHistory,
  PriceRange,
  Quote,
  RegularSession,
  Stock,
  Trade,
  Trend,
} from "@sarwa-take-home/contracts";

export type Listing = Pick<Stock, "symbol" | "name">;

export type PriceSource = {
  listings: readonly Listing[];
  trade(symbol: string, time: number): Trade;
  regularSession(symbol: string, time: number): RegularSession;
  quote(symbol: string, time: number): Quote;
  hasTraded(symbol: string, after: number, time: number): boolean;
  trend(symbol: string, time: number): Trend;
  history(
    symbol: string,
    period: Period,
    time: number,
  ): Pick<PriceHistory, "startPrice" | "points" | "nextPointAt">;
  candles(
    symbol: string,
    period: Period,
    time: number,
  ): Pick<CandleHistory, "startPrice" | "candles" | "lastCandleEndsAt">;
  fiftyTwoWeekRange(symbol: string, time: number): PriceRange;
};
