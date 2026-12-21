import type { Stock } from "@sarwa-take-home/contracts";
import { StarIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { useIsDisconnected } from "@/market/live-prices.ts";
import { useStockList } from "@/market/stock-list.ts";
import { useStar, useUnstar, useWatchlist } from "@/market/watchlist/watchlist.ts";
import { m } from "@/paraglide/messages.js";
import { useActionToast } from "@/ui/toast/toast.tsx";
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
  const showActionToast = useActionToast();

  async function retryLoad() {
    setIsRetrying(true);
    await stocks.refetch();
    setIsRetrying(false);
  }

  function nameOf(symbol: string) {
    return stocks.data?.find((stock) => stock.symbol === symbol)?.name ?? symbol;
  }

  function showFailedSave(symbol: string, retry: (symbol: string) => void) {
    showActionToast({
      icon: WarningCircleIcon,
      title: m.watchlist_save_failed(),
      description: nameOf(symbol),
      actionLabel: m.try_again(),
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
      status={statusOf(stocks, isDisconnected, isRetrying)}
      view={view}
      onViewChange={onViewChange}
      rowLink={rowLink}
      returnedFrom={returnedFrom}
      watchlist={watchlist.data ?? NO_STARS}
      onStar={(stock) => star(stock.symbol)}
      onUnstar={unstarWithUndo}
      query={query}
      onQueryChange={onQueryChange}
      onRetry={() => void retryLoad()}
    />
  );
}
