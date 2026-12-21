import {
  CANDLES_PATH,
  candleHistorySchema,
  HISTORY_PATH,
  type Period,
  periodSchema,
  priceHistorySchema,
  type Trade,
} from "@sarwa-take-home/contracts";
import {
  noop,
  type QueryExecuteOptions,
  queryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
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
  withLivePoint,
} from "./live-history.ts";
import { useClockVersion } from "./demo/demo-options.ts";
import { STOCKS_KEY } from "./stocks.ts";

const AHEAD: Boundary = { kind: "ahead" };

function historyQuery(clockVersion: number, symbol: string, period: Period) {
  return queryOptions({
    queryKey: [...STOCKS_KEY, clockVersion, symbol, "history", period],
    queryFn: async ({ client, queryKey }) => {
      const fresh = await getReply(stockPath(HISTORY_PATH, symbol), priceHistorySchema, {
        period,
      });

      return loadedHistory(fresh, client.getQueryData<LoadedHistory>(queryKey));
    },
  });
}

function candlesQuery(clockVersion: number, symbol: string, period: Period) {
  return queryOptions({
    queryKey: [...STOCKS_KEY, clockVersion, symbol, "candles", period],
    queryFn: () => getReply(stockPath(CANDLES_PATH, symbol), candleHistorySchema, { period }),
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

type PeriodQuery<Data> = (
  clockVersion: number,
  symbol: string,
  period: Period,
) => QueryExecuteOptions<Data, Error, Data, Data, (string | number)[]>;

function usePrefetchPeriods<Data>(
  queryFor: PeriodQuery<Data>,
  symbol: string,
  { enabled }: ChartQueryOptions,
) {
  const queryClient = useQueryClient();
  const clockVersion = useClockVersion();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    for (const period of periodSchema.options) {
      queryClient
        .query({ ...queryFor(clockVersion, symbol, period), staleTime: "static" })
        .catch(noop);
    }
  }, [queryClient, queryFor, clockVersion, symbol, enabled]);
}

export function useLiveHistory(symbol: string, period: Period, { enabled }: ChartQueryOptions) {
  const options = historyQuery(useClockVersion(), symbol, period);
  const query = useQuery({ ...options, enabled });
  const trade = useLiveTrade(symbol);
  useLiveUpdates({ queryKey: options.queryKey, data: query.data, trade, update: withLivePoint });
  useFetchOncePast(enabled && query.data ? historyBoundary(query.data) : AHEAD, query.refetch);
  usePrefetchPeriods(historyQuery, symbol, { enabled: enabled && query.data !== undefined });

  return { status: query.status, history: query.data, refetch: query.refetch };
}

export function useLiveCandles(symbol: string, period: Period, { enabled }: ChartQueryOptions) {
  const options = candlesQuery(useClockVersion(), symbol, period);
  const query = useQuery({ ...options, enabled });
  const trade = useLiveTrade(symbol);

  useLiveUpdates({ queryKey: options.queryKey, data: query.data, trade, update: withLiveCandle });
  useFetchOncePast(
    enabled && query.data ? candlesBoundary(query.data, trade) : AHEAD,
    query.refetch,
  );
  usePrefetchPeriods(candlesQuery, symbol, { enabled: enabled && query.data !== undefined });

  return { status: query.status, history: query.data, refetch: query.refetch };
}
