import {
  STATISTICS_PATH,
  statisticsSchema,
  STOCK_PATH,
  STOCKS_PATH,
  type StockList,
  stockListSchema,
  type StockReply,
  stockReplySchema,
  symbolSchema,
  symbolsParam,
} from "@sarwa-take-home/contracts";
import {
  type InfiniteData,
  infiniteQueryOptions,
  type QueryClient,
  queryOptions,
  skipToken,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { z } from "zod";
import { apiAddress, getReply, NotFoundError, readReply, stockPath } from "./api.ts";
import { demoClockOffset, useClockVersion } from "./demo/demo-options.ts";
import { recordServerTime, serverNow } from "./server-clock.ts";

const QUARTER_HOUR_MS = 15 * 60 * 1000;

export const STOCKS_KEY = ["stocks"];

async function fetchTimed<Reply extends { time: number }>(
  path: string,
  schema: z.ZodType<Reply>,
  params: Readonly<Record<string, string>> = {},
) {
  const clockOffset = demoClockOffset();
  const sentAt = performance.now();
  const response = await fetch(apiAddress(path, params));
  const roundTrip = performance.now() - sentAt;
  const receivedAt = Date.now();

  const reply = await readReply(path, response, schema);

  recordServerTime({ serverTime: reply.time - clockOffset, roundTrip, receivedAt });

  return reply;
}

function untilNextQuarterHour() {
  return QUARTER_HOUR_MS - (serverNow() % QUARTER_HOUR_MS);
}

type StockPages = InfiniteData<StockList, string | null>;

type LoadedList = Pick<StockList, "stocks" | "total" | "time">;

const FIRST_PAGE: string | null = null;

function pagesKey(clockVersion: number) {
  return [...STOCKS_KEY, clockVersion, "list"];
}

function starredKey(clockVersion: number) {
  return [...STOCKS_KEY, clockVersion, "starred"];
}

function isSameClock(query: { queryKey: readonly unknown[] } | undefined, clockVersion: number) {
  return query?.queryKey[1] === clockVersion;
}

function pageParams(query: string, cursor: string | null): Record<string, string> {
  return cursor === null ? { query } : { query, cursor };
}

function stockPagesQuery(clockVersion: number, query: string) {
  return infiniteQueryOptions({
    queryKey: [...pagesKey(clockVersion), query],
    queryFn: ({ pageParam }) =>
      fetchTimed(STOCKS_PATH, stockListSchema, pageParams(query, pageParam)),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (page) => page.nextCursor,
    refetchInterval: untilNextQuarterHour,
    placeholderData: (previous, previousQuery) =>
      isSameClock(previousQuery, clockVersion) ? previous : undefined,
  });
}

function starredQuery(clockVersion: number, symbols: string[]) {
  return queryOptions({
    queryKey: [...starredKey(clockVersion), symbols],
    queryFn: () => fetchTimed(STOCKS_PATH, stockListSchema, { symbols: symbolsParam(symbols) }),
    refetchInterval: untilNextQuarterHour,
    enabled: symbols.length > 0,
    placeholderData: (previous, previousQuery) =>
      isSameClock(previousQuery, clockVersion) ? previous : undefined,
  });
}

function loadedList(data: StockPages): LoadedList {
  const last = data.pages.at(-1);

  return {
    stocks: data.pages.flatMap((page) => page.stocks),
    total: last?.total ?? 0,
    time: last?.time ?? 0,
  };
}

function loadedStock(queryClient: QueryClient, clockVersion: number, symbol: string) {
  const pages = queryClient
    .getQueriesData<StockPages>({ queryKey: pagesKey(clockVersion) })
    .flatMap(([, data]) => data?.pages ?? []);
  const starred = queryClient
    .getQueriesData<StockList>({ queryKey: starredKey(clockVersion) })
    .flatMap(([, list]) => list ?? []);

  return [...pages, ...starred]
    .flatMap((list) => list.stocks.map((stock): StockReply => ({ time: list.time, stock })))
    .find((reply) => reply.stock.symbol === symbol);
}

export function useStockPages(query: string) {
  return useInfiniteQuery({
    ...stockPagesQuery(useClockVersion(), query),
    select: loadedList,
  });
}

export function useStockListTime(query: string) {
  return useInfiniteQuery({
    ...stockPagesQuery(useClockVersion(), query),
    enabled: false,
    select: (data) => loadedList(data).time,
  }).data;
}

export function useStarredStocks(watchlist: ReadonlySet<string>) {
  const symbols = [...watchlist].toSorted();

  return useQuery({
    ...starredQuery(useClockVersion(), symbols),
    select: (list) => list.stocks.filter((stock) => watchlist.has(stock.symbol)),
  });
}

async function fetchStock(symbol: string) {
  if (!symbolSchema.safeParse(symbol).success) {
    throw new NotFoundError(`${symbol} isn't a stock symbol`);
  }

  return fetchTimed(stockPath(STOCK_PATH, symbol), stockReplySchema);
}

function stockQuery(queryClient: QueryClient, clockVersion: number, symbol: string | undefined) {
  return queryOptions({
    queryKey: [...STOCKS_KEY, clockVersion, symbol],
    queryFn: symbol === undefined ? skipToken : () => fetchStock(symbol),
    initialData: () =>
      symbol === undefined ? undefined : loadedStock(queryClient, clockVersion, symbol),
  });
}

export function useStock(symbol: string) {
  return useQuery({
    ...stockQuery(useQueryClient(), useClockVersion(), symbol),
    select: (reply) => reply.stock,
  });
}

export function useStockTime(symbol: string | undefined) {
  return useQuery({
    ...stockQuery(useQueryClient(), useClockVersion(), symbol),
    enabled: false,
    select: (reply) => reply.time,
  }).data;
}

export function useStatistics(symbol: string) {
  return useQuery({
    queryKey: [...STOCKS_KEY, useClockVersion(), symbol, "statistics"],
    queryFn: () => getReply(stockPath(STATISTICS_PATH, symbol), statisticsSchema),
  });
}
