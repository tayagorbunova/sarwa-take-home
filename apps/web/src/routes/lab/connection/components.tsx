import { createFileRoute } from "@tanstack/react-router";
import { ComponentsPlaceholder } from "@/routes/lab/-layout/section-placeholder.tsx";

export const Route = createFileRoute("/lab/connection/components")({
  component: ComponentsPlaceholder,
});
