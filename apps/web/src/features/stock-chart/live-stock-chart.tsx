import type { Period, StockList } from "@sarwa-take-home/contracts";
import type { UseQueryResult } from "@tanstack/react-query";
import { useIsDisconnected, useQuote } from "@/market/live-prices.ts";
import { useLiveCandles, useLiveHistory } from "@/market/stock-history.ts";
import { useStockList } from "@/market/stock-list.ts";
import { useCurrentMinute } from "@/market/use-current-minute.ts";
import type { ChartData } from "./chart-view.tsx";
import { type ChartKind, type ChartStatus, StockChart } from "./stock-chart.tsx";

type LiveStockChartProps = {
  symbol: string;
  period: Period;
  onPeriodChange: (period: Period) => void;
  kind: ChartKind;
  onKindChange: (kind: ChartKind) => void;
};

type Loaded = {
  status: UseQueryResult["status"];
  data: ChartData | undefined;
  refetch: () => unknown;
};

function statusOf(loaded: Loaded): ChartStatus {
  if (loaded.data !== undefined) {
    return { kind: "ready", data: loaded.data };
  }

  return loaded.status === "error" ? { kind: "failed" } : { kind: "loading" };
}

function useChartData(symbol: string, period: Period, kind: ChartKind): Loaded {
  const line = useLiveHistory(symbol, period, { enabled: kind === "line" });
  const candles = useLiveCandles(symbol, period, { enabled: kind === "candles" });

  if (kind === "line") {
    return {
      status: line.status,
      data: line.history && { kind: "line", history: line.history },
      refetch: line.refetch,
    };
  }

  return {
    status: candles.status,
    data: candles.candles && { kind: "candles", candles: candles.candles },
    refetch: candles.refetch,
  };
}

export function LiveStockChart({ symbol, ...choice }: LiveStockChartProps) {
  const name = useStockList(
    (list: StockList) => list.stocks.find((stock) => stock.symbol === symbol)?.name,
  ).data;
  const quote = useQuote(symbol);
  const loaded = useChartData(symbol, choice.period, choice.kind);
  const isDisconnected = useIsDisconnected();
  const now = useCurrentMinute();

  return (
    <StockChart
      {...choice}
      name={name}
      quote={quote}
      status={statusOf(loaded)}
      now={now}
      isFrozen={isDisconnected && quote !== undefined}
      onRetry={() => void loaded.refetch()}
    />
  );
}
