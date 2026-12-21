import {
  CANDLES_PATH,
  candleHistorySchema,
  HISTORY_PATH,
  type Period,
  priceHistorySchema,
  type Trade,
  STATISTICS_PATH,
  statisticsSchema,
} from "@sarwa-take-home/contracts";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";
import { getReply, stockPath } from "./api.ts";
import { useLiveTrade } from "./live-prices.ts";
import {
  type Boundary,
  candlesBoundary,
  historyBoundary,
  type LoadedHistory,
  loadedHistory,
  withLiveCandle,
  withLiveTip,
} from "./live-tip.ts";
import { useDemoChoice } from "./demo/demo-options.ts";
import { STOCKS_KEY } from "./stock-list.ts";

const AHEAD: Boundary = { kind: "ahead" };

function historyQuery(choice: number, symbol: string, period: Period) {
  return queryOptions({
    queryKey: [...STOCKS_KEY, choice, symbol, "history", period],
    queryFn: async ({ client, queryKey }) => {
      const fresh = await getReply(stockPath(HISTORY_PATH, symbol), priceHistorySchema, {
        period,
      });

      return loadedHistory(fresh, client.getQueryData<LoadedHistory>(queryKey));
    },
  });
}

function candlesQuery(choice: number, symbol: string, period: Period) {
  return queryOptions({
    queryKey: [...STOCKS_KEY, choice, symbol, "candles", period],
    queryFn: () => getReply(stockPath(CANDLES_PATH, symbol), candleHistorySchema, { period }),
  });
}

export function statisticsQuery(choice: number, symbol: string) {
  return queryOptions({
    queryKey: [...STOCKS_KEY, choice, symbol, "statistics"],
    queryFn: () => getReply(stockPath(STATISTICS_PATH, symbol), statisticsSchema),
  });
}

function useFetchOncePast(boundary: Boundary, fetchAgain: () => unknown) {
  const fetchedFor = useRef<Boundary>(AHEAD);
  const fetchLatest = useEffectEvent(() => {
    void fetchAgain();
  });

  useEffect(() => {
    const fetched = fetchedFor.current;

    if (boundary.kind === "passed" && (fetched.kind === "ahead" || fetched.at !== boundary.at)) {
      fetchedFor.current = boundary;
      fetchLatest();
    }
  }, [boundary]);
}

type LiveUpdates<Data> = {
  queryKey: readonly unknown[];
  data: Data | undefined;
  trade: Trade | undefined;
  update: (data: Data, trade: Trade) => Data;
};

function useLiveUpdates<Data>({ queryKey, data, trade, update }: LiveUpdates<Data>) {
  const queryClient = useQueryClient();
  const apply = useEffectEvent((loaded: Data, latest: Trade) => {
    const updated = update(loaded, latest);

    if (updated !== loaded) {
      queryClient.setQueryData<Data>(queryKey, updated);
    }
  });

  useEffect(() => {
    if (data !== undefined && trade !== undefined) {
      apply(data, trade);
    }
  }, [data, trade]);
}

type ChartQueryOptions = {
  enabled: boolean;
};

export function useLiveHistory(symbol: string, period: Period, { enabled }: ChartQueryOptions) {
  const options = historyQuery(useDemoChoice(), symbol, period);
  const query = useQuery({ ...options, enabled });
  const trade = useLiveTrade(symbol);
  useLiveUpdates({ queryKey: options.queryKey, data: query.data, trade, update: withLiveTip });
  useFetchOncePast(enabled && query.data ? historyBoundary(query.data) : AHEAD, query.refetch);

  return { status: query.status, history: query.data, refetch: query.refetch };
}

export function useLiveCandles(symbol: string, period: Period, { enabled }: ChartQueryOptions) {
  const options = candlesQuery(useDemoChoice(), symbol, period);
  const query = useQuery({ ...options, enabled });
  const trade = useLiveTrade(symbol);

  useLiveUpdates({ queryKey: options.queryKey, data: query.data, trade, update: withLiveCandle });
  useFetchOncePast(
    enabled && query.data ? candlesBoundary(query.data, trade) : AHEAD,
    query.refetch,
  );

  return { status: query.status, candles: query.data, refetch: query.refetch };
}
