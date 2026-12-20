import { createFileRoute } from "@tanstack/react-router";
import { ListScreen } from "@/routes/lab/-layout/app-screen.tsx";

export const Route = createFileRoute("/lab/candles/")({
  component: ListScreen,
});
