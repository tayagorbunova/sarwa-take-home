import { createFileRoute } from "@tanstack/react-router";
import { CandleStockScreen } from "@/routes/lab/-candles/candle-screen.tsx";

export const Route = createFileRoute("/lab/candles/stocks/$symbol")({
  component: CandleStockScreen,
});
