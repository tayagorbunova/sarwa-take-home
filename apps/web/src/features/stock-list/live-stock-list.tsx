import type { Stock } from "@sarwa-take-home/contracts";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { useIsDisconnected } from "@/market/live-prices.ts";
import { useStockList } from "@/market/stock-list.ts";
import { useStarActions } from "@/market/watchlist/star-actions.tsx";
import { useWatchlist } from "@/market/watchlist/watchlist.ts";
import { type ListStatus, type ListView, StockList } from "./stock-list.tsx";
import type { RowLink } from "./stock-row.tsx";

const NO_STARS: ReadonlySet<string> = new Set();

function statusOf(
  stocks: UseQueryResult<Stock[]>,
  isDisconnected: boolean,
  isRetrying: boolean,
): ListStatus {
  if (stocks.data !== undefined) {
    return { kind: "ready", stocks: stocks.data, isFrozen: isDisconnected };
  }

  if (isRetrying) {
    return { kind: "failed", isRetrying: true };
  }

  if (stocks.isError && !stocks.isFetching) {
    return { kind: "failed", isRetrying: false };
  }

  return { kind: "loading" };
}

type LiveStockListProps = {
  view: ListView;
  onViewChange: (view: ListView) => void;
  query: string;
  onQueryChange: (query: string) => void;
  rowLink: RowLink;
  returnedFrom?: string;
};

export function LiveStockList({
  view,
  onViewChange,
  query,
  onQueryChange,
  rowLink,
  returnedFrom,
}: LiveStockListProps) {
  const stocks = useStockList((list) => list.stocks);
  const watchlist = useWatchlist();
  const isDisconnected = useIsDisconnected();
  const [isRetrying, setIsRetrying] = useState(false);
  const stars = useStarActions();

  async function retryLoad() {
    setIsRetrying(true);
    await stocks.refetch();
    setIsRetrying(false);
  }

  return (
    <StockList
      status={statusOf(stocks, isDisconnected, isRetrying)}
      view={view}
      onViewChange={onViewChange}
      rowLink={rowLink}
      returnedFrom={returnedFrom}
      watchlist={watchlist.data ?? NO_STARS}
      onStar={stars.star}
      onUnstar={stars.unstar}
      query={query}
      onQueryChange={onQueryChange}
      onRetry={() => void retryLoad()}
    />
  );
}
