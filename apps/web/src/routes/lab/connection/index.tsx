import { createFileRoute } from "@tanstack/react-router";
import { ConnectionListScreen } from "@/routes/lab/-connection/connection-screens.tsx";

export const Route = createFileRoute("/lab/connection/")({
  component: ConnectionListScreen,
});
