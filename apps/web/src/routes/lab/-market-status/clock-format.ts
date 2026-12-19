import type { Session } from "@/routes/lab/-mock/mock-history.ts";
import type { MarketMoment } from "./market-clock.ts";

export const ZONE_NAMES = ["this browser", "Dubai", "London", "New York", "Tokyo"] as const;

export type ZoneName = (typeof ZONE_NAMES)[number];

export type Zone = string | undefined;

export const ZONES: Record<ZoneName, Zone> = {
  "this browser": undefined,
  Dubai: "Asia/Dubai",
  London: "Europe/London",
  "New York": "America/New_York",
  Tokyo: "Asia/Tokyo",
};

export const ZONE_LABELS = ["your time", "GMT offset"] as const;

export type ZoneLabel = (typeof ZONE_LABELS)[number];

export const NEW_YORK = "America/New_York";

const SESSION_NAMES: Record<Session, string> = {
  overnight: "Overnight",
  "pre-market": "Pre-market",
  regular: "Market open",
  "after-hours": "After hours",
};

const MINUTE = 60_000;

const MINUTES_PER_HOUR = 60;

const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

const WALL_CLOCK: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "numeric",
  minute: "2-digit",
};

const DURATION = new Intl.DurationFormat("en-US", { style: "short" });

function format(zone: Zone, time: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: zone }).format(time);
}

export function sharesNewYorkClock(zone: Zone, time: number) {
  return format(zone, time, WALL_CLOCK) === format(NEW_YORK, time, WALL_CLOCK);
}

export function clockTime(zone: Zone, time: number) {
  return format(zone, time, { hour: "numeric", minute: "2-digit" });
}

export function zoneName(zone: Zone, time: number, label: ZoneLabel) {
  if (label === "your time") {
    return "Your time";
  }

  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" });

  return parts.formatToParts(time).find((part) => part.type === "timeZoneName")?.value ?? "";
}

function timeLeft(from: number, to: number) {
  const minutes = Math.ceil((to - from) / MINUTE);
  const days = Math.floor(minutes / MINUTES_PER_DAY);
  const hours = Math.floor((minutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);
  const shownMinutes = days > 0 ? 0 : minutes % MINUTES_PER_HOUR;

  return DURATION.format({ days, hours, minutes: shownMinutes });
}

export function stateText(moment: MarketMoment) {
  if (moment.state !== "closed") {
    return SESSION_NAMES[moment.state];
  }

  return moment.holiday ? `Closed for ${moment.holiday}` : "Market closed";
}

export function timeLeftText(moment: MarketMoment, now: number) {
  const left = timeLeft(now, moment.until);

  if (moment.state === "closed") {
    return `Opens in ${left}`;
  }

  return moment.early ? `Ends early in ${left}` : `Ends in ${left}`;
}
