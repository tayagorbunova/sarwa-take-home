import type { Holiday, MarketStatus, Session } from "@sarwa-take-home/contracts";
import { m } from "@/paraglide/messages.js";

const MINUTE_MS = 60_000;

const MINUTES_PER_HOUR = 60;

const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

const DURATION = new Intl.DurationFormat("en-US", { style: "short" });

const SESSION_NAMES: Record<Session, () => string> = {
  overnight: m.market_session_overnight,
  "pre-market": m.market_session_pre_market,
  regular: m.market_session_regular,
  "after-hours": m.market_session_after_hours,
};

const HOLIDAY_NAMES: Record<Holiday, () => string> = {
  "new-years-day": m.holiday_new_years_day,
  "martin-luther-king-jr-day": m.holiday_martin_luther_king_jr_day,
  "washingtons-birthday": m.holiday_washingtons_birthday,
  "good-friday": m.holiday_good_friday,
  "memorial-day": m.holiday_memorial_day,
  juneteenth: m.holiday_juneteenth,
  "independence-day": m.holiday_independence_day,
  "labor-day": m.holiday_labor_day,
  "thanksgiving-day": m.holiday_thanksgiving_day,
  "christmas-day": m.holiday_christmas_day,
  "national-day-of-mourning": m.holiday_national_day_of_mourning,
};

function timeLeft(from: number, to: number) {
  const minutes = Math.ceil((to - from) / MINUTE_MS);
  const days = Math.floor(minutes / MINUTES_PER_DAY);
  const hours = Math.floor((minutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);

  return DURATION.format({ days, hours, minutes: days > 0 ? 0 : minutes % MINUTES_PER_HOUR });
}

export function stateText(status: MarketStatus) {
  if (status.state !== "closed") {
    return SESSION_NAMES[status.state]();
  }

  return status.holiday === null
    ? m.market_closed()
    : m.market_closed_for({ holiday: HOLIDAY_NAMES[status.holiday]() });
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
