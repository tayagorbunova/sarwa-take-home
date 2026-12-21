import type { Session } from "@sarwa-take-home/contracts";
import { LRUCache } from "lru-cache";
import {
  latestTradingDay,
  sessionIn,
  type TradingDay,
  tradingDayAtIndex,
  TRADING_DAY_COUNT,
  tradingDayOn,
} from "../market/calendar.ts";
import { itemAt } from "./item-at.ts";
import { gaussian, textSeed, uniform } from "./random.ts";
import { REAL_CLOSE_DATE, type SimulatedStock } from "./stocks.ts";
import { SESSION_VARIANCE_SHARES, sessionPaces } from "./trading-activity.ts";

const PRICE_SEED = 20_261_218;

const SALT = {
  dailyStep: 1,
  evening: 2,
  minute: 3,
  second: 4,
  trade: 5,
  volume: 6,
  tradeOffset: 7,
} as const;

const SECOND_MS = 1000;

const MINUTE_MS = 60 * SECOND_MS;

const CENTS_PER_DOLLAR = 100;

const DAY_PATHS_CACHED = 8;

export type StockModel = {
  stock: SimulatedStock;
  seed: number;
  firstDay: number;
  logCloses: Float64Array;
  eveningSpread: number;
  paces: Record<Session, number>;
  tradeOffset: number;
  dayPaths: LRUCache<number, Float64Array, TradingDay>;
};

export type Trade = {
  time: number;
  cents: number;
  session: Session;
};

export type RegularPrices = {
  open: number;
  high: number;
  low: number;
  close: number;
};

function dayIndexOf(date: string) {
  const day = tradingDayOn(date);

  if (!day) {
    throw new RangeError(`${date} is not a trading day`);
  }

  return day.index;
}

function toCents(logPrice: number) {
  return Math.round(Math.exp(logPrice) * CENTS_PER_DOLLAR);
}

function wholeCents(logPrice: number) {
  return Math.log(toCents(logPrice) / CENTS_PER_DOLLAR);
}

function buildLogCloses(seed: number, stock: SimulatedStock, firstDay: number) {
  const realCloseDay = dayIndexOf(REAL_CLOSE_DATE);
  const walk = new Float64Array(TRADING_DAY_COUNT);

  for (let day = firstDay + 1; day < TRADING_DAY_COUNT; day += 1) {
    walk[day] =
      itemAt(walk, day - 1) + stock.dailyVolatility * gaussian(seed, SALT.dailyStep, day, 0);
  }

  const firstLog = Math.log(stock.firstSession.close);
  const gap = itemAt(walk, realCloseDay) - (Math.log(stock.realClose) - firstLog);
  const logCloses = new Float64Array(TRADING_DAY_COUNT);

  for (let day = firstDay; day < TRADING_DAY_COUNT; day += 1) {
    const share = Math.min(1, (day - firstDay) / (realCloseDay - firstDay));
    logCloses[day] = wholeCents(firstLog + itemAt(walk, day) - share * gap);
  }

  return logCloses;
}

function logClose(model: StockModel, dayIndex: number) {
  return itemAt(model.logCloses, dayIndex);
}

function logEvening(model: StockModel, dayIndex: number) {
  const noise = gaussian(model.seed, SALT.evening, dayIndex, 0);

  return logClose(model, dayIndex) + model.eveningSpread * noise;
}

function minuteOf(day: TradingDay, time: number) {
  return (time - day.start) / MINUTE_MS;
}

function minuteVariances(stock: SimulatedStock, day: TradingDay) {
  const variances = new Float64Array(minuteOf(day, day.end));
  const sessions: { session: Session; from: number; to: number }[] = [
    { session: "overnight", from: day.start, to: day.preMarketOpen },
    { session: "pre-market", from: day.preMarketOpen, to: day.regularOpen },
    { session: "regular", from: day.regularOpen, to: day.regularClose },
    { session: "after-hours", from: day.regularClose, to: day.end },
  ];

  for (const { session, from, to } of sessions) {
    const first = minuteOf(day, from);
    const end = minuteOf(day, to);
    const share = SESSION_VARIANCE_SHARES[session] / (end - first);

    variances.fill(stock.dailyVolatility ** 2 * share, first, end);
  }

  return variances;
}

function bridge(
  path: Float64Array,
  variances: Float64Array,
  span: { first: number; last: number },
  noise: (minute: number) => number,
) {
  const start = itemAt(path, span.first);
  const steps = span.last - span.first;
  const walk = new Float64Array(steps + 1);
  const elapsed = new Float64Array(steps + 1);

  for (let step = 1; step <= steps; step += 1) {
    const minute = span.first + step - 1;
    const variance = itemAt(variances, minute);
    walk[step] = itemAt(walk, step - 1) + Math.sqrt(variance) * noise(minute);
    elapsed[step] = itemAt(elapsed, step - 1) + variance;
  }

  const miss = itemAt(walk, steps) - (itemAt(path, span.last) - start);

  for (let step = 1; step < steps; step += 1) {
    const share = itemAt(elapsed, step) / itemAt(elapsed, steps);
    path[span.first + step] = start + itemAt(walk, step) - share * miss;
  }
}

function buildDayPath(model: StockModel, day: TradingDay) {
  const open = minuteOf(day, day.regularOpen);
  const close = minuteOf(day, day.regularClose);
  const last = minuteOf(day, day.end);
  const path = new Float64Array(last + 1);
  const variances = minuteVariances(model.stock, day);
  const noise = (minute: number) => gaussian(model.seed, SALT.minute, day.index, minute);
  const isListingDay = day.index === model.firstDay;
  const first = isListingDay ? open : 0;

  path[first] = isListingDay
    ? wholeCents(Math.log(model.stock.firstSession.open))
    : logEvening(model, day.index - 1);
  path[close] = logClose(model, day.index);
  path[last] = logEvening(model, day.index);
  bridge(path, variances, { first, last: close }, noise);
  bridge(path, variances, { first: close, last }, noise);

  return path;
}

export function buildStockModel(stock: SimulatedStock): StockModel {
  const seed = textSeed(`${PRICE_SEED}:${stock.symbol}`);
  const firstDay = dayIndexOf(stock.firstSession.date);

  const model: StockModel = {
    stock,
    seed,
    firstDay,
    logCloses: buildLogCloses(seed, stock, firstDay),
    eveningSpread: stock.dailyVolatility * Math.sqrt(SESSION_VARIANCE_SHARES["after-hours"]),
    paces: sessionPaces(stock),
    tradeOffset: 1 + Math.floor(uniform(seed, SALT.tradeOffset, 0, 0) * (SECOND_MS - 1)),
    dayPaths: new LRUCache({
      max: DAY_PATHS_CACHED,
      memoMethod: (_index, _stale, { context }) => buildDayPath(model, context),
    }),
  };

  return model;
}

function dayPath(model: StockModel, day: TradingDay) {
  return model.dayPaths.memo(day.index, { context: day });
}

function openingAuction(day: TradingDay) {
  return day.regularOpen / SECOND_MS + 1;
}

function closingAuction(day: TradingDay) {
  return day.regularClose / SECOND_MS;
}

function firstSecond(model: StockModel, day: TradingDay) {
  return day.index === model.firstDay ? openingAuction(day) : day.start / SECOND_MS + 1;
}

function tradeTime(model: StockModel, second: number) {
  return second * SECOND_MS - model.tradeOffset;
}

function isRegularMinute(day: TradingDay, second: number) {
  const time = second * SECOND_MS;

  return time > day.regularOpen && time <= day.regularClose && time % MINUTE_MS === 0;
}

function isTrade(model: StockModel, day: TradingDay, second: number) {
  if (second === openingAuction(day) || isRegularMinute(day, second)) {
    return true;
  }

  const session = sessionIn(day, tradeTime(model, second));

  return uniform(model.seed, SALT.trade, second, 0) < model.paces[session];
}

function logPriceAt(model: StockModel, day: TradingDay, second: number) {
  if (second === closingAuction(day)) {
    return logClose(model, day.index);
  }

  const path = dayPath(model, day);
  const time = second === openingAuction(day) ? day.regularOpen : second * SECOND_MS;
  const position = minuteOf(day, time);
  const minute = Math.floor(position);
  const before = itemAt(path, minute);

  if (position === minute) {
    return before;
  }

  const after = itemAt(path, minute + 1);

  return before + uniform(model.seed, SALT.second, day.index, second) * (after - before);
}

function tradeAt(model: StockModel, day: TradingDay, second: number): Trade {
  const time = tradeTime(model, second);

  return {
    time,
    cents: toCents(logPriceAt(model, day, second)),
    session: sessionIn(day, time),
  };
}

function secondsBetween(model: StockModel, day: TradingDay, from: number, to: number) {
  return {
    first: Math.max(
      firstSecond(model, day),
      Math.floor((from + model.tradeOffset) / SECOND_MS) + 1,
    ),
    last: Math.min(day.end / SECOND_MS, Math.floor((to + model.tradeOffset) / SECOND_MS)),
  };
}

export function forEachTrade(
  model: StockModel,
  day: TradingDay,
  window: { from: number; to: number },
  visit: (trade: Trade) => void,
) {
  if (day.index < model.firstDay) {
    return;
  }

  const range = secondsBetween(model, day, window.from, window.to);

  for (let second = range.first; second <= range.last; second += 1) {
    if (isTrade(model, day, second)) {
      visit(tradeAt(model, day, second));
    }
  }
}

function lastTradeInDay(model: StockModel, day: TradingDay, from: number, to: number) {
  const range = secondsBetween(model, day, from, to);

  for (let second = range.last; second >= range.first; second -= 1) {
    if (isTrade(model, day, second)) {
      return tradeAt(model, day, second);
    }
  }

  return undefined;
}

export function lastTrade(model: StockModel, time: number, after = -Infinity) {
  for (let index = latestTradingDay(time).index; index >= model.firstDay; index -= 1) {
    const day = tradingDayAtIndex(index);

    if (day.end <= after) {
      return undefined;
    }

    const trade = lastTradeInDay(model, day, Math.max(day.start, after), time);

    if (trade) {
      return trade;
    }
  }

  return undefined;
}

export function regularPrices(model: StockModel, day: TradingDay, time: number): RegularPrices {
  const path = dayPath(model, day);
  const open = minuteOf(day, day.regularOpen);
  const until = Math.min(time, day.regularClose);
  const lastMinute = Math.floor(minuteOf(day, until + model.tradeOffset));
  const minutes = path.subarray(open, lastMinute + 1);
  const prices = {
    open: toCents(itemAt(minutes, 0)),
    high: toCents(Math.max(...minutes)),
    low: toCents(Math.min(...minutes)),
    close: toCents(itemAt(minutes, minutes.length - 1)),
  };
  const lastMinuteTrade = tradeTime(model, (day.start + lastMinute * MINUTE_MS) / SECOND_MS);

  forEachTrade(model, day, { from: lastMinuteTrade, to: until }, (trade) => {
    prices.high = Math.max(prices.high, trade.cents);
    prices.low = Math.min(prices.low, trade.cents);
    prices.close = trade.cents;
  });

  return prices;
}

export function openingAuctionTime(model: StockModel, day: TradingDay) {
  return tradeTime(model, openingAuction(day));
}

export function previousCloseCents(model: StockModel, dayIndex: number) {
  return dayIndex > model.firstDay
    ? toCents(logClose(model, dayIndex - 1))
    : Math.round(model.stock.firstSession.open * CENTS_PER_DOLLAR);
}

export function dailyVolume(model: StockModel, dayIndex: number) {
  const noise = gaussian(model.seed, SALT.volume, dayIndex, 0);
  const logShift = model.stock.volumeSpread * noise - model.stock.volumeSpread ** 2 / 2;

  return model.stock.averageVolume * Math.exp(logShift);
}
