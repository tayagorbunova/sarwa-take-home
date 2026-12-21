import type { QueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen.ts";

type AppRouterOptions = {
  queryClient: QueryClient;
  history?: RouterHistory;
};

const STOCK_PAGE = /\/stocks\/[^/]+$/;

function listOf(stockPath: string) {
  return stockPath.replace(STOCK_PAGE, "") || "/";
}

function isStockMove(from: string, to: string) {
  return (
    (STOCK_PAGE.test(from) && listOf(from) === to) || (STOCK_PAGE.test(to) && listOf(to) === from)
  );
}

export function createAppRouter({ queryClient, history }: AppRouterOptions) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    scrollRestoration: true,
    defaultViewTransition: {
      types: ({ fromLocation, toLocation }) =>
        fromLocation !== undefined && isStockMove(fromLocation.pathname, toLocation.pathname)
          ? ["stock-move"]
          : false,
    },
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
