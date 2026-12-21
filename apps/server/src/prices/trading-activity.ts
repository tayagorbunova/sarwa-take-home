import type { Session } from "@sarwa-take-home/contracts";
import { itemAt } from "./item-at.ts";
import type { SimulatedStock } from "./stocks.ts";

export const SESSION_VARIANCE_SHARES: Readonly<Record<Session, number>> = {
  overnight: 0.118,
  "pre-market": 0.199,
  regular: 0.613,
  "after-hours": 0.07,
};

export const EARLY_CLOSE_VOLUME_SHARE = 0.44;

const REGULAR_PACE = 18 / 35;

const SECONDS_PER_MINUTE = 60;

const MINUTES_PER_HOUR = 60;

const OVERNIGHT_SHARES_PER_MINUTE = 144_600_000 / (8 * MINUTES_PER_HOUR);

const PRE_MARKET_SHARES_PER_MINUTE = 1_100_000_000 / (5.5 * MINUTES_PER_HOUR);

const OVERNIGHT_TRADING_RATIO = OVERNIGHT_SHARES_PER_MINUTE / PRE_MARKET_SHARES_PER_MINUTE;

const MOST_ACTIVITY = 0.999;

const VOLUME_PROFILE = [
  0, 0.188, 0.28, 0.356, 0.422, 0.48, 0.531, 0.579, 0.624, 0.672, 0.72, 0.771, 0.832, 1,
];

export function regularVolumeShare(elapsed: number) {
  const position = Math.min(1, Math.max(0, elapsed)) * (VOLUME_PROFILE.length - 1);
  const before = Math.min(Math.floor(position), VOLUME_PROFILE.length - 2);
  const start = itemAt(VOLUME_PROFILE, before);
  const end = itemAt(VOLUME_PROFILE, before + 1);

  return start + (end - start) * (position - before);
}

function tradesPerMinute(activity: number) {
  return -Math.log(1 - Math.min(activity, MOST_ACTIVITY));
}

function tradeChancePerSecond(perMinute: number) {
  return Math.min(REGULAR_PACE, 1 - Math.exp(-perMinute / SECONDS_PER_MINUTE));
}

export function sessionPaces(stock: SimulatedStock): Record<Session, number> {
  const preMarket = tradesPerMinute(stock.preMarketActivity);

  return {
    overnight: tradeChancePerSecond(preMarket * OVERNIGHT_TRADING_RATIO),
    "pre-market": tradeChancePerSecond(preMarket),
    regular: REGULAR_PACE,
    "after-hours": tradeChancePerSecond(tradesPerMinute(stock.afterHoursActivity)),
  };
}
