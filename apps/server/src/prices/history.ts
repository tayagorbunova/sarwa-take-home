import type { HistoryPoint, Period } from "@sarwa-take-home/contracts";
import { latestTradingDay, type TradingDay } from "../market/calendar.ts";
import { closesInWindow, type PeriodWindow, periodWindow } from "./periods.ts";
import { lastTrade, type StockModel, type Trade } from "./price-path.ts";
import { priceText } from "./price-text.ts";

const MINUTE_MS = 60_000;

const HOUR_MS = 60 * MINUTE_MS;

const ONE_DAY_STEP = 5 * MINUTE_MS;

const ONE_WEEK_STEP = 30 * MINUTE_MS;

const TREND_STEP = 15 * MINUTE_MS;

const FIRST_HOURLY_MARK = 30 * MINUTE_MS;

function marksBetween(from: number, to: number, step: number) {
  const marks: number[] = [];

  for (let time = from; time <= to; time += step) {
    marks.push(time);
  }

  return marks;
}

function weeklyCloseMarks(window: PeriodWindow, now: number) {
  const currentWeek = latestTradingDay(now).week;
  const lastDayOfWeek = new Map<string, TradingDay>();

  for (const day of closesInWindow(window)) {
    if (day.week !== currentWeek) {
      lastDayOfWeek.set(day.week, day);
    }
  }

  return [...lastDayOfWeek.values()].map((day) => day.regularClose);
}

function windowMarks(window: PeriodWindow, marks: number[]) {
  return marks.filter((mark) => mark >= window.from);
}

function periodMarks(period: Period, now: number) {
  if (period === "1D") {
    const day = latestTradingDay(now);

    return marksBetween(day.start, day.end, ONE_DAY_STEP);
  }

  const window = periodWindow(period, now);

  switch (period) {
    case "1W":
      return windowMarks(
        window,
        window.days.flatMap((day) => marksBetween(day.start, day.end, ONE_WEEK_STEP)),
      );
    case "1M":
      return windowMarks(
        window,
        window.days.flatMap((day) =>
          marksBetween(day.regularOpen + FIRST_HOURLY_MARK, day.regularClose, HOUR_MS),
        ),
      );
    case "3M":
    case "1Y":
      return closesInWindow(window).map((day) => day.regularClose);
    case "5Y":
      return weeklyCloseMarks(window, now);
  }
}

function untilNow(marks: number[], now: number) {
  const end = Math.min(now, latestTradingDay(now).end);
  const kept: number[] = [];

  for (const mark of marks) {
    if (mark < end && mark !== kept.at(-1)) {
      kept.push(mark);
    }
  }

  kept.push(end);

  return kept;
}

function samplePoints(model: StockModel, marks: number[]) {
  const points: HistoryPoint[] = [];
  let previous: { time: number; trade: Trade | undefined } = { time: -Infinity, trade: undefined };

  for (const mark of marks) {
    const trade = lastTrade(model, mark, previous.time) ?? previous.trade;
    previous = { time: mark, trade };

    if (trade) {
      points.push({ time: mark, price: priceText(trade.cents), session: trade.session });
    }
  }

  return points;
}

export function historyPoints(model: StockModel, period: Period, now: number) {
  return samplePoints(model, untilNow(periodMarks(period, now), now));
}

export function trendPoints(model: StockModel, now: number) {
  const day = latestTradingDay(now);

  return samplePoints(model, untilNow(marksBetween(day.start, day.end, TREND_STEP), now));
}
