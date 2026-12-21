import { createFileRoute } from "@tanstack/react-router";
import type { ListView } from "@/features/stock-list";
import { watchlistQuery } from "@/market/watchlist/watchlist.ts";
import { AppPage } from "./-app/app-page.tsx";

type AppSearch = {
  list?: Exclude<ListView, "all">;
};

function validateSearch(search: Record<string, unknown>): AppSearch {
  return search.list === "watchlist" ? { list: "watchlist" } : {};
}

export const Route = createFileRoute("/_frame/_live/")({
  validateSearch,
  loader: ({ context }) => context.queryClient.query(watchlistQuery).catch(() => undefined),
  component: AppPage,
});
