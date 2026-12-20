import type { MarketStatus, Quote, StockList } from "@sarwa-take-home/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import { type Connection, PriceStream } from "./price-stream.ts";
import { stockListQuery } from "./stock-list.ts";

type LivePrices = {
  quotes: Partial<Record<string, Quote>>;
  market: MarketStatus | undefined;
  connection: Connection;
};

const useLivePricesStore = create<LivePrices>()(() => ({
  quotes: {},
  market: undefined,
  connection: { kind: "live" },
}));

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

  function cancel() {
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
    }
  }

  return { add, cancel };
}

export function useLivePrices() {
  const queryClient = useQueryClient();
  const symbols = useQuery({ ...stockListQuery, select: listedSymbols }).data;
  const stream = useRef<PriceStream>(null);

  useEffect(() => {
    const queue = createFrameQueue();
    const opened = new PriceStream({
      onQuotes: queue.add,
      onMarket: (market) => {
        useLivePricesStore.setState({ market });
      },
      onReconnect: () => {
        void queryClient.invalidateQueries({ queryKey: stockListQuery.queryKey });
      },
      onConnection: (connection) => {
        useLivePricesStore.setState({ connection });
      },
    });

    stream.current = opened;

    return () => {
      queue.cancel();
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
  const live = useLivePricesStore((state) => state.quotes[listed.symbol]);

  return live !== undefined && live.time >= listed.time ? live : listed;
}

export function useMarketStatus() {
  return useLivePricesStore((state) => state.market);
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
  const listTime = useQuery({ ...stockListQuery, select: (list) => list.time }).data;

  if (connection.kind === "live" || connection.kind === "back") {
    return connection;
  }

  return { ...connection, asOf: laterOf(connection.asOf, listTime) };
}
