import { createFileRoute } from "@tanstack/react-router";
import { MarketStatusLab } from "./-market-status/market-status-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/market-status")({
  validateSearch: validateLabSearch,
  component: MarketStatusLab,
});
