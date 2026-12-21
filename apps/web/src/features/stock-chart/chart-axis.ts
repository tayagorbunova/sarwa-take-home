import type { ChartPeriod, Period, TradingDay } from "@sarwa-take-home/contracts";
import { NEW_YORK, newYorkDate } from "@/market/clock-time.ts";
import type { ChartMark, PriceChartProps } from "@/ui/price-chart/price-chart.tsx";
import { INTL_LOCALE } from "@/shared/intl-locale.ts";

type TimeAxis = {
  domain: PriceChartProps["domain"];
  place: (time: number, index: number) => number;
  marks: readonly ChartMark[];
};

type Division = {
  key: (time: number) => string;
  label: (time: number) => string;
};

const MINUTE = 60_000;

const HOUR = 60 * MINUTE;

const DAY = 24 * HOUR;

const HALF_HOUR = 30 * MINUTE;

const DAY_MARKS_AFTER_START = [4, 10, 16, 22].map((hours) => hours * HOUR);

const HOUR_LABEL = new Intl.DateTimeFormat(INTL_LOCALE, { timeZone: NEW_YORK, hour: "numeric" });

const WEEKDAY = new Intl.DateTimeFormat(INTL_LOCALE, { timeZone: "UTC", weekday: "short" });

const MONTH_DAY = new Intl.DateTimeFormat(INTL_LOCALE, {
  timeZone: NEW_YORK,
  month: "short",
  day: "numeric",
});

const MONTH = new Intl.DateTimeFormat(INTL_LOCALE, { timeZone: NEW_YORK, month: "short" });

const YEAR = new Intl.DateTimeFormat(INTL_LOCALE, { timeZone: NEW_YORK, year: "numeric" });

function weekStart(time: number) {
  const date = new Date(`${newYorkDate(time)}T00:00Z`);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;

  return new Date(date.getTime() - daysSinceMonday * DAY).toISOString().slice(0, 10);
}

function month(time: number) {
  return newYorkDate(time).slice(0, 7);
}

function monthOrYear(time: number) {
  const name = MONTH.format(time);

  return newYorkDate(time).slice(5, 7) === "01" ? YEAR.format(time) : name;
}

const DIVISIONS: Readonly<Record<Exclude<Period, "1D" | "1W">, Division>> = {
  "1M": { key: weekStart, label: (time) => MONTH_DAY.format(time) },
  "3M": { key: month, label: (time) => MONTH.format(time) },
  "1Y": { key: month, label: monthOrYear },
  "5Y": { key: (time) => YEAR.format(time), label: (time) => YEAR.format(time) },
};

function dayAxis(day: TradingDay): TimeAxis {
  return {
    domain: [day.start, day.end],
    place: (time) => time,
    marks: DAY_MARKS_AFTER_START.map((offset) => day.start + offset)
      .filter((at) => at <= day.end)
      .map((at) => ({ at, label: HOUR_LABEL.format(at) })),
  };
}

function divisionMarks(division: Division, times: readonly number[], shift: number) {
  return times.flatMap((time, index) => {
    const previous = times[index - 1];

    if (previous === undefined || division.key(previous) === division.key(time)) {
      return [];
    }

    return [{ at: index + shift, label: division.label(time) }];
  });
}

function dayStartMarks(days: readonly TradingDay[], times: readonly number[], shift: number) {
  return days.flatMap((day) => {
    const index = times.findIndex((time) => time >= day.start);

    return index > 0
      ? [{ at: index + shift, label: WEEKDAY.format(new Date(`${day.date}T12:00Z`)) }]
      : [];
  });
}

function indexMarks(
  chart: Exclude<ChartPeriod, { period: "1D" }>,
  times: readonly number[],
  shift: number,
) {
  return chart.period === "1W"
    ? dayStartMarks(chart.days, times, shift)
    : divisionMarks(DIVISIONS[chart.period], times, shift);
}

export function lineAxis(chart: ChartPeriod, times: readonly number[]): TimeAxis {
  if (chart.period === "1D") {
    return dayAxis(chart.day);
  }

  return {
    domain: [0, Math.max(1, times.length - 1)],
    place: (_: number, index: number) => index,
    marks: indexMarks(chart, times, 0),
  };
}

export function candleAxis(chart: ChartPeriod, times: readonly number[]) {
  if (chart.period === "1D") {
    return { ...dayAxis(chart.day), slot: HALF_HOUR };
  }

  return {
    domain: [0, Math.max(1, times.length)] as const,
    place: (_: number, index: number) => index,
    marks: indexMarks(chart, times, 0.5),
    slot: 1,
  };
}
