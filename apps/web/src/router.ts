import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { deLocalizeUrl, localizeUrl } from "@/paraglide/runtime.js";
import { routeTree } from "./routeTree.gen.ts";
import { isStockMove, STOCK_MOVE } from "./stock-navigation.ts";

const TRANSITION_TYPES = "selector(:active-view-transition-type(any))";

type AppRouterOptions = {
  history?: RouterHistory;
};

export function createAppRouter({ history }: AppRouterOptions = {}) {
  const router = createRouter({
    routeTree,
    history,
    scrollRestoration: true,
    rewrite: {
      input: ({ url }) => deLocalizeUrl(url),
      output: ({ url }) => localizeUrl(url),
    },
    defaultViewTransition: CSS.supports(TRANSITION_TYPES) && {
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
