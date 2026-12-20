import { createFileRoute } from "@tanstack/react-router";
import { LayoutLab } from "./-layout/layout-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/layout")({
  validateSearch: validateLabSearch,
  component: LayoutLab,
});
