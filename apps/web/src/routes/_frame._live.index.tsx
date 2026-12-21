import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { LIST_VIEWS } from "@/features/stock-list";
import { watchlistQuery } from "@/market/watchlist/watchlist.ts";
import { AppPage } from "./-app/app-page.tsx";

const DEFAULT_SEARCH = { list: "all", q: "" } as const;

const appSearchSchema = z.object({
  list: z.enum(LIST_VIEWS).default(DEFAULT_SEARCH.list).catch(DEFAULT_SEARCH.list),
  q: z.string().default(DEFAULT_SEARCH.q).catch(DEFAULT_SEARCH.q),
});

export const Route = createFileRoute("/_frame/_live/")({
  validateSearch: appSearchSchema,
  search: { middlewares: [stripSearchParams(DEFAULT_SEARCH)] },
  loader: ({ context }) => context.queryClient.query(watchlistQuery).catch(() => undefined),
  component: AppPage,
});
