import type { Stock } from "@sarwa-take-home/contracts";
import { StarIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useIsDisconnected } from "@/market/live-prices.ts";
import { stockListQuery } from "@/market/stock-list.ts";
import { useStar, useUnstar, useWatchlist } from "@/market/watchlist/watchlist.ts";
import { m } from "@/paraglide/messages.js";
import { useActionToast } from "@/ui/toast/toast.tsx";
import { type ListStatus, type ListView, StockList } from "./stock-list.tsx";

const NO_STARS: ReadonlySet<string> = new Set();

function statusOf(stocks: UseQueryResult<Stock[]>, isDisconnected: boolean): ListStatus {
  if (stocks.data !== undefined) {
    return { kind: "ready", stocks: stocks.data, isFrozen: isDisconnected };
  }

  if (stocks.isError && !stocks.isFetching) {
    return { kind: "failed" };
  }

  return { kind: "loading" };
}

type LiveStockListProps = {
  view: ListView;
  onViewChange: (view: ListView) => void;
};

export function LiveStockList({ view, onViewChange }: LiveStockListProps) {
  const stocks = useQuery({ ...stockListQuery, select: (list) => list.stocks });
  const watchlist = useWatchlist();
  const isDisconnected = useIsDisconnected();
  const [query, setQuery] = useState("");
  const showActionToast = useActionToast();

  function nameOf(symbol: string) {
    return stocks.data?.find((stock) => stock.symbol === symbol)?.name ?? symbol;
  }

  function showFailedSave(symbol: string, retry: (symbol: string) => void) {
    showActionToast({
      icon: WarningCircleIcon,
      title: m.watchlist_save_failed(),
      description: nameOf(symbol),
      actionLabel: m.watchlist_try_again(),
      onAction: () => retry(symbol),
    });
  }

  const star = useStar({ onFailedSave: (symbol) => showFailedSave(symbol, star) });
  const unstar = useUnstar({ onFailedSave: (symbol) => showFailedSave(symbol, unstar) });

  function unstarWithUndo(stock: Stock) {
    unstar(stock.symbol);
    showActionToast({
      icon: StarIcon,
      title: m.watchlist_removed(),
      description: stock.name,
      actionLabel: m.watchlist_undo(),
      onAction: () => star(stock.symbol),
    });
  }

  return (
    <StockList
      status={statusOf(stocks, isDisconnected)}
      view={view}
      onViewChange={onViewChange}
      watchlist={watchlist.data ?? NO_STARS}
      onStar={(stock) => star(stock.symbol)}
      onUnstar={unstarWithUndo}
      query={query}
      onQueryChange={setQuery}
      onRetry={() => void stocks.refetch()}
    />
  );
}
