import { StockScreen } from "@/routes/lab/-layout/app-screen.tsx";
import { StockPane } from "@/routes/lab/-layout/stock-pane.tsx";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { useChartChoice } from "./candle-choice.ts";

type CandlePaneProps = {
  stock: MockStock;
};

function CandlePane({ stock }: CandlePaneProps) {
  const chart = useChartChoice();

  return <StockPane stock={stock} chart={chart} />;
}

export function CandleStockScreen() {
  return <StockScreen Pane={CandlePane} />;
}
