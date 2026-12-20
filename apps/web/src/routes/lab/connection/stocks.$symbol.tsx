import { createFileRoute } from "@tanstack/react-router";
import { ConnectionStockScreen } from "@/routes/lab/-connection/connection-screens.tsx";

export const Route = createFileRoute("/lab/connection/stocks/$symbol")({
  component: ConnectionStockScreen,
});
