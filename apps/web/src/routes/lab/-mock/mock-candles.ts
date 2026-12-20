import {
  CLOSE_STEP,
  cents,
  DAILY_VOLATILITY,
  DAY,
  type DailyClose,
  type DayPath,
  dayOpening,
  type HistoryPoint,
  MINUTE,
  type Period,
  REGULAR_OPEN_STEP,
  SESSION_WEIGHTS,
  type Session,
  sessionAt,
  STEP_MINUTES,
  STEP_VOLATILITY,
  type StockHistory,
  stockHistory,
  TODAY,
  tradeStep,
} from "./mock-history.ts";
import { gaussian, seededRandom } from "./random.ts";
import type { MockQuote } from "./mock-market.ts";
import type { MockStock } from "./stocks.ts";

export const CANDLE_LENGTHS = [
  "5 min",
  "15 min",
  "30 min",
  "1 hr",
  "2 hr",
  "4 hr",
  "1 day",
  "1 week",
  "1 month",
] as const;

export type CandleLength = (typeof CANDLE_LENGTHS)[number];

export type LivePrice = Pick<MockQuote, "price" | "range">;

export type Candle = HistoryPoint & {
  open: number;
  high: number;
  low: number;
};

export type CandleHistory = {
  period: Period;
  length: CandleLength;
  points: readonly Candle[];
};

type Random = () => number;

const INTRADAY_MINUTES: Partial<Record<CandleLength, number>> = {
  "5 min": 5,
  "15 min": 15,
  "30 min": 30,
  "1 hr": 60,
  "2 hr": 120,
  "4 hr": 240,
};

const INTRADAY_DAYS: Record<Period, number> = {
  "1D": 1,
  "1W": 5,
  "1M": 21,
  "3M": 21,
  "1Y": 21,
  "5Y": 21,
};

const TRADING_DAYS: Record<Period, number> = {
  "1D": 1,
  "1W": 5,
  "1M": 21,
  "3M": 62,
  "1Y": 251,
  "5Y": 1260,
};

const INTRADAY_WICK = 0.5;

const DAILY_WICK = 0.3;

const OPENING_GAP = 0.004;

const NEW_YORK_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });

const REGULAR_OPEN_MS = REGULAR_OPEN_STEP * STEP_MINUTES * MINUTE;

function wicked(random: Random, prices: readonly number[], spread: number) {
  return {
    high: Math.max(...prices) + Math.abs(gaussian(random)) * spread,
    low: Math.min(...prices) - Math.abs(gaussian(random)) * spread,
  };
}

function candleOf(
  prices: readonly number[],
  time: number,
  session: Session,
  spread: number,
  random: Random,
  reached: readonly number[] = [],
): Candle {
  const open = prices[0] ?? 0;
  const close = prices.at(-1) ?? open;
  const extremes = wicked(random, [...prices, ...reached], spread);

  return {
    time,
    session,
    open: cents(open),
    price: cents(close),
    high: cents(extremes.high),
    low: cents(extremes.low),
  };
}

function dayPrices(path: DayPath, nowStep: number, livePrice: number) {
  return path.day === TODAY ? [...path.prices.slice(0, nowStep), livePrice] : path.prices;
}

function intradayCandles(
  stock: MockStock,
  paths: readonly DayPath[],
  minutes: number,
  nowStep: number,
  live: LivePrice,
) {
  const stepsPerCandle = minutes / STEP_MINUTES;

  return paths.flatMap((path) => {
    const random = seededRandom(`${stock.symbol}-${path.day}-${minutes}-candles`);
    const prices = dayPrices(path, nowStep, live.price);
    const candles: Candle[] = [];

    for (let start = 0; start < prices.length; start += stepsPerCandle) {
      const end = Math.min(start + stepsPerCandle, prices.length - 1);
      const isLive = path.day === TODAY && end === prices.length - 1;
      const minute = start * STEP_MINUTES;
      const session = sessionAt(minute);
      const spread =
        (prices[start] ?? stock.price) *
        STEP_VOLATILITY *
        Math.sqrt(stepsPerCandle) *
        SESSION_WEIGHTS[session] *
        INTRADAY_WICK;

      candles.push(
        candleOf(
          prices.slice(start, end + 1),
          dayOpening(path.day) + minute * MINUTE,
          session,
          spread,
          random,
          isLive ? [live.range.low, live.range.high] : [],
        ),
      );
    }

    return candles;
  });
}

function syntheticDay(random: Random, previous: number, { day, close }: DailyClose): Candle {
  const open = previous * Math.exp(gaussian(random) * OPENING_GAP);

  return candleOf(
    [open, close],
    dayOpening(day) + REGULAR_OPEN_MS,
    "regular",
    close * DAILY_VOLATILITY * DAILY_WICK,
    random,
  );
}

function sessionDay(
  random: Random,
  day: number,
  prices: readonly number[],
  reached: readonly number[] = [],
): Candle {
  const close = prices.at(-1) ?? 0;

  return candleOf(
    prices,
    dayOpening(day) + REGULAR_OPEN_MS,
    "regular",
    close * STEP_VOLATILITY * INTRADAY_WICK,
    random,
    reached,
  );
}

function todayCandle(history: StockHistory, random: Random, nowStep: number, live: LivePrice) {
  const today = history.paths.at(-1);

  if (!today || nowStep < REGULAR_OPEN_STEP) {
    return [];
  }

  if (nowStep > CLOSE_STEP) {
    return [sessionDay(random, TODAY, today.prices.slice(REGULAR_OPEN_STEP, CLOSE_STEP + 1))];
  }

  const regular = [...today.prices.slice(REGULAR_OPEN_STEP, nowStep), live.price];

  return [sessionDay(random, TODAY, regular, [live.range.low, live.range.high])];
}

function dailyCandles(stock: MockStock, nowStep: number, live: LivePrice) {
  const history = stockHistory(stock);
  const random = seededRandom(`${stock.symbol}-daily-candles`);
  const intraday = new Map(history.paths.map((path) => [path.day, path.prices]));
  const past = history.closes.map((close, index) => {
    const prices = intraday.get(close.day);
    const previous = history.closes[index - 1]?.close ?? close.close;

    return prices
      ? sessionDay(random, close.day, prices.slice(REGULAR_OPEN_STEP, CLOSE_STEP + 1))
      : syntheticDay(random, previous, close);
  });

  return [...past, ...todayCandle(history, random, nowStep, live)];
}

function weekKey(time: number) {
  const date = new Date(NEW_YORK_DATE.format(time));
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;

  return new Date(date.getTime() - daysSinceMonday * DAY).toISOString().slice(0, 10);
}

function monthKey(time: number) {
  return NEW_YORK_DATE.format(time).slice(0, 7);
}

function merged(group: readonly Candle[]): Candle {
  const first = group[0];
  const last = group.at(-1);

  if (!first || !last) {
    throw new Error("A candle group is never empty");
  }

  return {
    time: first.time,
    session: "regular",
    open: first.open,
    price: last.price,
    high: Math.max(...group.map((candle) => candle.high)),
    low: Math.min(...group.map((candle) => candle.low)),
  };
}

function grouped(candles: readonly Candle[], key: (time: number) => string) {
  const groups: Candle[][] = [];

  for (const candle of candles) {
    const current = groups.at(-1);
    const previous = current?.at(-1);

    if (current && previous && key(previous.time) === key(candle.time)) {
      current.push(candle);
    } else {
      groups.push([candle]);
    }
  }

  return groups.map(merged);
}

export function mockCandles(
  stock: MockStock,
  period: Period,
  length: CandleLength,
  live: LivePrice,
  clock: number,
): CandleHistory {
  const nowStep = tradeStep(clock);
  const minutes = INTRADAY_MINUTES[length];

  if (minutes !== undefined) {
    const paths = stockHistory(stock).paths.slice(-INTRADAY_DAYS[period]);

    return {
      period,
      length,
      points: intradayCandles(stock, paths, minutes, nowStep, live),
    };
  }

  const days = dailyCandles(stock, nowStep, live).slice(-TRADING_DAYS[period]);
  const points =
    length === "1 week"
      ? grouped(days, weekKey)
      : length === "1 month"
        ? grouped(days, monthKey)
        : days;

  return { period, length, points };
}
