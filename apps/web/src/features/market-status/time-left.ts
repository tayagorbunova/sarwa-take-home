import type { MarketStatus } from "@sarwa-take-home/contracts";
import { m } from "@/paraglide/messages.js";
import { COUNTDOWN, DURATION } from "@/shared/intl-locale.ts";

const SECOND_MS = 1000;

const MINUTE_MS = 60_000;

const SECONDS_PER_MINUTE = 60;

const MINUTES_PER_HOUR = 60;

const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

function timeLeft(from: number, to: number) {
  const minutes = Math.ceil((to - from) / MINUTE_MS);
  const days = Math.floor(minutes / MINUTES_PER_DAY);
  const hours = Math.floor((minutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);

  return DURATION.format({ days, hours, minutes: days > 0 ? 0 : minutes % MINUTES_PER_HOUR });
}

export function countdownText(from: number, to: number) {
  const seconds = Math.max(0, Math.ceil((to - from) / SECOND_MS));
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);

  return COUNTDOWN.format({
    hours: Math.floor(minutes / MINUTES_PER_HOUR),
    minutes: minutes % MINUTES_PER_HOUR,
    seconds: seconds % SECONDS_PER_MINUTE,
  });
}

export function timeLeftText(status: MarketStatus, now: number) {
  const duration = timeLeft(now, status.changesAt);

  if (status.state === "closed") {
    return m.market_opens_in({ duration });
  }

  return status.isEarlyClose
    ? m.market_ends_early_in({ duration })
    : m.market_ends_in({ duration });
}
