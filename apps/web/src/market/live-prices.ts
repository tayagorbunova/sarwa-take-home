import {
  type DayStatistics,
  type MarketStatus,
  type Quote,
  type RegularSession,
  STREAM_CHANNELS,
  STREAM_PATH,
  type Trade,
} from "@sarwa-take-home/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { create } from "zustand";
import { apiAddress } from "./api.ts";
import { currentClockVersion, onDemoChange, useClockVersion } from "./demo/demo-options.ts";
import { type Connection, PriceStream } from "./price-stream.ts";
import { STOCKS_KEY, useStock, useStockListTime, useStockTime } from "./stocks.ts";
import { isSubscribed, onSubscriptionChange, subscribedSymbols } from "./stream-subscriptions.ts";

type LivePrices = {
  clockVersion: number;
  trades: Partial<Record<string, Trade>>;
  dayStatistics: Partial<Record<string, RegularSession>>;
  market: MarketStatus | undefined;
  connection: Connection;
};

const useLivePricesStore = create<LivePrices>()(() => ({
  clockVersion: 0,
  trades: {},
  dayStatistics: {},
  market: undefined,
  connection: { kind: "live" },
}));

function clearPrices(clockVersion: number) {
  useLivePricesStore.setState({ clockVersion, trades: {}, dayStatistics: {}, market: undefined });
}

function keepDayStatistics(statistics: DayStatistics[]) {
  const received = Object.fromEntries(
    statistics
      .filter((item) => isSubscribed("day-statistics", item.symbol))
      .map((item) => [item.symbol, item.regularSession]),
  );

  useLivePricesStore.setState((state) => ({
    dayStatistics: { ...state.dayStatistics, ...received },
  }));
}

function forgetDayStatistics(symbols: string[]) {
  if (symbols.length === 0) {
    return;
  }

  useLivePricesStore.setState((state) => ({
    dayStatistics: Object.fromEntries(
      Object.entries(state.dayStatistics).filter(([symbol]) => !symbols.includes(symbol)),
    ),
  }));
}

function createFrameQueue() {
  let queued = new Map<string, Trade>();
  let frame: number | undefined;

  function apply() {
    const trades = Object.fromEntries(queued);

    queued = new Map();
    frame = undefined;
    useLivePricesStore.setState((state) => ({ trades: { ...state.trades, ...trades } }));
  }

  function add(trades: Trade[]) {
    for (const trade of trades) {
      queued.set(trade.symbol, trade);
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

export function usePriceStream() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const queue = createFrameQueue();
    const clockVersion = currentClockVersion();

    if (useLivePricesStore.getState().clockVersion !== clockVersion) {
      clearPrices(clockVersion);
    }

    const opened = new PriceStream({
      address: apiAddress(STREAM_PATH),
      onTrades: queue.add,
      onDayStatistics: keepDayStatistics,
      onMarket: (market) => {
        const previous = useLivePricesStore.getState().market;

        useLivePricesStore.setState({ market });

        if (previous !== undefined && previous.state !== market.state) {
          void queryClient.invalidateQueries({ queryKey: STOCKS_KEY });
        }
      },
      onReconnect: () => {
        void queryClient.invalidateQueries({ queryKey: STOCKS_KEY }, { cancelRefetch: false });
      },
      onConnection: (connection) => {
        useLivePricesStore.setState({ connection });
      },
    });

    for (const channel of STREAM_CHANNELS) {
      opened.subscribe(channel, subscribedSymbols(channel));
    }

    const stopWatchingSubscriptions = onSubscriptionChange(({ channel, added, removed }) => {
      opened.subscribe(channel, added);
      opened.unsubscribe(channel, removed);

      if (channel === "day-statistics") {
        forgetDayStatistics(removed);
      }
    });

    const stopWatchingDemo = onDemoChange((change) => {
      if (change.kind === "clock-moved") {
        queue.clear();
        clearPrices(change.clockVersion);
        opened.restart(apiAddress(STREAM_PATH), { clock: "moved" });
      } else {
        opened.restart(apiAddress(STREAM_PATH), { clock: "kept" });
      }
    });

    return () => {
      stopWatchingDemo();
      stopWatchingSubscriptions();
      queue.clear();
      opened.close();
      useLivePricesStore.setState({ connection: { kind: "live" } });
    };
  }, [queryClient]);
}

function withTrade(quote: Quote, trade: Trade | undefined): Quote {
  return trade !== undefined && trade.time >= quote.time ? { ...quote, ...trade } : quote;
}

export function useLiveTrade(symbol: string) {
  const clockVersion = useClockVersion();

  return useLivePricesStore((state) =>
    state.clockVersion === clockVersion ? state.trades[symbol] : undefined,
  );
}

function useLiveDayStatistics(symbol: string) {
  const clockVersion = useClockVersion();

  return useLivePricesStore((state) =>
    state.clockVersion === clockVersion ? state.dayStatistics[symbol] : undefined,
  );
}

export function useLatestQuote(listed: Quote) {
  return withTrade(listed, useLiveTrade(listed.symbol));
}

export function useQuote(symbol: string) {
  const fetched = useStock(symbol).data?.quote;
  const trade = useLiveTrade(symbol);
  const regularSession = useLiveDayStatistics(symbol);

  if (fetched === undefined) {
    return undefined;
  }

  const latest = withTrade(fetched, trade);

  return regularSession === undefined ? latest : { ...latest, regularSession };
}

export function useMarketStatus() {
  const clockVersion = useClockVersion();

  return useLivePricesStore((state) =>
    state.clockVersion === clockVersion ? state.market : undefined,
  );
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

export type PageShown = {
  openSymbol: string | undefined;
  query: string;
};

function useShownTime({ openSymbol, query }: PageShown) {
  const listTime = useStockListTime(query.trim());
  const stockTime = useStockTime(openSymbol);

  return openSymbol === undefined ? listTime : stockTime;
}

export function useConnection(page: PageShown): Connection {
  const connection = useLivePricesStore((state) => state.connection);
  const shownTime = useShownTime(page);

  if (connection.kind === "live" || connection.kind === "back" || connection.kind === "late") {
    return connection;
  }

  return { ...connection, asOf: laterOf(connection.asOf, shownTime) };
}
