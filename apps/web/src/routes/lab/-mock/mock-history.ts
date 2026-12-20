import { gaussian, seededRandom } from "./random.ts";
import type { MockStock } from "./stocks.ts";

export const PERIODS = ["1D", "1W", "1M", "3M", "1Y", "5Y"] as const;

export type Period = (typeof PERIODS)[number];

export type Session = "overnight" | "pre-market" | "regular" | "after-hours";

export type HistoryPoint = {
  time: number;
  price: number;
  session: Session;
};

export type History = {
  period: Period;
  points: readonly HistoryPoint[];
  liveRange: PriceRange;
};

export const MINUTE = 60_000;

export const HOUR = 60 * MINUTE;

export const DAY = 24 * HOUR;

export const NEW_YORK_WINTER_OFFSET = 5 * HOUR;

export const TODAY = Date.UTC(2026, 11, 18);

export const LAB_NOW = TODAY + 14 * HOUR + 5 * MINUTE + NEW_YORK_WINTER_OFFSET;

const OPENING = TODAY - 4 * HOUR + NEW_YORK_WINTER_OFFSET;

export const LAB_CLOCKS = {
  opening: OPENING,
  startOfDay: OPENING + 10 * MINUTE,
  overnight: OPENING + 5 * HOUR + 30 * MINUTE,
  preMarket: OPENING + 11 * HOUR + 30 * MINUTE,
  regular: LAB_NOW,
  afterHours: OPENING + 22 * HOUR + 30 * MINUTE,
  weekend: OPENING + 39 * HOUR,
};

export const EVENING_HOURS_BEFORE_MIDNIGHT = 4;

const PRE_MARKET_OPEN_HOUR = 8;

export const REGULAR_OPEN_HOUR = 13.5;

const CLOSE_HOUR = 20;

const HOURS_PER_DAY = 24;

export const SESSION_HOURS = [
  { session: "overnight", start: 0, end: PRE_MARKET_OPEN_HOUR },
  { session: "pre-market", start: PRE_MARKET_OPEN_HOUR, end: REGULAR_OPEN_HOUR },
  { session: "regular", start: REGULAR_OPEN_HOUR, end: CLOSE_HOUR },
  { session: "after-hours", start: CLOSE_HOUR, end: HOURS_PER_DAY },
] as const satisfies readonly { session: Session; start: number; end: number }[];

export const SESSION_WEIGHTS: Record<Session, number> = {
  overnight: 0.3,
  "pre-market": 0.5,
  regular: 1,
  "after-hours": 0.4,
};

export const STEP_MINUTES = 5;

const MINUTES_PER_HOUR = 60;

const STEPS_PER_DAY = (HOURS_PER_DAY * MINUTES_PER_HOUR) / STEP_MINUTES;

const REGULAR_OPEN_MINUTE = REGULAR_OPEN_HOUR * MINUTES_PER_HOUR;

const CLOSE_MINUTE = CLOSE_HOUR * MINUTES_PER_HOUR;

export const REGULAR_OPEN_STEP = REGULAR_OPEN_MINUTE / STEP_MINUTES;

export const CLOSE_STEP = CLOSE_MINUTE / STEP_MINUTES;

const REGULAR_SESSION_MS = (CLOSE_MINUTE - REGULAR_OPEN_MINUTE) * MINUTE;

const MEASURED_AVERAGE_VOLUMES: Record<string, number> = { AAPL: 43_700_000 };

const QUIETEST_AVERAGE_VOLUME = 2_000_000;

const BUSIEST_AVERAGE_VOLUME = 80_000_000;

const QUIETEST_DAY = 0.7;

const BUSIEST_DAY = 1.3;

export const STEP_VOLATILITY = 0.0012;

export const DAILY_VOLATILITY = 0.017;

const EVENING_VOLATILITY = 0.003;

const FIVE_YEARS_OF_TRADING_DAYS = 1306;

const INTRADAY_DAYS = 22;

const HALF_HOURS_PER_DAY = 48;

const WINDOWS = { "1W": 5 * HALF_HOURS_PER_DAY, "1M": 21, "3M": 62, "1Y": 251, "5Y": 260 } as const;

const HOURLY_MINUTES = new Set([14, 15, 16, 17, 18, 19, 20].map((hour) => hour * 60));

export type DayPath = {
  day: number;
  prices: readonly number[];
};

export type DailyClose = {
  day: number;
  close: number;
};

export type StockHistory = {
  closes: readonly DailyClose[];
  paths: readonly DayPath[];
};

export type PriceRange = {
  low: number;
  high: number;
};

export type KeyNumbersSession = { state: "open" } | { state: "closed"; closeTime: number };

export type KeyNumbers = {
  session: KeyNumbersSession;
  open: number;
  previousClose: number;
  dayRange: PriceRange;
  yearRange: PriceRange;
  volume: number;
};

export type SessionClose = {
  time: number;
  price: number;
  previousClose: number;
};

export function tradeStep(clock: number) {
  const step = Math.floor((clock - OPENING) / (STEP_MINUTES * MINUTE));

  return Math.min(STEPS_PER_DAY - 1, Math.max(0, step));
}

function tradeTime(clock: number) {
  return OPENING + tradeStep(clock) * STEP_MINUTES * MINUTE;
}

function sessionStartingBy(minuteOfDay: number): Session {
  const hour = minuteOfDay / MINUTES_PER_HOUR;

  return (SESSION_HOURS.findLast((span) => span.start <= hour) ?? SESSION_HOURS[0]).session;
}

export function sessionAt(minuteOfDay: number): Session {
  return minuteOfDay === CLOSE_MINUTE ? "regular" : sessionStartingBy(minuteOfDay);
}

export function dayOpening(day: number) {
  return day - EVENING_HOURS_BEFORE_MIDNIGHT * HOUR + NEW_YORK_WINTER_OFFSET;
}

function isWeekday(day: number) {
  const weekday = new Date(day).getUTCDay();

  return weekday !== 0 && weekday !== 6;
}

function tradingDays(count: number) {
  const days: number[] = [];

  for (let day = TODAY; days.length < count; day -= DAY) {
    if (isWeekday(day)) {
      days.unshift(day);
    }
  }

  return days;
}

function logBridge(
  random: () => number,
  from: number,
  to: number,
  weights: readonly number[],
  volatility: number,
) {
  const walk = [0];
  const variance = [0];

  for (const weight of weights) {
    walk.push((walk.at(-1) ?? 0) + gaussian(random) * volatility * weight);
    variance.push((variance.at(-1) ?? 0) + weight ** 2);
  }

  const drift = (walk.at(-1) ?? 0) - Math.log(to / from);
  const total = variance.at(-1) || 1;

  return walk.map(
    (offset, index) => from * Math.exp(offset - (drift * (variance[index] ?? 0)) / total),
  );
}

export function cents(price: number) {
  return Math.round(price * 100) / 100;
}

function stepWeights(fromStep: number, toStep: number) {
  return Array.from(
    { length: toStep - fromStep },
    (_, index) => SESSION_WEIGHTS[sessionStartingBy((fromStep + index + 1) * STEP_MINUTES)],
  );
}

function dayPath(random: () => number, opening: number, close: number, evening: number) {
  const toClose = logBridge(random, opening, close, stepWeights(0, CLOSE_STEP), STEP_VOLATILITY);
  const toEvening = logBridge(
    random,
    close,
    evening,
    stepWeights(CLOSE_STEP, STEPS_PER_DAY),
    STEP_VOLATILITY,
  );

  return [...toClose, ...toEvening.slice(1, -1)];
}

function buildHistory(stock: MockStock): StockHistory {
  const random = seededRandom(`${stock.symbol}-history`);
  const days = tradingDays(FIVE_YEARS_OF_TRADING_DAYS);
  const pastDays = days.slice(0, -1);
  const growth = Math.exp(-0.3 + random() * 1.6);
  const closePrices = logBridge(
    random,
    stock.previousClose / growth,
    stock.previousClose,
    pastDays.slice(1).map(() => 1),
    DAILY_VOLATILITY,
  );
  const closes = pastDays.map((day, index) => ({
    day,
    close: closePrices[index] ?? stock.previousClose,
  }));
  const evenings = closes.map(
    ({ close }) => close * Math.exp(gaussian(random) * EVENING_VOLATILITY),
  );
  const paths: DayPath[] = [];

  for (let index = closes.length - INTRADAY_DAYS + 1; index < closes.length; index += 1) {
    paths.push({
      day: closes[index]?.day ?? TODAY,
      prices: dayPath(
        random,
        evenings[index - 1] ?? stock.previousClose,
        closes[index]?.close ?? stock.previousClose,
        evenings[index] ?? stock.previousClose,
      ),
    });
  }

  const nowStep = tradeStep(LAB_NOW);
  const toNow = logBridge(
    random,
    evenings.at(-1) ?? stock.previousClose,
    stock.price,
    stepWeights(0, nowStep),
    STEP_VOLATILITY,
  );
  const todayClose =
    stock.price * Math.exp(gaussian(random) * STEP_VOLATILITY * Math.sqrt(CLOSE_STEP - nowStep));
  const todayEvening = todayClose * Math.exp(gaussian(random) * EVENING_VOLATILITY);
  const toClose = logBridge(
    random,
    stock.price,
    todayClose,
    stepWeights(nowStep, CLOSE_STEP),
    STEP_VOLATILITY,
  );
  const toEvening = logBridge(
    random,
    todayClose,
    todayEvening,
    stepWeights(CLOSE_STEP, STEPS_PER_DAY),
    STEP_VOLATILITY,
  );
  paths.push({
    day: TODAY,
    prices: [...toNow, ...toClose.slice(1), ...toEvening.slice(1, -1)],
  });

  return { closes, paths };
}

const histories = new Map<string, StockHistory>();

export function stockHistory(stock: MockStock) {
  const key = `${stock.symbol} ${stock.price} ${stock.previousClose}`;
  const cached = histories.get(key);

  if (cached) {
    return cached;
  }

  const built = buildHistory(stock);
  histories.set(key, built);

  return built;
}

function pathPoints(path: DayPath, keep: (minute: number) => boolean): HistoryPoint[] {
  const opening = dayOpening(path.day);

  return path.prices.flatMap((price, step) => {
    const minute = step * STEP_MINUTES;

    return keep(minute)
      ? [
          {
            time: opening + minute * MINUTE,
            price: cents(price),
            session: sessionAt(minute),
          },
        ]
      : [];
  });
}

function closePoint({ day, close }: DailyClose): HistoryPoint {
  return { time: dayOpening(day) + CLOSE_MINUTE * MINUTE, price: cents(close), session: "regular" };
}

function weekday(point: HistoryPoint) {
  return new Date(point.time).getUTCDay();
}

function weeklyCloses(closes: readonly DailyClose[]) {
  const points = closes.map(closePoint);

  return points.filter((point, index) => {
    const next = points[index + 1];

    return next !== undefined && weekday(next) < weekday(point);
  });
}

function pastPoints(history: StockHistory, period: Period, before: number) {
  if (period === "1D") {
    return pathPoints(history.paths.at(-1) ?? { day: TODAY, prices: [] }, () => true);
  }

  if (period === "1W") {
    return history.paths
      .flatMap((path) => pathPoints(path, (minute) => minute % 30 === 0))
      .filter((point) => point.time < before)
      .slice(-WINDOWS["1W"]);
  }

  if (period === "1M") {
    return history.paths
      .slice(-WINDOWS["1M"])
      .flatMap((path) => pathPoints(path, (minute) => HOURLY_MINUTES.has(minute)));
  }

  if (period === "5Y") {
    return weeklyCloses(history.closes).slice(-WINDOWS["5Y"]);
  }

  return history.closes.slice(-WINDOWS[period]).map(closePoint);
}

export function mockSession(clock: number): Session {
  return sessionAt(tradeStep(clock) * STEP_MINUTES);
}

export function mockPriceAt(stock: MockStock, clock: number) {
  const today = stockHistory(stock).paths.at(-1);

  return cents(today?.prices[tradeStep(clock)] ?? stock.price);
}

export function mockLastClose(stock: MockStock, clock: number): SessionClose {
  const history = stockHistory(stock);
  const todayClose = history.paths.at(-1)?.prices[CLOSE_STEP];

  if (tradeStep(clock) >= CLOSE_STEP && todayClose !== undefined) {
    return {
      time: OPENING + CLOSE_MINUTE * MINUTE,
      price: cents(todayClose),
      previousClose: stock.previousClose,
    };
  }

  const before = history.closes.at(-2);

  return {
    time: dayOpening(history.closes.at(-1)?.day ?? TODAY) + CLOSE_MINUTE * MINUTE,
    price: stock.previousClose,
    previousClose: before ? cents(before.close) : stock.previousClose,
  };
}

export function mockHistory(
  stock: MockStock,
  period: Period,
  livePrice: number,
  clock: number,
  liveRange: PriceRange = { low: livePrice, high: livePrice },
): History {
  const time = tradeTime(clock);
  const points = pastPoints(stockHistory(stock), period, time).filter((point) => point.time < time);
  const live: HistoryPoint = { time, price: livePrice, session: mockSession(clock) };

  return { period, points: [...points, live], liveRange };
}

function regularPrices(prices: readonly number[], untilStep: number) {
  return prices.slice(REGULAR_OPEN_STEP, Math.min(untilStep, CLOSE_STEP) + 1);
}

function rangeOf(prices: readonly number[]): PriceRange {
  return { low: cents(Math.min(...prices)), high: cents(Math.max(...prices)) };
}

function averageVolume(stock: MockStock) {
  const random = seededRandom(`${stock.symbol}-volume`);
  const spread = BUSIEST_AVERAGE_VOLUME - QUIETEST_AVERAGE_VOLUME;

  return MEASURED_AVERAGE_VOLUMES[stock.symbol] ?? QUIETEST_AVERAGE_VOLUME + random() * spread;
}

function dayVolume(stock: MockStock, day: number) {
  const random = seededRandom(`${stock.symbol}-${day}-volume`);

  return averageVolume(stock) * (QUIETEST_DAY + random() * (BUSIEST_DAY - QUIETEST_DAY));
}

export function mockKeyNumbers(
  stock: MockStock,
  clock: number,
  livePrice: number,
  liveRange: PriceRange = { low: livePrice, high: livePrice },
): KeyNumbers {
  const history = stockHistory(stock);
  const step = tradeStep(clock);
  const hasOpenedToday = step >= REGULAR_OPEN_STEP;
  const isOpen = hasOpenedToday && step < CLOSE_STEP;
  const sessionIndex = hasOpenedToday ? -1 : -2;
  const path = history.paths.at(sessionIndex) ?? { day: TODAY, prices: [] };
  const regularOpen = dayOpening(path.day) + REGULAR_OPEN_MINUTE * MINUTE;
  const dayPrices = isOpen
    ? [...regularPrices(path.prices, step), liveRange.low, liveRange.high, livePrice]
    : regularPrices(path.prices, CLOSE_STEP);
  const yearPrices = [
    ...history.closes.slice(-WINDOWS["1Y"]).map(({ close }) => close),
    ...history.paths
      .slice(0, sessionIndex)
      .flatMap((past) => regularPrices(past.prices, CLOSE_STEP)),
    ...dayPrices,
  ];
  const shareTraded = isOpen ? Math.max(clock - regularOpen, 0) / REGULAR_SESSION_MS : 1;
  const previousClose = hasOpenedToday
    ? stock.previousClose
    : cents(history.closes.at(-2)?.close ?? stock.previousClose);
  const session: KeyNumbersSession = isOpen
    ? { state: "open" }
    : { state: "closed", closeTime: dayOpening(path.day) + CLOSE_MINUTE * MINUTE };

  return {
    session,
    open: cents(path.prices[REGULAR_OPEN_STEP] ?? previousClose),
    previousClose,
    dayRange: rangeOf(dayPrices),
    yearRange: rangeOf(yearPrices),
    volume: Math.round(dayVolume(stock, path.day) * shareTraded),
  };
}
