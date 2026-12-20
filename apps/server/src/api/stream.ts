import type { WebSocket } from "@fastify/websocket";
import {
  type MarketStatus,
  type Quote,
  STREAM_PATH,
  type StreamMessage,
  streamDemoQuerySchema,
  streamRequestSchema,
} from "@sarwa-take-home/contracts";
import type { FastifyPluginCallback, FastifyReply, FastifyRequest } from "fastify";
import type { RawData } from "ws";
import { z } from "zod";
import { marketStatus } from "../market/calendar.ts";
import type { PriceSource } from "../prices/price-source.ts";

const SECOND_MS = 1000;

const SLOW_MESSAGE_DELAY_MS = 8 * SECOND_MS;

type Subscriber = {
  clockOffset: number;
  time: number;
  market: MarketStatus;
  sentPrices: Map<string, string>;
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

function createSender(socket: WebSocket, options: { slowNetwork: boolean }) {
  function sendNow(text: string) {
    if (socket.readyState === socket.OPEN) {
      socket.send(text);
    }
  }

  return (message: StreamMessage) => {
    const text = JSON.stringify(message);

    if (options.slowNetwork) {
      setTimeout(sendNow, SLOW_MESSAGE_DELAY_MS, text);
    } else {
      sendNow(text);
    }
  };
}

const textDecoder = new TextDecoder();

function messageText(data: RawData) {
  return textDecoder.decode(Array.isArray(data) ? Buffer.concat(data) : data);
}

async function refuseDroppedConnection(request: FastifyRequest, reply: FastifyReply) {
  if (streamDemoQuerySchema.parse(request.query).dropConnection) {
    await reply.code(503).send({ message: "The demo dropped the connection" });
  }
}

export const streamRoutes: FastifyPluginCallback<{ prices: PriceSource }> = (
  scope,
  options,
  done,
) => {
  const listed = new Set(options.prices.listings.map((listing) => listing.symbol));
  const subscribers = new Set<Subscriber>();

  function changedQuotes(subscriber: Subscriber, time: number) {
    const quotes: Quote[] = [];

    for (const [symbol, sentPrice] of subscriber.sentPrices) {
      if (!options.prices.hasTraded(symbol, subscriber.time, time)) {
        continue;
      }

      const quote = options.prices.quote(symbol, time);

      if (quote.price !== sentPrice) {
        subscriber.sentPrices.set(symbol, quote.price);
        quotes.push(quote);
      }
    }

    return quotes;
  }

  function tickMessages(subscriber: Subscriber, time: number): StreamMessage[] {
    const messages: StreamMessage[] = [];
    const market = marketStatus(time);

    if (market.changesAt !== subscriber.market.changesAt) {
      subscriber.market = market;
      messages.push({ type: "market", market });
    }

    const quotes = changedQuotes(subscriber, time);
    subscriber.time = time;

    if (quotes.length > 0) {
      messages.push({ type: "quotes", time, quotes });
    }

    return messages.length > 0 ? messages : [{ type: "heartbeat", time }];
  }

  function tick(subscriber: Subscriber, realTime: number) {
    for (const message of tickMessages(subscriber, realTime + subscriber.clockOffset)) {
      subscriber.send(message);
    }
  }

  const ticker = createTicker((realTime) => {
    for (const subscriber of subscribers) {
      tick(subscriber, realTime);
    }
  });

  function subscribe(subscriber: Subscriber, symbols: string[]) {
    const unlisted = symbols.filter((symbol) => !listed.has(symbol));

    if (unlisted.length > 0) {
      subscriber.send({ type: "error", message: `Not listed: ${unlisted.join(", ")}` });
    }

    const time = Date.now() + subscriber.clockOffset;
    const quotes = symbols
      .filter((symbol) => listed.has(symbol) && !subscriber.sentPrices.has(symbol))
      .map((symbol) => options.prices.quote(symbol, time));

    for (const quote of quotes) {
      subscriber.sentPrices.set(quote.symbol, quote.price);
    }

    if (quotes.length > 0) {
      subscriber.send({ type: "quotes", time, quotes });
    }
  }

  function unsubscribe(subscriber: Subscriber, symbols: string[]) {
    for (const symbol of symbols) {
      subscriber.sentPrices.delete(symbol);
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
      subscribe(subscriber, request.data.symbols);
    } else {
      unsubscribe(subscriber, request.data.symbols);
    }
  }

  function connect(socket: WebSocket, request: FastifyRequest) {
    const demo = streamDemoQuerySchema.parse(request.query);
    const time = Date.now() + demo.clockOffset;
    const subscriber: Subscriber = {
      clockOffset: demo.clockOffset,
      time,
      market: marketStatus(time),
      sentPrices: new Map(),
      send: createSender(socket, demo),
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

  scope.get(STREAM_PATH, { websocket: true, preValidation: refuseDroppedConnection }, connect);
  scope.addHook("onClose", (_instance, closed) => {
    ticker.stop();
    closed();
  });
  done();
};
