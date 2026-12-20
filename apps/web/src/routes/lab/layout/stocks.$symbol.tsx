import { createFileRoute } from "@tanstack/react-router";
import { StockScreen } from "@/routes/lab/-layout/app-screen.tsx";

export const Route = createFileRoute("/lab/layout/stocks/$symbol")({
  component: StockScreen,
});
