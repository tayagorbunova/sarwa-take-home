import { useSyncExternalStore } from "react";
import { marketMoment } from "@/routes/lab/-market-status/market-clock.ts";
import { LAB_CLOCKS } from "@/routes/lab/-mock/mock-history.ts";

export const MARKET_HOURS = [
  "Follow New York time",
  "Overnight",
  "Pre-market",
  "Regular",
  "After hours",
  "Closed",
] as const;

export type MarketHours = (typeof MARKET_HOURS)[number];

type FixedHours = Exclude<MarketHours, "Follow New York time">;

export type Demo = {
  hours: MarketHours;
  clockStart: number;
  dropsConnection: boolean;
  slowsNetwork: boolean;
  hintDismissed: boolean;
};

const HOURS_CLOCKS: Record<FixedHours, number> = {
  Overnight: LAB_CLOCKS.overnight,
  "Pre-market": LAB_CLOCKS.preMarket,
  Regular: LAB_CLOCKS.regular,
  "After hours": LAB_CLOCKS.afterHours,
  Closed: LAB_CLOCKS.weekend,
};

const STATE_HOURS = {
  overnight: "Overnight",
  "pre-market": "Pre-market",
  regular: "Regular",
  "after-hours": "After hours",
  closed: "Closed",
} as const satisfies Record<string, FixedHours>;

function clockStartOf(hours: MarketHours) {
  return hours === "Follow New York time" ? Date.now() : HOURS_CLOCKS[hours];
}

function freshDemo(): Demo {
  return {
    hours: "Follow New York time",
    clockStart: clockStartOf("Follow New York time"),
    dropsConnection: false,
    slowsNetwork: false,
    hintDismissed: false,
  };
}

let demo = freshDemo();

const listeners = new Set<() => void>();

function update(change: Partial<Demo>) {
  demo = { ...demo, ...change };
  listeners.forEach((listener) => listener());
}

export function resetDemo() {
  demo = freshDemo();
  listeners.forEach((listener) => listener());
}

export function chooseHours(hours: MarketHours) {
  update({ hours, clockStart: clockStartOf(hours) });
}

export function setDropsConnection(dropsConnection: boolean) {
  update({ dropsConnection });
}

export function setSlowsNetwork(slowsNetwork: boolean) {
  update({ slowsNetwork });
}

export function dismissHint() {
  update({ hintDismissed: true });
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

export function useDemo() {
  return useSyncExternalStore(
    subscribe,
    () => demo,
    () => demo,
  );
}

export function newYorkHoursNow(): FixedHours {
  return STATE_HOURS[marketMoment(Date.now()).state];
}

export function shownHours(hours: MarketHours): FixedHours {
  return hours === "Follow New York time" ? newYorkHoursNow() : hours;
}

export function stockClock(hours: MarketHours) {
  return HOURS_CLOCKS[shownHours(hours)];
}
