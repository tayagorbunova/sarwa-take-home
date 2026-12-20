import { createFileRoute } from "@tanstack/react-router";
import { DocsPlaceholder } from "@/routes/lab/-layout/section-placeholder.tsx";

export const Route = createFileRoute("/lab/layout/docs")({
  component: DocsPlaceholder,
});
