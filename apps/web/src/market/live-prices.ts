import {
  type DayStatistics,
  type MarketStatus,
  type Quote,
  type RegularSession,
  STREAM_CHANNELS,
  STREAM_PATH,
  type StreamChannel,
  type Trade,
} from "@sarwa-take-home/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { create } from "zustand";
import {
  currentDemoChoice,
  demoRequest,
  onDemoChange,
  useDemoChoice,
} from "./demo/demo-options.ts";
import { followedSymbols, isFollowed, onFollowedChange } from "./followed-stocks.ts";
import { type Connection, PriceStream } from "./price-stream.ts";
import { STOCKS_KEY, useStock, useStockList, useStockTime } from "./stock-list.ts";

type LivePrices = {
  choice: number;
  trades: Partial<Record<string, Trade>>;
  dayStatistics: Partial<Record<string, RegularSession>>;
  market: MarketStatus | undefined;
  connection: Connection;
};

const useLivePricesStore = create<LivePrices>()(() => ({
  choice: 0,
  trades: {},
  dayStatistics: {},
  market: undefined,
  connection: { kind: "live" },
}));

const UNSUBSCRIBE_DELAY_MS = 1000;

type Unfollowed = { channel: StreamChannel; symbol: string };

function streamAddress() {
  return demoRequest(STREAM_PATH).address;
}

function startClock(choice: number) {
  useLivePricesStore.setState({ choice, trades: {}, dayStatistics: {}, market: undefined });
}

function keepDayStatistics(statistics: DayStatistics[]) {
  const received = Object.fromEntries(
    statistics
      .filter((item) => isFollowed("day-statistics", item.symbol))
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

function createUnsubscribeQueue(unsubscribe: (unfollowed: Unfollowed[]) => void) {
  let queued: Unfollowed[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  function flush() {
    const unfollowed = queued;

    queued = [];
    timer = undefined;
    unsubscribe(unfollowed);
  }

  function add(unfollowed: Unfollowed) {
    queued.push(unfollowed);
    timer ??= setTimeout(flush, UNSUBSCRIBE_DELAY_MS);
  }

  function clear() {
    clearTimeout(timer);
    queued = [];
    timer = undefined;
  }

  return { add, clear };
}

export function useLivePrices() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const queue = createFrameQueue();
    const choice = currentDemoChoice();

    if (useLivePricesStore.getState().choice !== choice) {
      startClock(choice);
    }

    const opened = new PriceStream({
      address: streamAddress(),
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

    function unsubscribe(unfollowed: Unfollowed[]) {
      for (const channel of STREAM_CHANNELS) {
        const symbols = unfollowed
          .filter((item) => item.channel === channel && !isFollowed(channel, item.symbol))
          .map((item) => item.symbol);

        opened.unsubscribe(channel, [...new Set(symbols)]);

        if (channel === "day-statistics") {
          forgetDayStatistics(symbols);
        }
      }
    }

    const unsubscribeQueue = createUnsubscribeQueue(unsubscribe);

    for (const channel of STREAM_CHANNELS) {
      opened.subscribe(channel, followedSymbols(channel));
    }

    const stopWatchingFollowed = onFollowedChange(({ channel, added, removed }) => {
      opened.subscribe(channel, added);

      for (const symbol of removed) {
        unsubscribeQueue.add({ channel, symbol });
      }
    });

    const stopWatchingDemo = onDemoChange((change) => {
      if (change.kind === "clock-moved") {
        queue.clear();
        startClock(change.choice);
        opened.restart(streamAddress(), { clock: "moved" });
      } else {
        opened.restart(streamAddress(), { clock: "kept" });
      }
    });

    return () => {
      stopWatchingDemo();
      stopWatchingFollowed();
      unsubscribeQueue.clear();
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
  const choice = useDemoChoice();

  return useLivePricesStore((state) =>
    state.choice === choice ? state.trades[symbol] : undefined,
  );
}

function useLiveDayStatistics(symbol: string) {
  const choice = useDemoChoice();

  return useLivePricesStore((state) =>
    state.choice === choice ? state.dayStatistics[symbol] : undefined,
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

function useShownTime(openSymbol: string | undefined) {
  const listTime = useStockList((list) => list.time).data;
  const stockTime = useStockTime(openSymbol);

  return openSymbol === undefined ? listTime : stockTime;
}

export function useConnection(openSymbol: string | undefined): Connection {
  const connection = useLivePricesStore((state) => state.connection);
  const shownTime = useShownTime(openSymbol);

  if (connection.kind === "live" || connection.kind === "back" || connection.kind === "late") {
    return connection;
  }

  return { ...connection, asOf: laterOf(connection.asOf, shownTime) };
}
