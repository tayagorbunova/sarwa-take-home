import { periodSchema } from "@sarwa-take-home/contracts";
import { createFileRoute, redirect, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { CHART_KINDS } from "@/features/stock-chart";
import { StockPage } from "./-stock/stock-page.tsx";

const DEFAULT_SEARCH = { period: "1D", chart: "line" } as const;

const stockSearchSchema = z.object({
  period: periodSchema.default(DEFAULT_SEARCH.period).catch(DEFAULT_SEARCH.period),
  chart: z.enum(CHART_KINDS).default(DEFAULT_SEARCH.chart).catch(DEFAULT_SEARCH.chart),
});

export const Route = createFileRoute("/_frame/_live/stocks/$symbol")({
  beforeLoad: ({ params, search }) => {
    const symbol = params.symbol.toUpperCase();

    if (symbol !== params.symbol) {
      redirect({ to: "/stocks/$symbol", params: { symbol }, search, throw: true });
    }
  },
  validateSearch: stockSearchSchema,
  search: { middlewares: [stripSearchParams(DEFAULT_SEARCH)] },
  component: StockPage,
});
