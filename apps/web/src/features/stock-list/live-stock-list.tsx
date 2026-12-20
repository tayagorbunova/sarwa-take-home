import type { Stock } from "@sarwa-take-home/contracts";
import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { stockListQuery } from "@/market/stock-list.ts";
import { type ListStatus, StockList } from "./stock-list.tsx";

function statusOf(stocks: UseQueryResult<Stock[]>): ListStatus {
  if (stocks.data !== undefined) {
    return { kind: "ready", stocks: stocks.data };
  }

  if (stocks.isError && !stocks.isFetching) {
    return { kind: "failed" };
  }

  return { kind: "loading" };
}

export function LiveStockList() {
  const stocks = useQuery(stockListQuery);
  const [query, setQuery] = useState("");

  return (
    <StockList
      status={statusOf(stocks)}
      query={query}
      onQueryChange={setQuery}
      onRetry={() => void stocks.refetch()}
    />
  );
}
