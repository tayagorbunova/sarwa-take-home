import type { Stock } from "@sarwa-take-home/contracts";
import { useDebouncedValue } from "@tanstack/react-pacer";
import { useState } from "react";
import { useIsDisconnected } from "@/market/live-prices.ts";
import { useStarredStocks, useStockList, useStockPages } from "@/market/stock-list.ts";
import { useStarActions } from "@/market/watchlist/star-actions.tsx";
import { useWatchlist } from "@/market/watchlist/watchlist.ts";
import { type ListStatus, type ListView, type MoreRows, StockList } from "./stock-list.tsx";
import type { RowLink } from "./stock-row.tsx";

const SEARCH_WAIT_MS = 250;

type Loaded = {
  stocks: Stock[] | undefined;
  total: number;
  hasStocks: boolean;
  more: MoreRows;
  isError: boolean;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
  loadMore: () => void;
};

type LiveStockListProps = {
  view: ListView;
  onViewChange: (view: ListView) => void;
  query: string;
  onQueryChange: (query: string) => void;
  rowLink: RowLink;
  returnedFrom?: string;
};

function matchesSearch(stock: Stock, query: string) {
  const text = query.toLowerCase();

  return stock.name.toLowerCase().includes(text) || stock.symbol.toLowerCase().startsWith(text);
}

function statusOf(loaded: Loaded, isDisconnected: boolean, isRetrying: boolean): ListStatus {
  if (loaded.stocks !== undefined) {
    return {
      kind: "ready",
      stocks: loaded.stocks,
      total: loaded.total,
      more: loaded.more,
      isFrozen: isDisconnected,
      isSearchable: loaded.hasStocks,
    };
  }

  if (isRetrying) {
    return { kind: "failed", isRetrying: true };
  }

  if (loaded.isError && !loaded.isFetching) {
    return { kind: "failed", isRetrying: false };
  }

  return { kind: "loading" };
}

function useAllStocks(query: string): Loaded {
  const [searched] = useDebouncedValue(query.trim(), { wait: SEARCH_WAIT_MS });
  const pages = useStockPages(searched);
  const unsearched = useStockList((list) => list.stocks.length > 0);
  const canLoadMore = pages.hasNextPage && !pages.isPlaceholderData;

  function moreRows(): MoreRows {
    if (pages.isFetchNextPageError) {
      return pages.isFetchingNextPage ? "retrying" : "failed";
    }

    return canLoadMore ? "loading" : "none";
  }

  return {
    stocks: pages.data?.stocks,
    total: pages.data?.total ?? 0,
    hasStocks: unsearched.data === true,
    more: moreRows(),
    isError: pages.isError,
    isFetching: pages.isFetching,
    refetch: pages.refetch,
    loadMore: () => {
      if (canLoadMore && !pages.isFetchingNextPage) {
        void pages.fetchNextPage();
      }
    },
  };
}

function useWatchedStocks(watchlist: ReadonlySet<string>, query: string): Loaded {
  const starred = useStarredStocks(watchlist);
  const text = query.trim();
  const stocks = starred.data?.filter((stock) => matchesSearch(stock, text));

  return {
    stocks,
    total: stocks?.length ?? 0,
    hasStocks: (starred.data?.length ?? 0) > 0,
    more: "none",
    isError: starred.isError,
    isFetching: starred.isFetching,
    refetch: starred.refetch,
    loadMore: () => {},
  };
}

export function LiveStockList({
  view,
  onViewChange,
  query,
  onQueryChange,
  rowLink,
  returnedFrom,
}: LiveStockListProps) {
  const watchlist = useWatchlist();
  const all = useAllStocks(query);
  const watched = useWatchedStocks(watchlist, query);
  const loaded = view === "watchlist" ? watched : all;
  const isDisconnected = useIsDisconnected();
  const [isRetrying, setIsRetrying] = useState(false);
  const stars = useStarActions();

  async function retryLoad() {
    setIsRetrying(true);
    await loaded.refetch();
    setIsRetrying(false);
  }

  return (
    <StockList
      status={statusOf(loaded, isDisconnected, isRetrying)}
      view={view}
      onViewChange={onViewChange}
      rowLink={rowLink}
      returnedFrom={returnedFrom}
      watchlist={watchlist}
      onStar={stars.star}
      onUnstar={stars.unstar}
      query={query}
      onQueryChange={onQueryChange}
      onRetry={() => void retryLoad()}
      onLoadMore={loaded.loadMore}
    />
  );
}
