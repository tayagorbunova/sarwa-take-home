import {
  DAY,
  type History,
  type HistoryPoint,
  type Period,
} from "@/routes/lab/-mock/mock-history.ts";
import type { Range } from "./chart-scale.ts";

export type Mark = {
  at: number;
  label: string;
};

export type TimeAxis = {
  domain: Range;
  position: (index: number) => number;
  nearest: (value: number) => number;
  marks: readonly Mark[];
};

const MINUTE = 60_000;

const NEW_YORK = "America/New_York";

const EVENING_TO_MIDNIGHT = 4 * 60 * MINUTE;

const CLOCK_MARKS = [4, 10, 16, 22].map((hours) => hours * 60 * MINUTE);

const HOUR_LABEL = new Intl.DateTimeFormat("en-US", { timeZone: NEW_YORK, hour: "numeric" });

const WEEKDAY = new Intl.DateTimeFormat("en-US", { timeZone: NEW_YORK, weekday: "short" });

const MONTH = new Intl.DateTimeFormat("en-US", { timeZone: NEW_YORK, month: "short" });

const MONTH_DAY = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  month: "short",
  day: "numeric",
});

const YEAR = new Intl.DateTimeFormat("en-US", { timeZone: NEW_YORK, year: "numeric" });

const DATE_KEY = new Intl.DateTimeFormat("en-CA", { timeZone: NEW_YORK });

type Division = {
  key: (point: HistoryPoint) => string;
  label: (point: HistoryPoint) => string;
};

function tradingDate(point: HistoryPoint) {
  return point.time + EVENING_TO_MIDNIGHT;
}

function weekStart(point: HistoryPoint) {
  const date = new Date(DATE_KEY.format(tradingDate(point)));
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;

  return new Date(date.getTime() - daysSinceMonday * DAY).toISOString().slice(0, 10);
}

const DIVISIONS: Record<Exclude<Period, "1D">, Division> = {
  "1W": {
    key: (point) => DATE_KEY.format(tradingDate(point)),
    label: (point) => WEEKDAY.format(tradingDate(point)),
  },
  "1M": { key: weekStart, label: (point) => MONTH_DAY.format(point.time) },
  "3M": {
    key: (point) => DATE_KEY.format(point.time).slice(0, 7),
    label: (point) => MONTH.format(point.time),
  },
  "1Y": {
    key: (point) => DATE_KEY.format(point.time).slice(0, 7),
    label: (point) =>
      MONTH.format(point.time) === "Jan" ? YEAR.format(point.time) : MONTH.format(point.time),
  },
  "5Y": { key: (point) => YEAR.format(point.time), label: (point) => YEAR.format(point.time) },
};

export type AxisSpacing = "points" | "slots";

function dayAxis(points: readonly HistoryPoint[], spacing: AxisSpacing): TimeAxis {
  const opening = points[0]?.time ?? 0;
  const step = (points[1]?.time ?? opening + 1) - opening;
  const offset = spacing === "slots" ? step / 2 : 0;
  const snap = spacing === "slots" ? Math.floor : Math.round;

  return {
    domain: [opening, opening + DAY],
    position: (index) => (points[index]?.time ?? opening) + offset,
    nearest: (value) => Math.min(points.length - 1, Math.max(0, snap((value - opening) / step))),
    marks: CLOCK_MARKS.map((offset) => ({
      at: opening + offset,
      label: HOUR_LABEL.format(opening + offset),
    })),
  };
}

function indexAxis(
  points: readonly HistoryPoint[],
  division: Division,
  spacing: AxisSpacing,
): TimeAxis {
  const starts = points.flatMap((point, index) => {
    const previous = points[index - 1];

    return previous === undefined || division.key(previous) !== division.key(point)
      ? [{ at: index, label: division.label(point) }]
      : [];
  });
  const last = points.length - 1;
  const padding = spacing === "slots" ? 0.5 : 0;

  return {
    domain: [-padding, last + padding],
    position: (index) => index,
    nearest: (value) => Math.min(last, Math.max(0, Math.round(value))),
    marks: starts.filter((start) => start.at > 0),
  };
}

export function timeAxis(
  history: Pick<History, "period" | "points">,
  spacing: AxisSpacing = "points",
): TimeAxis {
  if (history.period === "1D") {
    return dayAxis(history.points, spacing);
  }

  return indexAxis(history.points, DIVISIONS[history.period], spacing);
}
