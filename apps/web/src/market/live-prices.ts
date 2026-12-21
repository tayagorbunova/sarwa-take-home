import {
  API_PREFIX,
  type MarketStatus,
  type Quote,
  STREAM_PATH,
  type StockList,
} from "@sarwa-take-home/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import { type DemoSettings, useDemoSettings } from "./demo-settings.ts";
import { type Connection, PriceStream } from "./price-stream.ts";
import { STOCK_LIST_KEY, useStockList } from "./stock-list.ts";

type LivePrices = {
  choice: DemoSettings["choice"];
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

function streamAddress(settings: DemoSettings) {
  const query = new URLSearchParams({
    clockOffset: String(settings.clockOffset),
    slowNetwork: String(settings.slowNetwork),
    dropConnection: String(settings.dropConnection),
  });

  return `${API_PREFIX}${STREAM_PATH}?${query}`;
}

function startClock(choice: DemoSettings["choice"]) {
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
    const settings = useDemoSettings.getState();

    if (useLivePricesStore.getState().choice !== settings.choice) {
      startClock(settings.choice);
    }

    const opened = new PriceStream({
      address: streamAddress(settings),
      onQuotes: queue.add,
      onMarket: (market) => {
        useLivePricesStore.setState({ market });
      },
      onReconnect: () => {
        void queryClient.invalidateQueries({ queryKey: STOCK_LIST_KEY });
      },
      onConnection: (connection) => {
        useLivePricesStore.setState({ connection });
      },
    });

    function followDemoSettings(next: DemoSettings, previous: DemoSettings) {
      if (next.choice !== previous.choice) {
        queue.clear();
        startClock(next.choice);
        opened.restart(streamAddress(next), { clock: "moved" });
      } else if (streamAddress(next) !== streamAddress(previous)) {
        opened.restart(streamAddress(next), { clock: "kept" });
      }
    }

    const stopFollowing = useDemoSettings.subscribe(followDemoSettings);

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

export function useLatestQuote(listed: Quote) {
  const choice = useDemoSettings((settings) => settings.choice);
  const live = useLivePricesStore((state) =>
    state.choice === choice ? state.quotes[listed.symbol] : undefined,
  );

  return live !== undefined && live.time >= listed.time ? live : listed;
}

export function useMarketStatus() {
  const choice = useDemoSettings((settings) => settings.choice);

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
