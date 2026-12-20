import { createFileRoute } from "@tanstack/react-router";
import { DocsPlaceholder } from "@/routes/lab/-layout/section-placeholder.tsx";

export const Route = createFileRoute("/lab/demo-panel/docs")({
  component: DocsPlaceholder,
});
