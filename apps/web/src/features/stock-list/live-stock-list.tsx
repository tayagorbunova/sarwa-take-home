import type { Stock } from "@sarwa-take-home/contracts";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { useIsDisconnected } from "@/market/live-prices.ts";
import { useStockList } from "@/market/stock-list.ts";
import { type ListStatus, StockList } from "./stock-list.tsx";

function statusOf(stocks: UseQueryResult<Stock[]>, isDisconnected: boolean): ListStatus {
  if (stocks.data !== undefined) {
    return { kind: "ready", stocks: stocks.data, isFrozen: isDisconnected };
  }

  if (stocks.isError && !stocks.isFetching) {
    return { kind: "failed" };
  }

  return { kind: "loading" };
}

export function LiveStockList() {
  const stocks = useStockList((list) => list.stocks);
  const isDisconnected = useIsDisconnected();
  const [query, setQuery] = useState("");

  return (
    <StockList
      status={statusOf(stocks, isDisconnected)}
      query={query}
      onQueryChange={setQuery}
      onRetry={() => void stocks.refetch()}
    />
  );
}
