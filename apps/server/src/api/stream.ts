import type { WebSocket } from "@fastify/websocket";
import {
  type DayStatistics,
  type MarketStatus,
  type RegularSession,
  STREAM_PATH,
  type StreamChannel,
  type StreamMessage,
  streamRequestSchema,
  type Trade,
} from "@sarwa-take-home/contracts";
import type { FastifyPluginCallback, FastifyRequest } from "fastify";
import type { RawData } from "ws";
import { z } from "zod";
import { marketStatus } from "../market/calendar.ts";
import type { PriceSource } from "../prices/price-source.ts";

const SECOND_MS = 1000;

type SharedStatistics = Map<string, RegularSession>;

type Subscriber = {
  clockOffset: number;
  time: number;
  market: MarketStatus;
  sentPrices: Map<string, string>;
  sentStatistics: Map<string, string>;
  send(message: StreamMessage): void;
};

function createTicker(tick: (time: number) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function schedule() {
    timer = setTimeout(
      () => {
        tick(Math.floor(Date.now() / SECOND_MS) * SECOND_MS);
        schedule();
      },
      SECOND_MS - (Date.now() % SECOND_MS),
    );
  }

  return {
    start() {
      if (!timer) {
        schedule();
      }
    },
    stop() {
      clearTimeout(timer);
      timer = undefined;
    },
  };
}

function createSender(socket: WebSocket, delay: number) {
  function sendNow(text: string) {
    if (socket.readyState === socket.OPEN) {
      socket.send(text);
    }
  }

  return (message: StreamMessage) => {
    const text = JSON.stringify(message);

    if (delay > 0) {
      setTimeout(sendNow, delay, text);
    } else {
      sendNow(text);
    }
  };
}

const textDecoder = new TextDecoder();

function messageText(data: RawData) {
  return textDecoder.decode(Array.isArray(data) ? Buffer.concat(data) : data);
}

export const streamRoutes: FastifyPluginCallback<{ prices: PriceSource }> = (
  scope,
  options,
  done,
) => {
  const listed = new Set(options.prices.listings.map((listing) => listing.symbol));
  const subscribers = new Set<Subscriber>();

  function regularSessionOf(shared: SharedStatistics, symbol: string, time: number) {
    const key = `${symbol} ${time}`;
    const known = shared.get(key);

    if (known) {
      return known;
    }

    const regularSession = options.prices.regularSession(symbol, time);
    shared.set(key, regularSession);

    return regularSession;
  }

  function changedTrades(subscriber: Subscriber, time: number) {
    const trades: Trade[] = [];

    for (const [symbol, sentPrice] of subscriber.sentPrices) {
      if (!options.prices.hasTraded(symbol, subscriber.time, time)) {
        continue;
      }

      const trade = options.prices.trade(symbol, time);

      if (trade.price !== sentPrice) {
        subscriber.sentPrices.set(symbol, trade.price);
        trades.push(trade);
      }
    }

    return trades;
  }

  function changedStatistics(subscriber: Subscriber, time: number, shared: SharedStatistics) {
    const statistics: DayStatistics[] = [];

    for (const [symbol, sent] of subscriber.sentStatistics) {
      const regularSession = regularSessionOf(shared, symbol, time);
      const text = JSON.stringify(regularSession);

      if (text !== sent) {
        subscriber.sentStatistics.set(symbol, text);
        statistics.push({ symbol, regularSession });
      }
    }

    return statistics;
  }

  function tickMessages(
    subscriber: Subscriber,
    time: number,
    shared: SharedStatistics,
  ): StreamMessage[] {
    const messages: StreamMessage[] = [];
    const market = marketStatus(time);

    if (market.changesAt !== subscriber.market.changesAt) {
      subscriber.market = market;
      messages.push({ type: "market", market });
    }

    const trades = changedTrades(subscriber, time);
    const statistics = changedStatistics(subscriber, time, shared);
    subscriber.time = time;

    if (trades.length > 0) {
      messages.push({ type: "trades", time, trades });
    }

    if (statistics.length > 0) {
      messages.push({ type: "day-statistics", time, statistics });
    }

    return messages.length > 0 ? messages : [{ type: "heartbeat", time }];
  }

  const ticker = createTicker((realTime) => {
    const shared: SharedStatistics = new Map();

    for (const subscriber of subscribers) {
      const time = realTime + subscriber.clockOffset;

      for (const message of tickMessages(subscriber, time, shared)) {
        subscriber.send(message);
      }
    }
  });

  function subscribeTrades(subscriber: Subscriber, symbols: string[], time: number) {
    const trades = symbols
      .filter((symbol) => !subscriber.sentPrices.has(symbol))
      .map((symbol) => options.prices.trade(symbol, time));

    for (const trade of trades) {
      subscriber.sentPrices.set(trade.symbol, trade.price);
    }

    if (trades.length > 0) {
      subscriber.send({ type: "trades", time, trades });
    }
  }

  function subscribeStatistics(subscriber: Subscriber, symbols: string[], time: number) {
    const statistics = symbols
      .filter((symbol) => !subscriber.sentStatistics.has(symbol))
      .map((symbol) => ({ symbol, regularSession: options.prices.regularSession(symbol, time) }));

    for (const { symbol, regularSession } of statistics) {
      subscriber.sentStatistics.set(symbol, JSON.stringify(regularSession));
    }

    if (statistics.length > 0) {
      subscriber.send({ type: "day-statistics", time, statistics });
    }
  }

  function subscribe(subscriber: Subscriber, channel: StreamChannel, symbols: string[]) {
    const unlisted = symbols.filter((symbol) => !listed.has(symbol));

    if (unlisted.length > 0) {
      subscriber.send({ type: "error", message: `Not listed: ${unlisted.join(", ")}` });
    }

    const time = Date.now() + subscriber.clockOffset;
    const known = symbols.filter((symbol) => listed.has(symbol));

    if (channel === "trades") {
      subscribeTrades(subscriber, known, time);
    } else {
      subscribeStatistics(subscriber, known, time);
    }
  }

  function unsubscribe(subscriber: Subscriber, channel: StreamChannel, symbols: string[]) {
    const sent = channel === "trades" ? subscriber.sentPrices : subscriber.sentStatistics;

    for (const symbol of symbols) {
      sent.delete(symbol);
    }
  }

  function handleMessage(subscriber: Subscriber, text: string) {
    let value: unknown;

    try {
      value = JSON.parse(text);
    } catch {
      subscriber.send({ type: "error", message: "Messages must be JSON" });

      return;
    }

    const request = streamRequestSchema.safeParse(value);

    if (!request.success) {
      subscriber.send({ type: "error", message: z.prettifyError(request.error) });

      return;
    }

    if (request.data.type === "subscribe") {
      subscribe(subscriber, request.data.channel, request.data.symbols);
    } else {
      unsubscribe(subscriber, request.data.channel, request.data.symbols);
    }
  }

  function connect(socket: WebSocket, request: FastifyRequest) {
    const time = Date.now() + request.clockOffset;
    const subscriber: Subscriber = {
      clockOffset: request.clockOffset,
      time,
      market: marketStatus(time),
      sentPrices: new Map(),
      sentStatistics: new Map(),
      send: createSender(socket, request.messageDelay),
    };

    subscribers.add(subscriber);
    ticker.start();
    subscriber.send({ type: "market", market: subscriber.market });

    socket.on("message", (data) => {
      handleMessage(subscriber, messageText(data));
    });

    socket.on("close", () => {
      subscribers.delete(subscriber);

      if (subscribers.size === 0) {
        ticker.stop();
      }
    });
  }

  scope.get(STREAM_PATH, { websocket: true }, connect);
  scope.addHook("onClose", (_instance, closed) => {
    ticker.stop();
    closed();
  });
  done();
};
