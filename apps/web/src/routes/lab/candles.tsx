import { createFileRoute } from "@tanstack/react-router";
import { CandlesLab } from "./-candles/candles-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/candles")({
  validateSearch: validateLabSearch,
  component: CandlesLab,
});
