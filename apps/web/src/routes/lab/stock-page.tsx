import { createFileRoute } from "@tanstack/react-router";
import { StockPageLab } from "./-stock-page/stock-page-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/stock-page")({
  validateSearch: validateLabSearch,
  component: StockPageLab,
});
