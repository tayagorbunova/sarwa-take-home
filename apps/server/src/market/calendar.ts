import type { MarketState, MarketStatus, Session } from "@sarwa-take-home/contracts";
import { CALENDAR_END, CALENDAR_START, EARLY_CLOSES, HOLIDAYS } from "./holidays.ts";

const NEW_YORK = "America/New_York";

const OVERNIGHT_OPEN = Temporal.PlainTime.from("20:00");

const PRE_MARKET_OPEN = Temporal.PlainTime.from("04:00");

const REGULAR_OPEN = Temporal.PlainTime.from("09:30");

const REGULAR_CLOSE = Temporal.PlainTime.from("16:00");

const EARLY_REGULAR_CLOSE = Temporal.PlainTime.from("13:00");

const AFTER_HOURS_CLOSE = Temporal.PlainTime.from("20:00");

const EARLY_AFTER_HOURS_CLOSE = Temporal.PlainTime.from("17:00");

const SATURDAY = 6;

const FIRST_DATE = Temporal.PlainDate.from(CALENDAR_START);

const LAST_DATE = Temporal.PlainDate.from(CALENDAR_END);

export type TradingDay = {
  index: number;
  date: string;
  week: string;
  month: string;
  start: number;
  preMarketOpen: number;
  regularOpen: number;
  regularClose: number;
  end: number;
  isEarlyClose: boolean;
};

function isTradingDate(date: Temporal.PlainDate) {
  return date.dayOfWeek < SATURDAY && !HOLIDAYS.has(date.toString());
}

function listTradingDates() {
  const dates: Temporal.PlainDate[] = [];

  for (let date = FIRST_DATE; Temporal.PlainDate.compare(date, LAST_DATE) <= 0;) {
    if (isTradingDate(date)) {
      dates.push(date);
    }

    date = date.add({ days: 1 });
  }

  return dates;
}

function newYorkTime(date: Temporal.PlainDate, time: Temporal.PlainTime) {
  return date.toZonedDateTime({ timeZone: NEW_YORK, plainTime: time }).epochMilliseconds;
}

function buildTradingDay(date: Temporal.PlainDate, index: number): TradingDay {
  const isEarlyClose = EARLY_CLOSES.has(date.toString());

  return {
    index,
    date: date.toString(),
    week: `${date.yearOfWeek}-W${date.weekOfYear}`,
    month: date.toPlainYearMonth().toString(),
    start: newYorkTime(date.subtract({ days: 1 }), OVERNIGHT_OPEN),
    preMarketOpen: newYorkTime(date, PRE_MARKET_OPEN),
    regularOpen: newYorkTime(date, REGULAR_OPEN),
    regularClose: newYorkTime(date, isEarlyClose ? EARLY_REGULAR_CLOSE : REGULAR_CLOSE),
    end: newYorkTime(date, isEarlyClose ? EARLY_AFTER_HOURS_CLOSE : AFTER_HOURS_CLOSE),
    isEarlyClose,
  };
}

const TRADING_DAYS: readonly TradingDay[] = listTradingDates().map(buildTradingDay);

const DAY_BY_DATE = new Map(TRADING_DAYS.map((day) => [day.date, day]));

export const TRADING_DAY_COUNT = TRADING_DAYS.length;

export function tradingDayOn(date: string) {
  return DAY_BY_DATE.get(date);
}

export function tradingDayAtIndex(index: number) {
  const day = TRADING_DAYS[index];

  if (!day) {
    throw new RangeError(`The market calendar runs from ${CALENDAR_START} to ${CALENDAR_END}`);
  }

  return day;
}

export function newYorkDate(time: number) {
  return Temporal.Instant.fromEpochMilliseconds(time).toZonedDateTimeISO(NEW_YORK).toPlainDate();
}

function firstDayEndingAfter(time: number) {
  let low = 0;
  let high = TRADING_DAYS.length;

  while (low < high) {
    const middle = (low + high) >>> 1;

    if (tradingDayAtIndex(middle).end <= time) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
}

export function tradingDayAt(time: number): TradingDay | undefined {
  const day = TRADING_DAYS[firstDayEndingAfter(time)];

  return day && day.start <= time ? day : undefined;
}

export function latestTradingDay(time: number) {
  return tradingDayAt(time) ?? tradingDayAtIndex(firstDayEndingAfter(time) - 1);
}

export function tradingDayUpTo(date: Temporal.PlainDate) {
  const next = TRADING_DAYS.findIndex((day) => day.date > date.toString());

  return tradingDayAtIndex((next === -1 ? TRADING_DAYS.length : next) - 1);
}

export function nextTradingDay(time: number) {
  return tradingDayAtIndex(firstDayEndingAfter(time));
}

export function tradingDaysBetween(from: number, to: number) {
  const days: TradingDay[] = [];

  for (let index = firstDayEndingAfter(from); index < TRADING_DAYS.length; index += 1) {
    const day = tradingDayAtIndex(index);

    if (day.start >= to) {
      break;
    }

    days.push(day);
  }

  return days;
}

export function sessionIn(day: TradingDay, time: number): Session {
  if (time < day.preMarketOpen) {
    return "overnight";
  }

  if (time < day.regularOpen) {
    return "pre-market";
  }

  if (time < day.regularClose) {
    return "regular";
  }

  return "after-hours";
}

function sessionEnd(day: TradingDay, session: Session) {
  switch (session) {
    case "overnight":
      return day.preMarketOpen;
    case "pre-market":
      return day.regularOpen;
    case "regular":
      return day.regularClose;
    case "after-hours":
      return day.end;
  }
}

export function marketStatus(time: number): MarketStatus {
  const day = tradingDayAt(time);

  if (day) {
    const session = sessionIn(day, time);

    return {
      state: session,
      time,
      changesAt: sessionEnd(day, session),
      isEarlyClose: day.isEarlyClose && (session === "regular" || session === "after-hours"),
      holiday: null,
    };
  }

  return {
    state: "closed",
    time,
    changesAt: nextTradingDay(time).start,
    isEarlyClose: false,
    holiday: HOLIDAYS.get(newYorkDate(time).toString()) ?? null,
  };
}

function stateStarts(day: TradingDay) {
  const starts: { state: MarketState; time: number }[] = [
    { state: "overnight", time: day.start },
    { state: "pre-market", time: day.preMarketOpen },
    { state: "regular", time: day.regularOpen },
    { state: "after-hours", time: day.regularClose },
  ];

  if (tradingDayAtIndex(day.index + 1).start > day.end) {
    starts.push({ state: "closed", time: day.end });
  }

  return starts;
}

export function latestStateStart(state: MarketState, time: number) {
  for (let index = latestTradingDay(time).index; index >= 0; index -= 1) {
    const start = stateStarts(tradingDayAtIndex(index)).findLast(
      (candidate) => candidate.state === state && candidate.time <= time,
    );

    if (start) {
      return start.time;
    }
  }

  throw new RangeError(`The market calendar has no ${state} before ${time}`);
}
