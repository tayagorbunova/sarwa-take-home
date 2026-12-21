import type { MarketStatus } from "@sarwa-take-home/contracts";
import { m } from "@/paraglide/messages.js";
import { INTL_LOCALE } from "@/shared/intl-locale.ts";

const MINUTE_MS = 60_000;

const MINUTES_PER_HOUR = 60;

const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

const DURATION = new Intl.DurationFormat(INTL_LOCALE, { style: "short" });

function timeLeft(from: number, to: number) {
  const minutes = Math.ceil((to - from) / MINUTE_MS);
  const days = Math.floor(minutes / MINUTES_PER_DAY);
  const hours = Math.floor((minutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);

  return DURATION.format({ days, hours, minutes: days > 0 ? 0 : minutes % MINUTES_PER_HOUR });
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
