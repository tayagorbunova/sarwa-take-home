import {
  type MarketStatus,
  type Quote,
  STREAM_PATH,
  type StockList,
} from "@sarwa-take-home/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import {
  currentDemoChoice,
  demoRequest,
  onDemoChange,
  useDemoChoice,
} from "./demo/demo-options.ts";
import { type Connection, PriceStream } from "./price-stream.ts";
import { STOCK_LIST_KEY, useStockList } from "./stock-list.ts";

type LivePrices = {
  choice: number;
  quotes: Partial<Record<string, Quote>>;
  market: MarketStatus | undefined;
  connection: Connection;
};

const useLivePricesStore = create<LivePrices>()(() => ({
  choice: 0,
  quotes: {},
  market: undefined,
  connection: { kind: "live" },
}));

function streamAddress() {
  return demoRequest(STREAM_PATH).address;
}

function startClock(choice: number) {
  useLivePricesStore.setState({ choice, quotes: {}, market: undefined });
}

function listedSymbols(list: StockList) {
  return list.stocks.map((stock) => stock.symbol);
}

function createFrameQueue() {
  let queued = new Map<string, Quote>();
  let frame: number | undefined;

  function apply() {
    const quotes = Object.fromEntries(queued);

    queued = new Map();
    frame = undefined;
    useLivePricesStore.setState((state) => ({ quotes: { ...state.quotes, ...quotes } }));
  }

  function add(quotes: Quote[]) {
    for (const quote of quotes) {
      queued.set(quote.symbol, quote);
    }

    frame ??= requestAnimationFrame(apply);
  }

  function clear() {
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
    }

    queued = new Map();
    frame = undefined;
  }

  return { add, clear };
}

export function useLivePrices() {
  const queryClient = useQueryClient();
  const symbols = useStockList(listedSymbols).data;
  const stream = useRef<PriceStream>(null);

  useEffect(() => {
    const queue = createFrameQueue();
    const choice = currentDemoChoice();

    if (useLivePricesStore.getState().choice !== choice) {
      startClock(choice);
    }

    const opened = new PriceStream({
      address: streamAddress(),
      onQuotes: queue.add,
      onMarket: (market) => {
        const previous = useLivePricesStore.getState().market;

        useLivePricesStore.setState({ market });

        if (previous !== undefined && previous.state !== market.state) {
          void queryClient.invalidateQueries({ queryKey: STOCK_LIST_KEY });
        }
      },
      onReconnect: () => {
        void queryClient.invalidateQueries({ queryKey: STOCK_LIST_KEY });
      },
      onConnection: (connection) => {
        useLivePricesStore.setState({ connection });
      },
    });

    const stopFollowing = onDemoChange((change) => {
      if (change.kind === "clock-moved") {
        queue.clear();
        startClock(change.choice);
        opened.restart(streamAddress(), { clock: "moved" });
      } else {
        opened.restart(streamAddress(), { clock: "kept" });
      }
    });

    stream.current = opened;

    return () => {
      stopFollowing();
      queue.clear();
      opened.close();
      useLivePricesStore.setState({ connection: { kind: "live" } });
    };
  }, [queryClient]);

  useEffect(() => {
    if (symbols) {
      stream.current?.subscribe(symbols);
    }
  }, [symbols]);
}

function newerQuote(listed: Quote, live: Quote | undefined) {
  return live !== undefined && live.time >= listed.time ? live : listed;
}

export function useLatestQuote(listed: Quote) {
  return newerQuote(listed, useLiveQuote(listed.symbol));
}

export function useLiveQuote(symbol: string) {
  const choice = useDemoChoice();

  return useLivePricesStore((state) =>
    state.choice === choice ? state.quotes[symbol] : undefined,
  );
}

export function useQuote(symbol: string) {
  const listed = useStockList(
    (list) => list.stocks.find((stock) => stock.symbol === symbol)?.quote,
  ).data;
  const live = useLiveQuote(symbol);

  return listed === undefined ? live : newerQuote(listed, live);
}

export function useMarketStatus() {
  const choice = useDemoChoice();

  return useLivePricesStore((state) => (state.choice === choice ? state.market : undefined));
}

export function useIsDisconnected() {
  return useLivePricesStore(
    (state) => state.connection.kind === "reconnecting" || state.connection.kind === "offline",
  );
}

function laterOf(first: number | undefined, second: number | undefined) {
  if (first === undefined || second === undefined) {
    return first ?? second;
  }

  return Math.max(first, second);
}

export function useConnection(): Connection {
  const connection = useLivePricesStore((state) => state.connection);
  const listTime = useStockList((list) => list.time).data;

  if (connection.kind === "live" || connection.kind === "back" || connection.kind === "late") {
    return connection;
  }

  return { ...connection, asOf: laterOf(connection.asOf, listTime) };
}
