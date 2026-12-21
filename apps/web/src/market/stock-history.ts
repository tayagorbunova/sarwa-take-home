import {
  CANDLES_PATH,
  type CandleHistory,
  HISTORY_PATH,
  type Period,
  type PriceHistory,
  type Quote,
  STATISTICS_PATH,
  type Statistics,
} from "@sarwa-take-home/contracts";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";
import { getJson, stockPath } from "./api.ts";
import { useLiveQuote } from "./live-prices.ts";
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
import { STOCK_LIST_KEY } from "./stock-list.ts";

const AHEAD: Boundary = { kind: "ahead" };

export function historyQuery(choice: number, symbol: string, period: Period) {
  return queryOptions({
    queryKey: [...STOCK_LIST_KEY, choice, symbol, "history", period],
    queryFn: async ({ client, queryKey }) => {
      const fresh = await getJson<PriceHistory>(stockPath(HISTORY_PATH, symbol), { period });

      return loadedHistory(fresh, client.getQueryData<LoadedHistory>(queryKey));
    },
  });
}

export function candlesQuery(choice: number, symbol: string, period: Period) {
  return queryOptions({
    queryKey: [...STOCK_LIST_KEY, choice, symbol, "candles", period],
    queryFn: () => getJson<CandleHistory>(stockPath(CANDLES_PATH, symbol), { period }),
  });
}

export function statisticsQuery(choice: number, symbol: string) {
  return queryOptions({
    queryKey: [...STOCK_LIST_KEY, choice, symbol, "statistics"],
    queryFn: () => getJson<Statistics>(stockPath(STATISTICS_PATH, symbol)),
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
  quote: Quote | undefined;
  update: (data: Data, quote: Quote) => Data;
};

function useLiveUpdates<Data>({ queryKey, data, quote, update }: LiveUpdates<Data>) {
  const queryClient = useQueryClient();
  const apply = useEffectEvent((loaded: Data, latest: Quote) => {
    const updated = update(loaded, latest);

    if (updated !== loaded) {
      queryClient.setQueryData<Data>(queryKey, updated);
    }
  });

  useEffect(() => {
    if (data !== undefined && quote !== undefined) {
      apply(data, quote);
    }
  }, [data, quote]);
}

type ChartQueryOptions = {
  enabled: boolean;
};

export function useLiveHistory(symbol: string, period: Period, { enabled }: ChartQueryOptions) {
  const options = historyQuery(useDemoChoice(), symbol, period);
  const query = useQuery({ ...options, enabled });
  const quote = useLiveQuote(symbol);
  useLiveUpdates({ queryKey: options.queryKey, data: query.data, quote, update: withLiveTip });
  useFetchOncePast(enabled && query.data ? historyBoundary(query.data) : AHEAD, query.refetch);

  return { status: query.status, history: query.data, refetch: query.refetch };
}

export function useLiveCandles(symbol: string, period: Period, { enabled }: ChartQueryOptions) {
  const options = candlesQuery(useDemoChoice(), symbol, period);
  const query = useQuery({ ...options, enabled });
  const quote = useLiveQuote(symbol);

  useLiveUpdates({ queryKey: options.queryKey, data: query.data, quote, update: withLiveCandle });
  useFetchOncePast(
    enabled && query.data ? candlesBoundary(query.data, quote) : AHEAD,
    query.refetch,
  );

  return { status: query.status, candles: query.data, refetch: query.refetch };
}
