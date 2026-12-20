import type { Session } from "@sarwa-take-home/contracts";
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
import { SESSION_VARIANCE_SHARES, sessionPaces, varianceRates } from "./trading-activity.ts";

const PRICE_SEED = 20_261_218;

const SALT = {
  dailyStep: 1,
  evening: 2,
  open: 3,
  high: 4,
  low: 5,
  highSecond: 6,
  lowSecond: 7,
  beforeOpen: 8,
  regular: [9, 10, 11],
  afterClose: 12,
  trade: 13,
  volume: 14,
  tradeOffset: 15,
} as const;

const SECOND_MS = 1000;

const CENTS_PER_DOLLAR = 100;

export type StockModel = {
  stock: SimulatedStock;
  seed: number;
  firstDay: number;
  logCloses: Float64Array;
  eveningSpread: number;
  paces: Record<Session, number>;
  rates: Record<Session, number>;
  tradeOffset: number;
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
  highSecond: number;
  lowSecond: number;
};

type Piece = {
  end: number;
  rate: number;
};

type Segment = {
  salt: number;
  from: number;
  to: number;
  startValue: number;
  endValue: number;
  pieces: readonly Piece[];
  limit: (value: number) => number;
  endIsTrade: boolean;
};

type Node = {
  value: number;
  variance: number;
};

function dayIndexOf(date: string) {
  const day = tradingDayOn(date);

  if (!day) {
    throw new RangeError(`${date} is not a trading day`);
  }

  return day.index;
}

export function toCents(logPrice: number) {
  return Math.round(Math.exp(logPrice) * CENTS_PER_DOLLAR);
}

function toLog(cents: number) {
  return Math.log(cents / CENTS_PER_DOLLAR);
}

function wholeCents(logPrice: number) {
  return toLog(toCents(logPrice));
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

export function buildStockModel(stock: SimulatedStock): StockModel {
  const seed = textSeed(`${PRICE_SEED}:${stock.symbol}`);
  const firstDay = dayIndexOf(stock.firstSession.date);

  return {
    stock,
    seed,
    firstDay,
    logCloses: buildLogCloses(seed, stock, firstDay),
    eveningSpread: stock.dailyVolatility * Math.sqrt(SESSION_VARIANCE_SHARES["after-hours"]),
    paces: sessionPaces(stock),
    rates: varianceRates(stock),
    tradeOffset: 1 + Math.floor(uniform(seed, SALT.tradeOffset, 0, 0) * (SECOND_MS - 1)),
  };
}

function seconds(time: number) {
  return time / SECOND_MS;
}

function openingAuction(day: TradingDay) {
  return seconds(day.regularOpen) + 1;
}

function closingAuction(day: TradingDay) {
  return seconds(day.regularClose);
}

function firstSecond(model: StockModel, day: TradingDay) {
  return day.index === model.firstDay ? openingAuction(day) : seconds(day.start) + 1;
}

function lastSecond(day: TradingDay) {
  return seconds(day.end);
}

function logClose(model: StockModel, dayIndex: number) {
  return itemAt(model.logCloses, dayIndex);
}

function logEvening(model: StockModel, dayIndex: number) {
  const noise = gaussian(model.seed, SALT.evening, dayIndex, 0);

  return logClose(model, dayIndex) + model.eveningSpread * noise;
}

function beforeOpenPieces(model: StockModel, day: TradingDay): Piece[] {
  return [
    { end: seconds(day.preMarketOpen), rate: model.rates.overnight },
    { end: openingAuction(day), rate: model.rates["pre-market"] },
  ];
}

function varianceUntil(from: number, pieces: readonly Piece[], second: number) {
  let total = 0;
  let pieceStart = from;

  for (const piece of pieces) {
    if (second <= piece.end) {
      return total + (second - pieceStart) * piece.rate;
    }

    total += (piece.end - pieceStart) * piece.rate;
    pieceStart = piece.end;
  }

  return total;
}

function regularVariance(model: StockModel, day: TradingDay) {
  return (closingAuction(day) - openingAuction(day)) * model.rates.regular;
}

function logOpen(model: StockModel, day: TradingDay) {
  if (day.index === model.firstDay) {
    return Math.log(model.stock.firstSession.open);
  }

  const before = varianceUntil(
    seconds(day.start),
    beforeOpenPieces(model, day),
    openingAuction(day),
  );
  const after = regularVariance(model, day);
  const from = logEvening(model, day.index - 1);
  const to = logClose(model, day.index);
  const mean = from + ((to - from) * before) / (before + after);
  const spread = Math.sqrt((before * after) / (before + after));

  return wholeCents(mean + spread * gaussian(model.seed, SALT.open, day.index, 0));
}

function bridgeExtreme(
  start: number,
  end: number,
  variance: number,
  chance: number,
  side: "high" | "low",
) {
  const reach = Math.sqrt((start - end) ** 2 - 2 * variance * Math.log(chance));
  const direction = side === "high" ? 1 : -1;

  return (start + end + direction * reach) / 2;
}

function innerSecond(model: StockModel, day: TradingDay, salt: number) {
  const first = openingAuction(day) + 1;
  const count = closingAuction(day) - first;

  return first + Math.floor(uniform(model.seed, salt, day.index, 0) * count);
}

function neighbourSecond(day: TradingDay, second: number) {
  return second + 1 < closingAuction(day) ? second + 1 : second - 1;
}

export function regularPrices(model: StockModel, day: TradingDay): RegularPrices {
  const open = logOpen(model, day);
  const close = logClose(model, day.index);
  const variance = regularVariance(model, day);
  const highChance = 1 - uniform(model.seed, SALT.high, day.index, 0);
  const lowChance = 1 - uniform(model.seed, SALT.low, day.index, 0);
  const highSecond = innerSecond(model, day, SALT.highSecond);
  const lowSecond = innerSecond(model, day, SALT.lowSecond);

  return {
    open,
    high: wholeCents(bridgeExtreme(open, close, variance, highChance, "high")),
    low: wholeCents(bridgeExtreme(open, close, variance, lowChance, "low")),
    close,
    highSecond,
    lowSecond: lowSecond === highSecond ? neighbourSecond(day, highSecond) : lowSecond,
  };
}

function foldInto(low: number, high: number) {
  const width = high - low;

  return (value: number) => {
    if (width === 0) {
      return low;
    }

    const shifted = (((value - low) % (2 * width)) + 2 * width) % (2 * width);

    return low + (shifted > width ? 2 * width - shifted : shifted);
  };
}

function unlimited(value: number) {
  return value;
}

function regularSegments(model: StockModel, day: TradingDay): Segment[] {
  const prices = regularPrices(model, day);
  const pins = [
    { second: openingAuction(day), value: prices.open },
    { second: prices.highSecond, value: prices.high },
    { second: prices.lowSecond, value: prices.low },
    { second: closingAuction(day), value: prices.close },
  ].sort((first, second) => first.second - second.second);
  const limit = foldInto(prices.low, prices.high);

  return pins.slice(1).map((pin, index) => {
    const previous = itemAt(pins, index);

    return {
      salt: itemAt(SALT.regular, index),
      from: previous.second,
      to: pin.second,
      startValue: previous.value,
      endValue: pin.value,
      pieces: [{ end: pin.second, rate: model.rates.regular }],
      limit,
      endIsTrade: true,
    };
  });
}

function beforeOpenSegment(model: StockModel, day: TradingDay, open: number): Segment {
  const common = {
    salt: SALT.beforeOpen,
    to: openingAuction(day),
    endValue: open,
    limit: unlimited,
    endIsTrade: true,
  };

  if (day.index === model.firstDay) {
    return {
      ...common,
      from: openingAuction(day) - 1,
      startValue: open,
      pieces: [{ end: openingAuction(day), rate: 0 }],
    };
  }

  return {
    ...common,
    from: seconds(day.start),
    startValue: logEvening(model, day.index - 1),
    pieces: beforeOpenPieces(model, day),
  };
}

function daySegments(model: StockModel, day: TradingDay): Segment[] {
  const regular = regularSegments(model, day);
  const afterClose: Segment = {
    salt: SALT.afterClose,
    from: closingAuction(day),
    to: lastSecond(day),
    startValue: logClose(model, day.index),
    endValue: logEvening(model, day.index),
    pieces: [{ end: lastSecond(day), rate: model.rates["after-hours"] }],
    limit: unlimited,
    endIsTrade: false,
  };

  return [beforeOpenSegment(model, day, itemAt(regular, 0).startValue), ...regular, afterClose];
}

function bridgeMiddle(
  model: StockModel,
  day: TradingDay,
  segment: Segment,
  middle: number,
  ends: { start: Node; end: Node },
): Node {
  const variance = varianceUntil(segment.from, segment.pieces, segment.from + middle);
  const span = ends.end.variance - ends.start.variance;
  const weight = (variance - ends.start.variance) / span;
  const spread = Math.sqrt(
    ((variance - ends.start.variance) * (ends.end.variance - variance)) / span,
  );
  const noise = gaussian(model.seed, segment.salt, day.index, middle);
  const value = ends.start.value + weight * (ends.end.value - ends.start.value) + spread * noise;

  return { value, variance };
}

function segmentEnds(segment: Segment) {
  const length = segment.to - segment.from;

  return {
    length,
    start: { value: segment.startValue, variance: 0 },
    end: {
      value: segment.endValue,
      variance: varianceUntil(segment.from, segment.pieces, segment.to),
    },
  };
}

function valuesBetween(
  model: StockModel,
  day: TradingDay,
  segment: Segment,
  range: { first: number; last: number },
) {
  const ends = segmentEnds(segment);
  const values = new Float64Array(range.last - range.first + 1);
  const pending = [{ low: 0, high: ends.length, start: ends.start, end: ends.end }];

  for (let span = pending.pop(); span; span = pending.pop()) {
    if (span.low >= range.first && span.low <= range.last) {
      values[span.low - range.first] = segment.limit(span.start.value);
    }

    if (span.high >= range.first && span.high <= range.last) {
      values[span.high - range.first] = segment.limit(span.end.value);
    }

    if (span.high - span.low < 2 || span.high <= range.first || span.low >= range.last) {
      continue;
    }

    const middle = (span.low + span.high) >>> 1;
    const node = bridgeMiddle(model, day, segment, middle, span);
    pending.push({ low: span.low, high: middle, start: span.start, end: node });
    pending.push({ low: middle, high: span.high, start: node, end: span.end });
  }

  return values;
}

function tradeTime(model: StockModel, second: number) {
  return second * SECOND_MS - model.tradeOffset;
}

function isTrade(model: StockModel, day: TradingDay, second: number, segment: Segment) {
  if (second === segment.to && segment.endIsTrade) {
    return true;
  }

  const session = sessionIn(day, tradeTime(model, second));

  return uniform(model.seed, SALT.trade, second, 0) < model.paces[session];
}

function tradeAt(model: StockModel, day: TradingDay, second: number, logPrice: number): Trade {
  const time = tradeTime(model, second);

  return { time, cents: toCents(logPrice), session: sessionIn(day, time) };
}

function secondsBetween(model: StockModel, day: TradingDay, from: number, to: number) {
  return {
    first: Math.max(
      firstSecond(model, day),
      Math.floor((from + model.tradeOffset) / SECOND_MS) + 1,
    ),
    last: Math.min(lastSecond(day), Math.floor((to + model.tradeOffset) / SECOND_MS)),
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

  for (const segment of daySegments(model, day)) {
    const first = Math.max(range.first, segment.from + 1);
    const last = Math.min(range.last, segment.to);

    if (first > last) {
      continue;
    }

    const offsets = { first: first - segment.from, last: last - segment.from };
    const values = valuesBetween(model, day, segment, offsets);

    for (let second = first; second <= last; second += 1) {
      if (isTrade(model, day, second, segment)) {
        visit(tradeAt(model, day, second, itemAt(values, second - first)));
      }
    }
  }
}

function lastTradeInDay(model: StockModel, day: TradingDay, from: number, to: number) {
  const range = secondsBetween(model, day, from, to);
  const segments = daySegments(model, day).reverse();

  for (const segment of segments) {
    const first = Math.max(range.first, segment.from + 1);

    for (let second = Math.min(range.last, segment.to); second >= first; second -= 1) {
      if (isTrade(model, day, second, segment)) {
        const offset = second - segment.from;
        const values = valuesBetween(model, day, segment, { first: offset, last: offset });

        return tradeAt(model, day, second, itemAt(values, 0));
      }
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
