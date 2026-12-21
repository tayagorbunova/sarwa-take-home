import type { Quote, Statistics, Stock } from "@sarwa-take-home/contracts";
import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { useDemoChoice } from "@/market/demo/demo-options.ts";
import { useQuote } from "@/market/live-prices.ts";
import { statisticsQuery } from "@/market/stock-history.ts";
import { useStock } from "@/market/stock-list.ts";
import { useCurrentMinute } from "@/market/use-current-minute.ts";
import { keyNumbers } from "./key-numbers.ts";
import { KeyStatistics, type KeyStatisticsStatus } from "./key-statistics.tsx";

type LiveKeyStatisticsProps = {
  symbol: string;
};

function hasFailed(query: UseQueryResult) {
  return query.isError && !query.isFetching;
}

function statusOf(
  statistics: UseQueryResult<Statistics>,
  stock: UseQueryResult<Stock>,
  quote: Quote | undefined,
): KeyStatisticsStatus {
  if (statistics.data !== undefined && quote !== undefined) {
    return { kind: "ready", numbers: keyNumbers(quote, statistics.data) };
  }

  if (hasFailed(statistics) || hasFailed(stock)) {
    return { kind: "failed" };
  }

  return { kind: "loading" };
}

export function LiveKeyStatistics({ symbol }: LiveKeyStatisticsProps) {
  const statistics = useQuery(statisticsQuery(useDemoChoice(), symbol));
  const stock = useStock(symbol);
  const quote = useQuote(symbol);
  const now = useCurrentMinute();

  function retry() {
    for (const query of [statistics, stock]) {
      if (query.isError) {
        void query.refetch();
      }
    }
  }

  return <KeyStatistics status={statusOf(statistics, stock, quote)} now={now} onRetry={retry} />;
}
