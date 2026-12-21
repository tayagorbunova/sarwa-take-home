import {
  STOCK_PATH,
  STOCKS_PATH,
  type StockList,
  type StockReply,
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
import { checkResponse, NotFoundError, stockPath } from "./api.ts";
import { demoRequest, useDemoChoice } from "./demo/demo-options.ts";
import { recordServerTime, serverNow } from "./server-clock.ts";

const QUARTER_HOUR_MS = 15 * 60 * 1000;

export const STOCKS_KEY = ["stocks"];

async function fetchTimed<Reply extends { time: number }>(
  path: string,
  params: Readonly<Record<string, string>> = {},
): Promise<Reply> {
  const request = demoRequest(path, params);
  const sentAt = performance.now();
  const response = await fetch(request.address);
  const roundTrip = performance.now() - sentAt;
  const receivedAt = Date.now();

  checkResponse(path, response);

  const reply = (await response.json()) as Reply;

  recordServerTime({ serverTime: reply.time - request.clockOffset, roundTrip, receivedAt });

  return reply;
}

function untilNextQuarterHour() {
  return QUARTER_HOUR_MS - (serverNow() % QUARTER_HOUR_MS);
}

type StockPages = InfiniteData<StockList, string | null>;

export type LoadedList = Pick<StockList, "stocks" | "total" | "time">;

const FIRST_PAGE: string | null = null;

function pagesKey(choice: number) {
  return [...STOCKS_KEY, choice, "list"];
}

function starredKey(choice: number) {
  return [...STOCKS_KEY, choice, "starred"];
}

function isForChoice(query: { queryKey: readonly unknown[] } | undefined, choice: number) {
  return query?.queryKey[1] === choice;
}

function pageParams(query: string, cursor: string | null): Record<string, string> {
  return cursor === null ? { query } : { query, cursor };
}

function stockPagesQuery(choice: number, query: string) {
  return infiniteQueryOptions({
    queryKey: [...pagesKey(choice), query],
    queryFn: ({ pageParam }) => fetchTimed<StockList>(STOCKS_PATH, pageParams(query, pageParam)),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (page) => page.nextCursor,
    refetchInterval: untilNextQuarterHour,
  });
}

function starredQuery(choice: number, symbols: string[]) {
  return queryOptions({
    queryKey: [...starredKey(choice), symbols],
    queryFn: () => fetchTimed<StockList>(STOCKS_PATH, { symbols: symbolsParam(symbols) }),
    refetchInterval: untilNextQuarterHour,
    enabled: symbols.length > 0,
    placeholderData: (previous, previousQuery) =>
      isForChoice(previousQuery, choice) ? previous : undefined,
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

function loadedStock(queryClient: QueryClient, choice: number, symbol: string) {
  const pages = queryClient
    .getQueriesData<StockPages>({ queryKey: pagesKey(choice) })
    .flatMap(([, data]) => data?.pages ?? []);
  const starred = queryClient
    .getQueriesData<StockList>({ queryKey: starredKey(choice) })
    .flatMap(([, list]) => list ?? []);

  return [...pages, ...starred]
    .flatMap((list) => list.stocks.map((stock): StockReply => ({ time: list.time, stock })))
    .find((reply) => reply.stock.symbol === symbol);
}

export function useStockPages(query: string) {
  const choice = useDemoChoice();

  return useInfiniteQuery({
    ...stockPagesQuery(choice, query),
    placeholderData: (previous, previousQuery) =>
      isForChoice(previousQuery, choice) ? previous : undefined,
    select: loadedList,
  });
}

export function useStockList<Selected>(select: (list: LoadedList) => Selected) {
  return useInfiniteQuery({
    ...stockPagesQuery(useDemoChoice(), ""),
    select: (data) => select(loadedList(data)),
  });
}

export function useHasStockList() {
  const loaded = useInfiniteQuery({
    ...stockPagesQuery(useDemoChoice(), ""),
    enabled: false,
    select: () => true,
  });

  return loaded.data === true;
}

export function useStarredStocks(watchlist: ReadonlySet<string>) {
  const symbols = [...watchlist].toSorted();

  return useQuery({
    ...starredQuery(useDemoChoice(), symbols),
    select: (list) => list.stocks.filter((stock) => watchlist.has(stock.symbol)),
  });
}

async function fetchStock(symbol: string) {
  if (!symbolSchema.safeParse(symbol).success) {
    throw new NotFoundError(`${symbol} isn't a stock symbol`);
  }

  return fetchTimed<StockReply>(stockPath(STOCK_PATH, symbol));
}

function stockQuery(queryClient: QueryClient, choice: number, symbol: string | undefined) {
  return queryOptions({
    queryKey: [...STOCKS_KEY, choice, symbol],
    queryFn: symbol === undefined ? skipToken : () => fetchStock(symbol),
    initialData: () =>
      symbol === undefined ? undefined : loadedStock(queryClient, choice, symbol),
  });
}

export function useStock(symbol: string) {
  return useQuery({
    ...stockQuery(useQueryClient(), useDemoChoice(), symbol),
    select: (reply) => reply.stock,
  });
}

export function useStockTime(symbol: string | undefined) {
  return useQuery({
    ...stockQuery(useQueryClient(), useDemoChoice(), symbol),
    enabled: false,
    select: (reply) => reply.time,
  }).data;
}
