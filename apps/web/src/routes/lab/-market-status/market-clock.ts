import {
  DAY,
  EVENING_HOURS_BEFORE_MIDNIGHT,
  HOUR,
  LAB_CLOCKS,
  NEW_YORK_WINTER_OFFSET,
  REGULAR_OPEN_HOUR,
  type Session,
  SESSION_HOURS,
} from "@/routes/lab/-mock/mock-history.ts";

export type MarketMoment =
  | { state: Session; until: number; early: boolean }
  | { state: "closed"; until: number; holiday: string | null };

export type MarketStatus =
  { kind: "loading" } | { kind: "unavailable" } | { kind: "known"; moment: MarketMoment };

type SessionSpan = {
  session: Session;
  start: number;
  end: number;
  early: boolean;
};

const EARLY_CLOSE_HOUR = 17;

const EARLY_AFTER_HOURS_END_HOUR = 21;

const EARLY_CLOSE_HOURS: Partial<Record<Session, { start: number; end: number }>> = {
  regular: { start: REGULAR_OPEN_HOUR, end: EARLY_CLOSE_HOUR },
  "after-hours": { start: EARLY_CLOSE_HOUR, end: EARLY_AFTER_HOURS_END_HOUR },
};

const HOLIDAYS: ReadonlyMap<number, string> = new Map([[Date.UTC(2026, 11, 25), "Christmas Day"]]);

const EARLY_CLOSES: ReadonlySet<number> = new Set([Date.UTC(2026, 11, 24)]);

export function newYorkClock(day: number, hour: number, minute = 0, second = 0) {
  return Date.UTC(2026, 11, day, hour, minute, second) + NEW_YORK_WINTER_OFFSET;
}

export const MOMENTS = [
  "overnight",
  "pre-market",
  "regular hours",
  "after hours",
  "weekend",
  "Sunday evening",
  "Christmas Eve morning",
  "Christmas Eve afternoon",
  "Christmas Eve evening",
  "Christmas Day",
] as const;

export type MomentName = (typeof MOMENTS)[number];

export const STOCK_PAGE_MOMENTS = [
  "overnight",
  "pre-market",
  "regular hours",
  "after hours",
  "weekend",
  "Sunday evening",
] as const satisfies readonly MomentName[];

export const MOMENT_CLOCKS: Record<MomentName, number> = {
  overnight: LAB_CLOCKS.overnight,
  "pre-market": LAB_CLOCKS.preMarket,
  "regular hours": LAB_CLOCKS.regular,
  "after hours": LAB_CLOCKS.afterHours,
  weekend: LAB_CLOCKS.weekend,
  "Sunday evening": newYorkClock(20, 19, 55),
  "Christmas Eve morning": newYorkClock(24, 11),
  "Christmas Eve afternoon": newYorkClock(24, 15),
  "Christmas Eve evening": newYorkClock(24, 18),
  "Christmas Day": newYorkClock(25, 11),
};

function isTradingDay(day: number) {
  const weekday = new Date(day).getUTCDay();

  return weekday !== 0 && weekday !== 6 && !HOLIDAYS.has(day);
}

function opening(day: number) {
  return day - EVENING_HOURS_BEFORE_MIDNIGHT * HOUR + NEW_YORK_WINTER_OFFSET;
}

function tradingDayOf(clock: number) {
  const evening = clock - NEW_YORK_WINTER_OFFSET + EVENING_HOURS_BEFORE_MIDNIGHT * HOUR;

  return Math.floor(evening / DAY) * DAY;
}

function sessionsOf(day: number): SessionSpan[] {
  const start = opening(day);
  const closesEarly = EARLY_CLOSES.has(day);

  return SESSION_HOURS.map((hours) => {
    const early = closesEarly ? EARLY_CLOSE_HOURS[hours.session] : undefined;
    const span = early ?? hours;

    return {
      session: hours.session,
      start: start + span.start * HOUR,
      end: start + span.end * HOUR,
      early: early !== undefined,
    };
  });
}

function nextTradingDay(day: number) {
  let next = day + DAY;

  while (!isTradingDay(next)) {
    next += DAY;
  }

  return next;
}

function holidayBetween(from: number, to: number) {
  for (let day = from; day < to; day += DAY) {
    const holiday = HOLIDAYS.get(day);

    if (holiday) {
      return holiday;
    }
  }

  return null;
}

export function marketMoment(now: number): MarketMoment {
  const day = tradingDayOf(now);

  if (isTradingDay(day)) {
    const current = sessionsOf(day).find((span) => span.start <= now && now < span.end);

    if (current) {
      return { state: current.session, until: current.end, early: current.early };
    }
  }

  const next = nextTradingDay(day);

  return { state: "closed", until: opening(next), holiday: holidayBetween(day, next) };
}
