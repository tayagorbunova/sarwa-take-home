import { createFileRoute } from "@tanstack/react-router";
import { DemoStockScreen } from "@/routes/lab/-demo-panel/demo-screens.tsx";

export const Route = createFileRoute("/lab/demo-panel/stocks/$symbol")({
  component: DemoStockScreen,
});
