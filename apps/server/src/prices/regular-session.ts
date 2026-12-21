import type { TradingDay } from "../market/calendar.ts";
import {
  dailyVolume,
  openingAuctionTime,
  regularPrices,
  type RegularPrices,
  type StockModel,
} from "./price-path.ts";
import { regularVolumeShare } from "./trading-activity.ts";

export type RegularSummary = RegularPrices & {
  volume: number;
};

function regularVolume(model: StockModel, day: TradingDay, time: number) {
  const elapsed = (time - day.regularOpen) / (day.regularClose - day.regularOpen);

  return Math.round(dailyVolume(model, day.index) * regularVolumeShare(elapsed));
}

function summarize(model: StockModel, day: TradingDay, time: number): RegularSummary {
  return { ...regularPrices(model, day, time), volume: regularVolume(model, day, time) };
}

export function hasOpened(model: StockModel, day: TradingDay, time: number) {
  return day.index >= model.firstDay && openingAuctionTime(model, day) <= time;
}

export function createRegularSessions() {
  const finished = new Map<string, RegularSummary>();

  function finishedSummary(model: StockModel, day: TradingDay) {
    const key = `${model.stock.symbol}:${day.index}`;
    const summary = finished.get(key) ?? summarize(model, day, day.regularClose);
    finished.set(key, summary);

    return summary;
  }

  function summaryAt(model: StockModel, day: TradingDay, time: number) {
    if (!hasOpened(model, day, time)) {
      return undefined;
    }

    return time >= day.regularClose ? finishedSummary(model, day) : summarize(model, day, time);
  }

  return { summaryAt };
}

export type RegularSessions = ReturnType<typeof createRegularSessions>;
