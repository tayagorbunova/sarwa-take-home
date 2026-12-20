import type { Session } from "@sarwa-take-home/contracts";
import { itemAt } from "./item-at.ts";
import type { SimulatedStock } from "./stocks.ts";

export const SESSION_VARIANCE_SHARES: Readonly<Record<Session, number>> = {
  overnight: 0.118,
  "pre-market": 0.199,
  regular: 0.613,
  "after-hours": 0.07,
};

const SESSION_SECONDS: Readonly<Record<Session, number>> = {
  overnight: 8 * 3600,
  "pre-market": 5.5 * 3600,
  regular: 6.5 * 3600,
  "after-hours": 4 * 3600,
};

const REGULAR_PACE = 18 / 35;

const SECONDS_PER_MINUTE = 60;

const OVERNIGHT_SHARES_PER_MINUTE = 144_600_000 / (8 * SECONDS_PER_MINUTE);

const PRE_MARKET_SHARES_PER_MINUTE = 1_100_000_000 / (5.5 * SECONDS_PER_MINUTE);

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

export function varianceRates(stock: SimulatedStock): Record<Session, number> {
  const daily = stock.dailyVolatility ** 2;

  return {
    overnight: (daily * SESSION_VARIANCE_SHARES.overnight) / SESSION_SECONDS.overnight,
    "pre-market": (daily * SESSION_VARIANCE_SHARES["pre-market"]) / SESSION_SECONDS["pre-market"],
    regular: (daily * SESSION_VARIANCE_SHARES.regular) / SESSION_SECONDS.regular,
    "after-hours":
      (daily * SESSION_VARIANCE_SHARES["after-hours"]) / SESSION_SECONDS["after-hours"],
  };
}
