import type { HistoryPoint, Period, Trend } from "@sarwa-take-home/contracts";
import {
  latestTradingDay,
  TRADING_DAY_COUNT,
  type TradingDay,
  tradingDayAtIndex,
} from "../market/calendar.ts";
import { periodWindow } from "./periods.ts";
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

function isLastOfItsWeek(day: TradingDay) {
  const next = day.index + 1 < TRADING_DAY_COUNT ? tradingDayAtIndex(day.index + 1) : undefined;

  return next?.week !== day.week;
}

function dayMarks(period: Period, day: TradingDay) {
  switch (period) {
    case "1D":
      return marksBetween(day.start, day.end, ONE_DAY_STEP);
    case "1W":
      return marksBetween(day.start, day.end, ONE_WEEK_STEP);
    case "1M":
      return marksBetween(day.regularOpen + FIRST_HOURLY_MARK, day.regularClose, HOUR_MS);
    case "3M":
    case "1Y":
      return [day.regularClose];
    case "5Y":
      return isLastOfItsWeek(day) ? [day.regularClose] : [];
  }
}

function periodMarks(period: Period, now: number) {
  if (period === "1D") {
    return dayMarks(period, latestTradingDay(now));
  }

  const window = periodWindow(period, now);

  return window.days.flatMap((day) => dayMarks(period, day)).filter((mark) => mark >= window.from);
}

function nextPointAt(period: Period, now: number) {
  const today = latestTradingDay(now);
  const lastIndex = period === "1D" ? today.index : TRADING_DAY_COUNT - 1;

  for (let index = today.index; index <= lastIndex; index += 1) {
    const mark = dayMarks(period, tradingDayAtIndex(index)).find((time) => time >= now);

    if (mark !== undefined) {
      return mark;
    }
  }

  return null;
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
  return {
    points: samplePoints(model, untilNow(periodMarks(period, now), now)),
    nextPointAt: nextPointAt(period, now),
  };
}

export function trendLine(model: StockModel, now: number): Trend {
  const day = latestTradingDay(now);
  const points = samplePoints(model, untilNow(marksBetween(day.start, day.end, TREND_STEP), now));

  return {
    start: points[0]?.time ?? day.start,
    step: TREND_STEP,
    end: points.at(-1)?.time ?? day.start,
    prices: points.map((point) => point.price),
  };
}
