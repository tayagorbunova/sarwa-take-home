import type {
  HistoryPoint,
  Period,
  Session,
  SessionClose,
} from "@/routes/lab/-mock/mock-history.ts";
import type { MockQuote } from "@/routes/lab/-mock/mock-market.ts";
import {
  changeDirection,
  type Direction,
  type PriceChange,
  sinceClose,
} from "@/routes/lab/-stock-list/format.ts";

const NEW_YORK = "America/New_York";

const PERIOD_LABELS: Record<Period, string> = {
  "1D": "Today",
  "1W": "Past week",
  "1M": "Past month",
  "3M": "Past 3 months",
  "1Y": "Past year",
  "5Y": "Past 5 years",
};

export type ChangeLine = {
  change: PriceChange;
  label?: string;
};

const PERIOD_NAMES: Record<Period, string> = {
  "1D": "1 day",
  "1W": "1 week",
  "1M": "1 month",
  "3M": "3 months",
  "1Y": "1 year",
  "5Y": "5 years",
};

const EXTENDED_SESSIONS: Partial<Record<Session, string>> = {
  overnight: "Overnight",
  "pre-market": "Pre-market",
  "after-hours": "After hours",
};

const NEW_YORK_ZONE = "\u00a0ET";

const FULL_DATE = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  month: "short",
  day: "numeric",
  year: "numeric",
});

const POINT_TIMES: Record<Period, Intl.DateTimeFormat> = {
  "1D": new Intl.DateTimeFormat("en-US", {
    timeZone: NEW_YORK,
    hour: "numeric",
    minute: "2-digit",
  }),
  "1W": new Intl.DateTimeFormat("en-US", {
    timeZone: NEW_YORK,
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }),
  "1M": new Intl.DateTimeFormat("en-US", {
    timeZone: NEW_YORK,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }),
  "3M": FULL_DATE,
  "1Y": FULL_DATE,
  "5Y": FULL_DATE,
};

const LONG_WEEKDAY = new Intl.DateTimeFormat("en-US", { timeZone: NEW_YORK, weekday: "long" });

const DATE_KEY = new Intl.DateTimeFormat("en-CA", { timeZone: NEW_YORK });

const SPOKEN_PERCENT = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const SPOKEN_DIRECTIONS: Record<Direction, string> = { gain: "up", loss: "down", flat: "" };

export function periodLabel(period: Period) {
  return PERIOD_LABELS[period];
}

export function periodName(period: Period) {
  return PERIOD_NAMES[period];
}

function hasClockTimes(period: Period) {
  return period === "1D" || period === "1W" || period === "1M";
}

export function isSameNewYorkDay(first: number, second: number) {
  return DATE_KEY.format(first) === DATE_KEY.format(second);
}

export function weekdayName(time: number) {
  return LONG_WEEKDAY.format(time);
}

function closeLabel(close: SessionClose, clock: number) {
  return isSameNewYorkDay(close.time, clock) ? "Today" : weekdayName(close.time);
}

export function dayLines(
  quote: Pick<MockQuote, "price" | "previousClose">,
  session: Session,
  lastClose: SessionClose,
  clock: number,
): ChangeLine[] {
  const extendedSession = EXTENDED_SESSIONS[session];

  if (extendedSession === undefined) {
    return [{ change: sinceClose(quote), label: "Today" }];
  }

  return [
    {
      change: { from: lastClose.previousClose, to: lastClose.price },
      label: closeLabel(lastClose, clock),
    },
    { change: { from: lastClose.price, to: quote.price }, label: extendedSession },
  ];
}

export function spokenChange(change: PriceChange) {
  const direction = changeDirection(change);

  if (direction === "flat") {
    return "unchanged";
  }

  const percent = Math.abs(change.to - change.from) / change.from;

  return `${SPOKEN_DIRECTIONS[direction]} ${SPOKEN_PERCENT.format(percent)}`;
}

export function pointTime(period: Period, point: HistoryPoint) {
  const time = POINT_TIMES[period].format(point.time);

  return hasClockTimes(period) ? `${time}${NEW_YORK_ZONE}` : time;
}

export function pointSession(period: Period, point: HistoryPoint) {
  return period === "1D" || period === "1W" ? EXTENDED_SESSIONS[point.session] : undefined;
}

export function pointLabel(period: Period, point: HistoryPoint) {
  const session = pointSession(period, point);
  const time = pointTime(period, point);

  return session ? `${session}, ${time}` : time;
}
