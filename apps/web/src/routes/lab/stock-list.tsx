import { createFileRoute } from "@tanstack/react-router";
import { StockListLab } from "./-stock-list/stock-list-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/stock-list")({
  validateSearch: validateLabSearch,
  component: StockListLab,
});
