import type { QueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen.ts";
import { isStockMove, STOCK_MOVE } from "./stock-navigation.ts";

type AppRouterOptions = {
  queryClient: QueryClient;
  history?: RouterHistory;
};

export function createAppRouter({ queryClient, history }: AppRouterOptions) {
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient },
    scrollRestoration: true,
    defaultViewTransition: {
      types: ({ fromLocation, toLocation }): string[] | false =>
        fromLocation !== undefined &&
        isStockMove(router, fromLocation.pathname, toLocation.pathname)
          ? [STOCK_MOVE]
          : false,
    },
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
