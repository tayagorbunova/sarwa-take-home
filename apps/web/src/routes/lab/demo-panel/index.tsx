import { createFileRoute } from "@tanstack/react-router";
import { DemoListScreen } from "@/routes/lab/-demo-panel/demo-screens.tsx";

export const Route = createFileRoute("/lab/demo-panel/")({
  component: DemoListScreen,
});
